import "server-only";
/**
 * The daily IPO alert job (Vercel Cron, about 08:00 IST, production only; staff can also run it from Admin → IPO
 * Alerts). Safe to run more than once a day: every (person, IPO, alert kind) is claimed in the database before the
 * email is sent, so nobody gets the same alert twice. Failed sends are retried by the next run on the same day.
 */
import * as resend from "@/lib/integrations/email/resend";
import * as upstox from "@/lib/integrations/ipo/upstox";
import { publicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { composeAlertEmail, planAlerts, type AlertKind, type EmailItem, type Recipient } from "./alerts";
import { istToday, uniqueById } from "./format";
import type { IpoDetail } from "./types";

export type AlertRunSummary = {
  ok: boolean;
  message: string;
  date: string;
  runId?: string;
  iposToday: number;
  recipients: number;
  sent: number;
  failed: number;
};

/** Everything the job needs before it can send anything. Used by the admin page too. */
export function alertPrerequisites(): { ready: boolean; missing: string[] } {
  const missing: string[] = [];
  if (!upstox.isConfigured()) missing.push("UPSTOX_ANALYTICS_TOKEN");
  if (!resend.isConfigured()) missing.push("RESEND_API_KEY / EMAIL_FROM");
  if (!createAdminClient()) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  return { ready: missing.length === 0, missing };
}

const BATCH = 50;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function runIpoAlerts(opts: { trigger: "cron" | "manual"; startedBy?: string | null }): Promise<AlertRunSummary> {
  const date = istToday();
  const empty = { date, iposToday: 0, recipients: 0, sent: 0, failed: 0 };
  const pre = alertPrerequisites();
  const admin = createAdminClient();
  if (!pre.ready || !admin) return { ok: false, message: `Not configured: ${pre.missing.join(", ")}`, ...empty };

  const { data: flag } = await admin.from("feature_flags").select("enabled").eq("key", "ipo.email_alerts").maybeSingle();
  if (flag && !flag.enabled) return { ok: true, message: "IPO email alerts are switched off (feature flag ipo.email_alerts).", ...empty };

  const { data: run, error: runError } = await admin
    .from("ipo_alert_runs")
    .insert({ trigger: opts.trigger, alert_date: date, started_by: opts.startedBy ?? null })
    .select("id")
    .single();
  if (runError || !run) return { ok: false, message: `Could not start the run: ${runError?.message ?? "unknown error"}`, ...empty };

  const finish = async (s: Omit<AlertRunSummary, "date" | "runId">): Promise<AlertRunSummary> => {
    await admin
      .from("ipo_alert_runs")
      .update({
        finished_at: new Date().toISOString(),
        ipos_today: s.iposToday,
        recipients: s.recipients,
        emails_sent: s.sent,
        emails_failed: s.failed,
        message: s.message.slice(0, 500),
      })
      .eq("id", run.id);
    return { ...s, date, runId: run.id };
  };

  // Fresh data: the run must see today's status, not a 10-minute-old cache.
  const [open, upcoming, hiddenRes, recipientsRes] = await Promise.all([
    upstox.listIpos("open", { fresh: true }),
    upstox.listIpos("upcoming", { fresh: true }),
    admin.from("ipo_overrides").select("id").eq("hidden", true),
    admin.rpc("ipo_alert_recipients"),
  ]);
  if (!open.ok && !upcoming.ok) {
    return finish({ ok: false, message: `Upstox: ${open.message ?? open.reason}`, iposToday: 0, recipients: 0, sent: 0, failed: 0 });
  }
  if (recipientsRes.error) {
    return finish({ ok: false, message: `Could not read recipients: ${recipientsRes.error.message}`, iposToday: 0, recipients: 0, sent: 0, failed: 0 });
  }
  const hidden = new Set((hiddenRes.data ?? []).map((r) => r.id));
  const ipos = [...(open.ok ? open.data : []), ...(upcoming.ok ? upcoming.data : [])].filter((i) => !hidden.has(i.id));
  const recipients: Recipient[] = (recipientsRes.data ?? []).map((r) => ({
    userId: r.user_id,
    email: r.email,
    digest: r.digest,
    includeSme: r.include_sme,
    watched: r.watched ?? [],
  }));

  const plan = planAlerts(ipos, recipients, date);
  const todays = uniqueById([...plan.opensToday, ...plan.closesToday]);
  const listError = [open, upcoming].map((r) => (r.ok ? null : (r.message ?? r.reason))).find(Boolean);
  const partial = listError ? ` (one Upstox list failed: ${listError})` : "";
  if (plan.byUser.size === 0) {
    const why = todays.length ? "nobody has asked for alerts on today's IPOs" : "no IPO opens or closes today";
    return finish({ ok: true, message: `Nothing to send: ${why}.${partial}`, iposToday: todays.length, recipients: 0, sent: 0, failed: 0 });
  }

  // Lot size and bidding hours come from the detail endpoint (a handful of calls at most).
  const details = new Map<string, IpoDetail>();
  await Promise.all(
    todays.map(async (i) => {
      const d = await upstox.getIpo(i.id);
      if (d.ok) details.set(i.id, d.data);
    }),
  );
  const ipoById = new Map(todays.map((i) => [i.id, i]));
  const emailByUser = new Map(recipients.map((r) => [r.userId, r.email]));
  const siteUrl = publicEnv.NEXT_PUBLIC_SITE_URL;

  let sent = 0;
  let failed = 0;
  let lastError = "";
  const users = [...plan.byUser.entries()];
  for (let start = 0; start < users.length; start += BATCH) {
    const chunk = users.slice(start, start + BATCH);
    const claimItems = chunk.flatMap(([userId, alerts]) => alerts.map((a) => ({ user_id: userId, ipo_id: a.ipoId, kind: a.kind, alert_date: date })));
    const { data: claimed, error: claimError } = await admin.rpc("ipo_claim_deliveries", { p_run_id: run.id, p_items: claimItems });
    if (claimError) {
      failed += chunk.length;
      lastError = `claim failed: ${claimError.message}`;
      continue;
    }
    const byUser = new Map<string, EmailItem[]>();
    for (const c of claimed ?? []) {
      const ipo = ipoById.get(c.ipo_id);
      if (!ipo) continue;
      byUser.set(c.user_id, [...(byUser.get(c.user_id) ?? []), { kind: c.kind as AlertKind, ipo, detail: details.get(ipo.id) }]);
    }
    const messages = [...byUser.entries()]
      .filter(([userId]) => emailByUser.has(userId))
      .map(([userId, items]) => ({ userId, email: composeAlertEmail(items, { siteUrl, today: date }) }));
    if (messages.length === 0) continue; // everything in this chunk was already sent earlier today

    const res = await resend.sendEmailBatch(messages.map((m) => ({ to: emailByUser.get(m.userId)!, ...m.email })));
    if (res.ok) {
      sent += messages.length;
      await Promise.all(
        messages.map((m, k) =>
          admin
            .from("ipo_alert_deliveries")
            .update({ status: "sent", provider_message_id: res.data.ids[k] || null })
            .eq("run_id", run.id)
            .eq("user_id", m.userId)
            .eq("status", "pending"),
        ),
      );
    } else {
      failed += messages.length;
      lastError = `email: ${res.message ?? res.reason}`;
      await admin
        .from("ipo_alert_deliveries")
        .update({ status: "failed", error: (res.message ?? res.reason).slice(0, 300) })
        .eq("run_id", run.id)
        .in(
          "user_id",
          messages.map((m) => m.userId),
        )
        .eq("status", "pending");
    }
    if (start + BATCH < users.length) await sleep(600); // Resend allows about 2 requests a second
  }

  const message =
    failed === 0
      ? `Sent ${sent} email${sent === 1 ? "" : "s"} about ${todays.length} IPO${todays.length === 1 ? "" : "s"}.${partial}`
      : `Sent ${sent}, failed ${failed} (${lastError}). Failed emails are retried on the next run today.${partial}`;
  return finish({ ok: failed === 0, message, iposToday: todays.length, recipients: plan.byUser.size, sent, failed });
}
