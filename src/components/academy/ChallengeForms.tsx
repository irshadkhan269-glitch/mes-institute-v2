"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { checkRules, formatInr, formatRR, maxQuantity, OUTCOME_LABEL, planError, planMetrics, type Outcome, type Side, type TradePlan } from "@/lib/challenge";
import { deleteChallengeEntryAction, logChallengeDayAction, recordChallengeReviewAction, startChallengeAction } from "@/app/academy/challenge/actions";

type Status = { tone: "success" | "danger"; text: string } | null;

function toNumber(v: string): number | undefined {
  const s = v.replace(/[,\s₹]/g, "");
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

function Choice({ name, value, checked, onChange, children }: { name: string; value: string; checked: boolean; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-[14px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
        checked ? "border-accent/50 bg-accent/10 text-fg" : "border-line-strong text-muted hover:text-fg",
      )}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} className="size-4 accent-[var(--brand)]" />
      {children}
    </label>
  );
}

function Ack({ id, checked, onChange, children }: { id: string; checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-[13.5px] leading-relaxed text-muted">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-4 shrink-0 accent-[var(--brand)]" />
      <span>{children}</span>
    </label>
  );
}

/* ─── Start / capital ─────────────────────────────────────────────────────── */

export function StartChallengeForm({ courseId, capital, started, maxRiskPct }: { courseId: string; capital: number | null; started: boolean; maxRiskPct: number | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [value, setValue] = useState(capital ? String(capital) : "");
  const [ack, setAck] = useState(started);
  const [status, setStatus] = useState<Status>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = toNumber(value);
    if (value.trim() && !(n && n > 0)) return setStatus({ tone: "danger", text: "Enter your challenge capital in rupees, or leave it blank." });
    if (!ack) return setStatus({ tone: "danger", text: "Please confirm you understand the risks first." });
    start(async () => {
      const res = await startChallengeAction({ courseId, capital: n ?? null });
      setStatus(res.ok ? { tone: "success", text: started ? "Capital updated." : "Challenge started. Log your first day below." } : { tone: "danger", text: res.error });
      if (res.ok) router.refresh();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      <Field
        id="capital"
        label="Challenge capital (₹, optional)"
        hint={`The amount you've set aside for this challenge. It's used only to check the ${maxRiskPct ?? 1}% risk rule and is visible to you and MES Institute staff. You can change it until you log your first day.`}
      >
        <Input id="capital" inputMode="decimal" autoComplete="off" placeholder="e.g. 25000" value={value} onChange={(e) => setValue(e.target.value)} className="max-w-xs" />
      </Field>
      {!started && (
        <Ack id="challenge-ack" checked={ack} onChange={setAck}>
          I understand that I trade my own money in my own broker account, that losses are a normal part of trading, and that MES Institute does not place trades or give trade calls. I will only use money I can afford to lose.
        </Ack>
      )}
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} {started ? "Update capital" : "Start my challenge"}
      </Button>
    </form>
  );
}

/* ─── Log today ───────────────────────────────────────────────────────────── */

type Rules = { maxRiskPct: number | null; minRR: number | null };

export function LogDayForm({ courseId, dayNo, rules, capital }: { courseId: string; dayNo: number; rules: Rules; capital: number | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [kind, setKind] = useState<"trade" | "no_trade">("trade");
  const [instrument, setInstrument] = useState("");
  const [side, setSide] = useState<Side>("long");
  const [entry, setEntry] = useState("");
  const [stop, setStop] = useState("");
  const [target, setTarget] = useState("");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [ack, setAck] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  const plan = { side, entry: toNumber(entry), stop: toNumber(stop), target: toNumber(target), quantity: toNumber(qty) };
  const err = planError(plan);
  const metrics = err ? null : planMetrics(plan as TradePlan, capital);
  const check = metrics ? checkRules(metrics, rules) : null;
  const suggested = capital && rules.maxRiskPct && plan.entry && plan.stop && plan.entry !== plan.stop ? maxQuantity(capital, rules.maxRiskPct, plan.entry, plan.stop) : null;
  const breaksRule = check?.rrOk === false || check?.riskOk === false;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (kind === "no_trade") {
      if (note.trim().length < 3) return setStatus({ tone: "danger", text: "Add a short reason for not trading today." });
    } else {
      if (!instrument.trim()) return setStatus({ tone: "danger", text: "Enter the instrument." });
      if (err) return setStatus({ tone: "danger", text: err });
      if (!ack) return setStatus({ tone: "danger", text: "Confirm that your stop-loss and target are decided before you enter." });
    }
    start(async () => {
      const res =
        kind === "no_trade"
          ? await logChallengeDayAction({ kind, courseId, note })
          : await logChallengeDayAction({ kind, courseId, instrument, side, entry: plan.entry!, stop: plan.stop!, target: plan.target!, quantity: plan.quantity!, note });
      setStatus(res.ok ? { tone: "success", text: res.message ?? "Logged." } : { tone: "danger", text: res.error });
      if (res.ok) router.refresh();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-fg/90">Today</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <Choice name="kind" value="trade" checked={kind === "trade"} onChange={() => setKind("trade")}>I&apos;m planning a trade</Choice>
          <Choice name="kind" value="no_trade" checked={kind === "no_trade"} onChange={() => setKind("no_trade")}>No trade today</Choice>
        </div>
      </fieldset>

      {kind === "no_trade" ? (
        <Field id="no-trade-note" label="Why no trade today?" hint="Not trading is a decision too. Example: no setup met my rules, or results day for the stock I follow.">
          <Textarea id="no-trade-note" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="instrument" label="Instrument" hint="The symbol as shown in your broker app (cash segment).">
              <Input id="instrument" autoComplete="off" maxLength={40} value={instrument} onChange={(e) => setInstrument(e.target.value.toUpperCase())} />
            </Field>
            <fieldset>
              <legend className="mb-2 text-[13px] font-medium text-fg/90">Direction</legend>
              <div className="grid grid-cols-2 gap-2">
                <Choice name="side" value="long" checked={side === "long"} onChange={() => setSide("long")}>Long (buy)</Choice>
                <Choice name="side" value="short" checked={side === "short"} onChange={() => setSide("short")}>Short (sell)</Choice>
              </div>
              {side === "short" && <p className="mt-1.5 text-[12.5px] text-muted">Short selling in the cash segment is intraday only.</p>}
            </fieldset>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field id="entry" label="Entry price (₹)">
              <Input id="entry" inputMode="decimal" autoComplete="off" value={entry} onChange={(e) => setEntry(e.target.value)} />
            </Field>
            <Field id="stop" label="Stop-loss (₹)">
              <Input id="stop" inputMode="decimal" autoComplete="off" value={stop} onChange={(e) => setStop(e.target.value)} />
            </Field>
            <Field id="target" label="Target (₹)">
              <Input id="target" inputMode="decimal" autoComplete="off" value={target} onChange={(e) => setTarget(e.target.value)} />
            </Field>
            <Field id="qty" label="Quantity" hint={suggested != null ? `Max at ${rules.maxRiskPct}% risk: ${suggested}` : undefined}>
              <Input id="qty" inputMode="numeric" autoComplete="off" value={qty} onChange={(e) => setQty(e.target.value)} />
            </Field>
          </div>

          <div className="rounded-2xl border border-line bg-card p-4" aria-live="polite">
            {metrics ? (
              <>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-[13.5px] md:grid-cols-4">
                  <div><dt className="text-muted">Risk if stopped</dt><dd className="mono mt-0.5 text-fg">{formatInr(metrics.riskInr)}{metrics.riskPct != null && <span className="text-muted"> · {metrics.riskPct.toFixed(2)}%</span>}</dd></div>
                  <div><dt className="text-muted">Reward at target</dt><dd className="mono mt-0.5 text-fg">{formatInr(metrics.rewardInr)}</dd></div>
                  <div><dt className="text-muted">Reward-to-risk</dt><dd className="mono mt-0.5 text-fg">{formatRR(metrics.rr)}</dd></div>
                  <div><dt className="text-muted">Position value</dt><dd className="mono mt-0.5 text-fg">{formatInr(metrics.positionValue)}</dd></div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  {rules.maxRiskPct != null && (
                    <Badge variant={check?.riskOk === false ? "danger" : check?.riskOk ? "accent" : "default"}>
                      {check?.riskOk == null ? `Risk ≤ ${rules.maxRiskPct}%: add capital to check` : `Risk ≤ ${rules.maxRiskPct}%: ${check.riskOk ? "kept" : "over"}`}
                    </Badge>
                  )}
                  {rules.minRR != null && <Badge variant={check?.rrOk ? "accent" : "danger"}>Reward-to-risk ≥ {formatRR(rules.minRR)}: {check?.rrOk ? "kept" : "below"}</Badge>}
                </div>
                {breaksRule && (
                  <p className="mt-3 text-[13px] leading-relaxed text-warn">
                    This plan breaks a challenge rule. Adjust the stop-loss, target or quantity, or skip the trade. If you still take it, log it honestly: it will count as a day, but not as a day the rules were kept.
                  </p>
                )}
              </>
            ) : (
              <p className="text-[13.5px] text-muted">Enter entry, stop-loss, target and quantity to see your risk, reward and rule checks.</p>
            )}
          </div>

          <Field id="plan-note" label="Why this setup? (optional)" hint="One or two lines: the level, pattern or reason behind the trade.">
            <Textarea id="plan-note" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Ack id="sl-ack" checked={ack} onChange={setAck}>
            My stop-loss and target are decided before I enter, and I&apos;ll place them with my broker where it allows.
          </Ack>
        </>
      )}

      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Log day {dayNo}
      </Button>
    </form>
  );
}

/* ─── Review ──────────────────────────────────────────────────────────────── */

export function ReviewForm({
  entryId,
  kind,
  initial,
}: {
  entryId: string;
  kind: "trade" | "no_trade";
  initial: { outcome: Outcome | null; exit: number | null; followed: boolean | null; review: string | null };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [outcome, setOutcome] = useState<Outcome | "">(initial.outcome ?? "");
  const [exit, setExit] = useState(initial.exit != null ? String(initial.exit) : "");
  const [followed, setFollowed] = useState<"yes" | "no" | "">(initial.followed == null ? "" : initial.followed ? "yes" : "no");
  const [review, setReview] = useState(initial.review ?? "");
  const [status, setStatus] = useState<Status>(null);
  const id = entryId.slice(0, 8);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    const exitN = toNumber(exit);
    if (kind === "trade") {
      if (!outcome) return setStatus({ tone: "danger", text: "Choose how the trade ended." });
      if (outcome !== "not_triggered" && !(exitN && exitN > 0)) return setStatus({ tone: "danger", text: "Enter your exit price." });
    }
    if (!followed) return setStatus({ tone: "danger", text: "Say whether you followed your plan." });
    start(async () => {
      const res = await recordChallengeReviewAction({
        entryId,
        outcome: kind === "trade" ? (outcome as Outcome) : null,
        exit: kind === "trade" && outcome !== "not_triggered" ? exitN ?? null : null,
        followed: followed === "yes",
        review,
      });
      setStatus(res.ok ? { tone: "success", text: res.message ?? "Saved." } : { tone: "danger", text: res.error });
      if (res.ok) router.refresh();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      {kind === "trade" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`outcome-${id}`} label="How did it end?">
            <NativeSelect id={`outcome-${id}`} value={outcome} onChange={(e) => setOutcome(e.target.value as Outcome | "")}>
              <option value="">Choose…</option>
              {(Object.keys(OUTCOME_LABEL) as Outcome[]).map((o) => (
                <option key={o} value={o}>{OUTCOME_LABEL[o]}</option>
              ))}
            </NativeSelect>
          </Field>
          {outcome !== "not_triggered" && (
            <Field id={`exit-${id}`} label="Exit price (₹)">
              <Input id={`exit-${id}`} inputMode="decimal" autoComplete="off" value={exit} onChange={(e) => setExit(e.target.value)} />
            </Field>
          )}
        </div>
      )}
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-fg/90">{kind === "trade" ? "Did you follow your plan exactly?" : "Did you stick to your decision?"}</legend>
        <div className="grid max-w-sm grid-cols-2 gap-2">
          <Choice name={`followed-${id}`} value="yes" checked={followed === "yes"} onChange={() => setFollowed("yes")}>Yes</Choice>
          <Choice name={`followed-${id}`} value="no" checked={followed === "no"} onChange={() => setFollowed("no")}>No</Choice>
        </div>
      </fieldset>
      <Field id={`review-${id}`} label="One lesson from today (optional)">
        <Textarea id={`review-${id}`} maxLength={1000} value={review} onChange={(e) => setReview(e.target.value)} className="min-h-20" />
      </Field>
      <Button type="submit" size="sm" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Save review
      </Button>
    </form>
  );
}

export function DeleteEntryButton({ entryId }: { entryId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Remove today's entry so you can log it again? This only works before you review it.")) return;
          start(async () => {
            const res = await deleteChallengeEntryAction(entryId);
            if (!res.ok) setError(res.error);
            else router.refresh();
          });
        }}
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />} Remove and log again
      </Button>
      {error && <p role="alert" className="mt-1 text-[13px] text-danger">{error}</p>}
    </div>
  );
}
