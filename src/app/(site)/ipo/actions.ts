"use server";

import { z } from "zod";
import { getFlags } from "@/lib/admin/context";
import { getAccess } from "@/lib/auth";
import { findIpo } from "@/lib/ipo/board";
import { canRemind, istToday } from "@/lib/ipo/format";
import { IPO_ID_RE } from "@/lib/ipo/types";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type IpoActionResult = { ok: boolean; message: string };

/**
 * Signed-in visitors manage only their own alerts (RLS enforces it too). Switching alerts ON is blocked while the
 * ipo.email_alerts flag is off; switching them OFF is always allowed.
 */
async function guard(turningOn: boolean) {
  const access = await getAccess();
  if (!access) return { error: "Sign in to manage IPO alerts." } as const;
  if (turningOn) {
    const flags = await getFlags();
    if (flags["ipo.email_alerts"] === false) return { error: "IPO email alerts are paused at the moment." } as const;
  }
  const rl = await rateLimit(`ipo-alerts:${access.userId}`, 40, 10 * 60_000);
  if (!rl.ok) return { error: "Too many changes in a short time. Please try again in a few minutes." } as const;
  return { access } as const;
}

const dailySchema = z.object({ enabled: z.boolean(), includeSme: z.boolean() });

export async function saveDailyIpoAlert(input: { enabled: boolean; includeSme: boolean }): Promise<IpoActionResult> {
  const parsed = dailySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid settings." };
  const g = await guard(parsed.data.enabled);
  if ("error" in g) return { ok: false, message: g.error! };
  const supabase = await createClient();
  const { error } = await supabase
    .from("ipo_alert_subscriptions")
    .upsert({ user_id: g.access.userId, enabled: parsed.data.enabled, include_sme: parsed.data.includeSme }, { onConflict: "user_id" });
  if (error) {
    console.error("[ipo] save daily alert failed", error.code, error.message);
    return { ok: false, message: "Could not save your alert settings. Please try again." };
  }
  return {
    ok: true,
    message: parsed.data.enabled
      ? `Done. We'll email you the morning an IPO opens${parsed.data.includeSme ? ", SME issues included" : ""}.`
      : "Daily IPO emails are off.",
  };
}

const reminderSchema = z.object({ ipoId: z.string().regex(IPO_ID_RE), on: z.boolean() });

export async function setIpoReminder(input: { ipoId: string; on: boolean }): Promise<IpoActionResult> {
  const parsed = reminderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Unknown IPO." };
  const { ipoId, on } = parsed.data;
  const g = await guard(on);
  if ("error" in g) return { ok: false, message: g.error! };
  const supabase = await createClient();

  if (!on) {
    const { error } = await supabase.from("ipo_watchlist").delete().eq("user_id", g.access.userId).eq("ipo_id", ipoId);
    if (error) return { ok: false, message: "Could not remove the reminder. Please try again." };
    return { ok: true, message: "Reminder removed." };
  }

  const ipo = await findIpo(ipoId);
  if (!ipo) return { ok: false, message: "This IPO is no longer on the list." };
  if (!canRemind(ipo, istToday())) return { ok: false, message: "Bidding for this IPO has ended." };
  const { error } = await supabase.from("ipo_watchlist").insert({ user_id: g.access.userId, ipo_id: ipo.id, ipo_name: ipo.name.slice(0, 200) });
  if (error && error.code !== "23505") {
    if (error.code === "42501") return { ok: false, message: "You can keep up to 50 IPO reminders. Remove one to add another." };
    console.error("[ipo] add reminder failed", error.code, error.message);
    return { ok: false, message: "Could not set the reminder. Please try again." };
  }
  return {
    ok: true,
    message: ipo.status === "open" ? `Reminder set. We'll email you on ${ipo.name}'s last bidding day.` : `Reminder set. We'll email you when ${ipo.name} opens and on its last bidding day.`,
  };
}
