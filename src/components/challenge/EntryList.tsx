import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { assessEntry, formatInr, formatR, formatRR, num, OUTCOME_LABEL, type ChallengeRules, type EntryLike, type Outcome } from "@/lib/challenge";
import type { Database } from "@/lib/database.types";

export type ChallengeEntryRow = Database["public"]["Tables"]["challenge_entries"]["Row"];

export function asEntryLike(e: ChallengeEntryRow): EntryLike {
  return {
    kind: e.kind,
    side: e.side,
    entry_price: num(e.entry_price),
    stop_loss: num(e.stop_loss),
    target_price: num(e.target_price),
    quantity: num(e.quantity),
    outcome: e.outcome as Outcome | null,
    exit_price: num(e.exit_price),
    followed_plan: e.followed_plan,
    reviewed_at: e.reviewed_at,
  };
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="mono mt-0.5 text-[13.5px] text-fg">{children}</dd>
    </div>
  );
}

export function RulesBadge({ kept }: { kept: boolean | null }) {
  if (kept == null) return <Badge variant="warn">Awaiting review</Badge>;
  return kept ? <Badge variant="accent">Rules kept</Badge> : <Badge variant="danger">Rule broken</Badge>;
}

/** Read-only list of challenge days, newest first. `actions` renders extra controls under an entry. */
export function EntryList({
  entries,
  rules,
  capital,
  actions,
}: {
  entries: ChallengeEntryRow[];
  rules: ChallengeRules;
  capital: number | null;
  actions?: (entry: ChallengeEntryRow) => React.ReactNode;
}) {
  return (
    <ol className="space-y-4">
      {entries.map((e) => {
        const a = assessEntry(asEntryLike(e), rules, capital);
        const extra = actions?.(e);
        return (
          <li key={e.id} className="panel p-5 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display text-[18px] tracking-[-0.02em] text-fg">Day {e.day_no}</span>
                <span className="text-[13px] text-muted">{formatDate(e.trade_date + "T12:00:00+05:30", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>
              </p>
              <span className="flex flex-wrap gap-2">
                <Badge>{e.kind === "trade" ? "Trade" : "No trade"}</Badge>
                <RulesBadge kept={a.keptRules} />
              </span>
            </div>

            {a.plan && a.metrics ? (
              <>
                <p className="mt-3 text-[14.5px] text-fg">
                  <span className={a.plan.side === "long" ? "text-brand" : "text-warn"}>{a.plan.side === "long" ? "Long" : "Short"}</span> {e.instrument} · Qty {a.plan.quantity}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
                  <Cell label="Entry">{formatInr(a.plan.entry)}</Cell>
                  <Cell label="Stop-loss">{formatInr(a.plan.stop)}</Cell>
                  <Cell label="Target">{formatInr(a.plan.target)}</Cell>
                  <Cell label="Reward-to-risk">
                    <span className={a.rules.rrOk === false ? "text-danger" : undefined}>{formatRR(a.metrics.rr)}</span>
                  </Cell>
                  <Cell label="Risk if stopped">
                    {formatInr(a.metrics.riskInr)}
                    {a.metrics.riskPct != null && <span className={a.rules.riskOk === false ? "text-danger" : "text-muted"}> · {a.metrics.riskPct.toFixed(2)}%</span>}
                  </Cell>
                  <Cell label="Outcome">{e.outcome ? OUTCOME_LABEL[e.outcome as Outcome] : "Open"}</Cell>
                  <Cell label="Exit">{e.exit_price != null ? formatInr(Number(e.exit_price)) : "—"}</Cell>
                  <Cell label="Result">
                    {a.result ? (
                      <span className={a.result.r > 0 ? "text-brand" : a.result.r < 0 ? "text-danger" : undefined}>
                        {formatR(a.result.r)} <span className="text-muted">({formatInr(a.result.pnlInr, true)})</span>
                      </span>
                    ) : (
                      "—"
                    )}
                  </Cell>
                </dl>
              </>
            ) : null}

            {(e.plan_note || e.review_note || e.followed_plan != null) && (
              <div className="mt-4 space-y-2 border-t border-line pt-4 text-[14px] leading-relaxed">
                {e.plan_note && (
                  <p>
                    <span className="text-muted">{e.kind === "trade" ? "Plan: " : "Reason: "}</span>
                    <span className="whitespace-pre-line text-fg/90">{e.plan_note}</span>
                  </p>
                )}
                {e.followed_plan != null && (
                  <p>
                    <span className="text-muted">Followed the plan: </span>
                    <span className="text-fg/90">{e.followed_plan ? "Yes" : "No"}</span>
                  </p>
                )}
                {e.review_note && (
                  <p>
                    <span className="text-muted">Lesson: </span>
                    <span className="whitespace-pre-line text-fg/90">{e.review_note}</span>
                  </p>
                )}
              </div>
            )}
            {extra ? <div className="mt-4 border-t border-line pt-4">{extra}</div> : null}
          </li>
        );
      })}
    </ol>
  );
}
