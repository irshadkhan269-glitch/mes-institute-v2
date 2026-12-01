import Link from "next/link";
import { Check, ExternalLink, Minus } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, EmptyState, Kpi, Panel, Table, Td, Th, Tr } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { getFlags } from "@/lib/admin/context";
import { requireStaff } from "@/lib/auth";
import { serverEnv } from "@/lib/env.server";
import { getIpoBoard } from "@/lib/ipo/board";
import { ipoDate, issueTypeLabel, priceBandLabel, STATUS_LABEL } from "@/lib/ipo/format";
import { alertPrerequisites } from "@/lib/ipo/run-alerts";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDateTime } from "@/lib/utils";
import { refreshIpoData, sendIpoAlertsNow, setIpoHidden } from "./actions";

export const metadata = { title: "IPO Alerts" };
// "Send today's alerts now" runs the alert job inside this page's server action.
export const maxDuration = 300;

function StatusRow({ ok, label, detail }: { ok: boolean; label: string; detail?: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 py-2.5">
      {ok ? <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-label="Ready" /> : <Minus className="mt-0.5 size-4 shrink-0 text-gold-text" aria-label="Not ready" />}
      <div className="min-w-0">
        <p className="text-[14px] text-fg">{label}</p>
        {detail && <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{detail}</p>}
      </div>
    </li>
  );
}

export default async function AdminIposPage() {
  await requireStaff("ipo.manage");
  const supabase = await createClient();
  const [boardRes, flags, subs, smeSubs, watchRows, runs] = await Promise.all([
    getIpoBoard({ includeHidden: true }),
    getFlags(),
    supabase.from("ipo_alert_subscriptions").select("user_id", { count: "exact", head: true }).eq("enabled", true),
    supabase.from("ipo_alert_subscriptions").select("user_id", { count: "exact", head: true }).eq("enabled", true).eq("include_sme", true),
    supabase.from("ipo_watchlist").select("ipo_id").limit(10000),
    supabase.from("ipo_alert_runs").select("*").order("started_at", { ascending: false }).limit(10),
  ]);
  const { board, configured, ok: dataOk, errors, hiddenIds, fetchedAt } = boardRes;
  const hidden = new Set(hiddenIds);
  const watchers = new Map<string, number>();
  for (const w of watchRows.data ?? []) watchers.set(w.ipo_id, (watchers.get(w.ipo_id) ?? 0) + 1);
  const rows = [...board.open, ...board.upcoming, ...board.closed, ...board.listed];

  const flagOn = flags["ipo.email_alerts"] !== false;
  const pre = alertPrerequisites();
  const cronReady = Boolean(serverEnv.CRON_SECRET);
  const lastRun = runs.data?.[0];

  return (
    <>
      <AdminPageHeader
        title="IPO Alerts"
        description="The public IPO Alerts page (/ipo) and its email alerts. IPO data is read live from Upstox with a read-only token; nothing here can place orders or IPO applications."
        actions={
          <>
            <Link href="/ipo" target="_blank" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong px-4 text-[13.5px] text-fg hover:border-ink/25">
              View page <ExternalLink className="size-3.5" aria-hidden />
            </Link>
            <ActionForm action={refreshIpoData} compact>
              <SubmitButton variant="secondary">Refresh from Upstox</SubmitButton>
            </ActionForm>
          </>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Open now" value={board.open.length} />
        <Kpi label="Upcoming" value={board.upcoming.length} />
        <Kpi label="Daily email on" value={subs.count ?? 0} hint={`${smeSubs.count ?? 0} include SME IPOs`} />
        <Kpi label="Reminders set" value={watchRows.data?.length ?? 0} hint={`across ${watchers.size} IPO${watchers.size === 1 ? "" : "s"}`} />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Panel title="Connection" description={configured ? `Last read from Upstox ${formatDateTime(fetchedAt)} IST (cached up to 10 minutes).` : undefined}>
          <ul className="divide-y divide-line">
            <StatusRow
              ok={configured && dataOk && errors.length === 0}
              label="Upstox IPO data"
              detail={
                !configured
                  ? "Add UPSTOX_ANALYTICS_TOKEN in Vercel (Upstox → Developer Apps → Analytics → Generate Token). Until then the website shows “IPO information isn’t available”."
                  : errors.length
                    ? errors.join(" · ")
                    : "Connected. The token is valid for one year from when it was generated; set a reminder to renew it."
              }
            />
            <StatusRow ok={flagOn} label={`Email alerts ${flagOn ? "switched on" : "switched off"}`} detail={<>Feature flag <span className="mono">ipo.email_alerts</span> in <Link href="/admin/settings" className="text-brand hover:underline">Settings</Link>.</>} />
            <StatusRow ok={pre.ready} label="Alert emails can be sent" detail={pre.ready ? "Upstox, Resend and the service-role key are configured." : `Missing: ${pre.missing.join(", ")}.`} />
            <StatusRow ok={cronReady} label="Daily schedule (Vercel Cron, about 08:00 IST)" detail={cronReady ? "CRON_SECRET is set. Runs on the production deployment only." : "Add CRON_SECRET in Vercel (Production) so the scheduled job is accepted."} />
          </ul>
        </Panel>

        <Panel title="Send alerts" description="The daily job sends these automatically. Run it by hand to test the setup or to retry failed emails.">
          <div className="space-y-3 text-[13.5px] leading-relaxed text-muted">
            <p>
              Each person gets at most one email per IPO and alert type, so running this again today only sends what hasn&apos;t been sent yet.
            </p>
            {lastRun ? (
              <p>
                Last run {formatDateTime(lastRun.started_at)} IST ({lastRun.trigger}): {lastRun.message ?? "in progress"}
              </p>
            ) : (
              <p>No run yet.</p>
            )}
            <ActionForm action={sendIpoAlertsNow}>
              <SubmitButton disabled={!pre.ready || !flagOn} confirm="Send today's IPO alert emails now to everyone who hasn't had them yet?">
                Send today&apos;s alerts now
              </SubmitButton>
            </ActionForm>
          </div>
        </Panel>
      </div>

      <Panel title="IPOs on the website" description="Hide an IPO to remove it from the website and from the alert emails (for example if its data looks wrong)." bodyClassName="p-0" className="mb-6">
        {rows.length === 0 ? (
          <EmptyState title={configured ? "No IPOs returned by Upstox" : "Upstox is not connected yet"} description={configured ? "Open and upcoming IPOs appear here as soon as Upstox lists them." : "Add the Analytics Token to start."} />
        ) : (
          <Table caption="IPOs from Upstox" className="rounded-none border-0">
            <thead>
              <tr>
                <Th>IPO</Th>
                <Th>Status</Th>
                <Th>Bidding</Th>
                <Th>Price band</Th>
                <Th align="right">Reminders</Th>
                <Th>Website</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((ipo) => {
                const isHidden = hidden.has(ipo.id);
                return (
                  <Tr key={ipo.id} className={cn(isHidden && "opacity-60")}>
                    <Td>
                      <Link href={`/ipo/${ipo.id}`} target="_blank" className="text-fg hover:text-brand">
                        {ipo.name}
                      </Link>
                      <span className="mono block text-[11.5px] text-muted">{[ipo.symbol, issueTypeLabel(ipo.issueType)].filter(Boolean).join(" · ")}</span>
                    </Td>
                    <Td>
                      <Badge variant={ipo.status === "open" ? "accent" : ipo.status === "upcoming" ? "warn" : "default"}>{STATUS_LABEL[ipo.status]}</Badge>
                    </Td>
                    <Td className="whitespace-nowrap">{ipo.biddingStart ? `${ipoDate(ipo.biddingStart, false)} – ${ipoDate(ipo.biddingEnd, false)}` : "—"}</Td>
                    <Td className="whitespace-nowrap">{priceBandLabel(ipo)}</Td>
                    <Td align="right" className="tabular-nums">
                      {watchers.get(ipo.id) ?? 0}
                    </Td>
                    <Td>
                      <ActionForm action={setIpoHidden} compact>
                        <input type="hidden" name="id" value={ipo.id} />
                        <input type="hidden" name="ipo_name" value={ipo.name} />
                        <input type="hidden" name="hidden" value={isHidden ? "false" : "true"} />
                        <SubmitButton size="xs" variant={isHidden ? "secondary" : "ghost"}>
                          {isHidden ? "Hidden · show" : "Shown · hide"}
                        </SubmitButton>
                      </ActionForm>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Panel>

      <Panel title="Recent alert runs" bodyClassName="p-0">
        {(runs.data ?? []).length === 0 ? (
          <EmptyState title="No alert runs yet" description="The first run happens at about 08:00 IST once the schedule is configured." />
        ) : (
          <Table caption="Recent IPO alert runs" className="rounded-none border-0">
            <thead>
              <tr>
                <Th>Started (IST)</Th>
                <Th>Trigger</Th>
                <Th align="right">IPOs today</Th>
                <Th align="right">People</Th>
                <Th align="right">Sent</Th>
                <Th align="right">Failed</Th>
                <Th>Result</Th>
              </tr>
            </thead>
            <tbody>
              {(runs.data ?? []).map((r) => (
                <Tr key={r.id}>
                  <Td className="whitespace-nowrap">{formatDateTime(r.started_at)}</Td>
                  <Td>{r.trigger === "cron" ? "Schedule" : "Manual"}</Td>
                  <Td align="right" className="tabular-nums">{r.ipos_today}</Td>
                  <Td align="right" className="tabular-nums">{r.recipients}</Td>
                  <Td align="right" className="tabular-nums">{r.emails_sent}</Td>
                  <Td align="right" className={cn("tabular-nums", r.emails_failed > 0 && "text-danger")}>{r.emails_failed}</Td>
                  <Td className="max-w-md text-[12.5px] text-muted">{r.finished_at ? r.message : "Running or stopped early"}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
    </>
  );
}
