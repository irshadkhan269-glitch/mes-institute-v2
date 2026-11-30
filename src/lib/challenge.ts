/**
 * Trading challenge maths. Pure functions shared by the student log, the admin view and tests.
 *
 * Students place trades in their own broker accounts; this module only measures what they logged.
 * "R" is the planned risk per share (|entry − stop-loss|). A result of +2R means the trade made twice
 * what it risked; −1R means the stop-loss was hit as planned.
 */

export type Side = "long" | "short";
export type Outcome = "target_hit" | "stop_hit" | "manual_exit" | "not_triggered";

export type ChallengeRules = {
  days: number;
  /** Maximum risk per trade as % of challenge capital (null = not set). */
  maxRiskPct: number | null;
  /** Minimum planned reward-to-risk, e.g. 2 for 1:2 (null = not set). */
  minRR: number | null;
};

export type EntryLike = {
  kind: "trade" | "no_trade";
  side: Side | null;
  entry_price: number | null;
  stop_loss: number | null;
  target_price: number | null;
  quantity: number | null;
  outcome: Outcome | null;
  exit_price: number | null;
  followed_plan: boolean | null;
  reviewed_at: string | null;
};

const EPS = 1e-9;

export const OUTCOME_LABEL: Record<Outcome, string> = {
  target_hit: "Target hit",
  stop_hit: "Stop-loss hit",
  manual_exit: "Exited early",
  not_triggered: "Entry not triggered",
};

/** Postgres numerics arrive as strings or numbers; normalise to a number or null. */
export function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

export type TradePlan = { side: Side; entry: number; stop: number; target: number; quantity: number };

/** Validates the price levels for a side. Returns an error message or null. */
export function planError(p: Partial<TradePlan>): string | null {
  const { side, entry, stop, target, quantity } = p;
  if (!side) return "Choose long or short.";
  if (!(entry! > 0) || !(stop! > 0) || !(target! > 0)) return "Enter entry, stop-loss and target prices.";
  if (!Number.isInteger(quantity) || quantity! < 1) return "Enter a whole-number quantity of at least 1.";
  if (side === "long" && !(stop! < entry! && target! > entry!)) return "For a long trade, the stop-loss must be below the entry and the target above it.";
  if (side === "short" && !(stop! > entry! && target! < entry!)) return "For a short trade, the stop-loss must be above the entry and the target below it.";
  return null;
}

export type PlanMetrics = {
  riskPerShare: number;
  rewardPerShare: number;
  /** Planned reward-to-risk: 2 means 1:2. */
  rr: number;
  riskInr: number;
  rewardInr: number;
  /** Risk as % of capital, or null when capital isn't set. */
  riskPct: number | null;
  positionValue: number;
};

export function planMetrics(p: TradePlan, capital: number | null): PlanMetrics {
  const riskPerShare = Math.abs(p.entry - p.stop);
  const rewardPerShare = Math.abs(p.target - p.entry);
  const riskInr = riskPerShare * p.quantity;
  return {
    riskPerShare,
    rewardPerShare,
    rr: riskPerShare > 0 ? rewardPerShare / riskPerShare : 0,
    riskInr,
    rewardInr: rewardPerShare * p.quantity,
    riskPct: capital && capital > 0 ? (riskInr / capital) * 100 : null,
    positionValue: p.entry * p.quantity,
  };
}

/** Largest whole quantity whose stop-loss loss stays within maxRiskPct of capital. */
export function maxQuantity(capital: number, maxRiskPct: number, entry: number, stop: number): number {
  const perShare = Math.abs(entry - stop);
  if (!(capital > 0) || !(maxRiskPct > 0) || !(perShare > 0)) return 0;
  return Math.floor((capital * maxRiskPct) / 100 / perShare + EPS);
}

export type RuleCheck = { rrOk: boolean | null; riskOk: boolean | null };

export function checkRules(m: PlanMetrics, rules: Pick<ChallengeRules, "maxRiskPct" | "minRR">): RuleCheck {
  return {
    rrOk: rules.minRR == null ? null : m.rr + EPS >= rules.minRR,
    riskOk: rules.maxRiskPct == null || m.riskPct == null ? null : m.riskPct <= rules.maxRiskPct + EPS,
  };
}

/** Result in R and gross ₹ (before charges). Null until a filled trade has an exit. */
export function tradeResult(p: TradePlan, outcome: Outcome | null, exit: number | null): { r: number; pnlInr: number } | null {
  if (!outcome || outcome === "not_triggered" || exit == null) return null;
  const perShare = p.side === "long" ? exit - p.entry : p.entry - exit;
  const risk = Math.abs(p.entry - p.stop);
  return { r: risk > 0 ? perShare / risk : 0, pnlInr: perShare * p.quantity };
}

export function toPlan(e: EntryLike): TradePlan | null {
  if (e.kind !== "trade" || !e.side) return null;
  const entry = num(e.entry_price), stop = num(e.stop_loss), target = num(e.target_price), quantity = num(e.quantity);
  if (entry == null || stop == null || target == null || quantity == null) return null;
  return { side: e.side, entry, stop, target, quantity };
}

export type EntryAssessment = {
  plan: TradePlan | null;
  metrics: PlanMetrics | null;
  rules: RuleCheck;
  result: { r: number; pnlInr: number } | null;
  /** True when reviewed and every applicable rule was kept; null until reviewed. */
  keptRules: boolean | null;
};

export function assessEntry(e: EntryLike, rules: ChallengeRules, capital: number | null): EntryAssessment {
  const plan = toPlan(e);
  const metrics = plan ? planMetrics(plan, capital) : null;
  const check = metrics ? checkRules(metrics, rules) : { rrOk: null, riskOk: null };
  const result = plan ? tradeResult(plan, e.outcome, num(e.exit_price)) : null;
  const keptRules = e.reviewed_at == null ? null : e.followed_plan === true && check.rrOk !== false && check.riskOk !== false;
  return { plan, metrics, rules: check, result, keptRules };
}

export type ChallengeSummary = {
  daysLogged: number;
  days: number;
  percent: number;
  trades: number;
  noTradeDays: number;
  reviewed: number;
  awaitingReview: number;
  /** Share of reviewed days on which every rule was kept (0–100), or null before any review. */
  adherencePct: number | null;
  closedTrades: number;
  wins: number;
  losses: number;
  totalR: number;
  avgR: number | null;
  totalPnlInr: number;
};

export function summarise(entries: EntryLike[], rules: ChallengeRules, capital: number | null): ChallengeSummary {
  let trades = 0, noTradeDays = 0, reviewed = 0, kept = 0, closed = 0, wins = 0, losses = 0, totalR = 0, totalPnl = 0;
  for (const e of entries) {
    const a = assessEntry(e, rules, capital);
    if (e.kind === "trade") trades++;
    else noTradeDays++;
    if (e.reviewed_at) {
      reviewed++;
      if (a.keptRules) kept++;
    }
    if (a.result) {
      closed++;
      totalR += a.result.r;
      totalPnl += a.result.pnlInr;
      if (a.result.r > EPS) wins++;
      else if (a.result.r < -EPS) losses++;
    }
  }
  const daysLogged = entries.length;
  return {
    daysLogged,
    days: rules.days,
    percent: rules.days > 0 ? Math.min(100, Math.round((daysLogged / rules.days) * 100)) : 0,
    trades,
    noTradeDays,
    reviewed,
    awaitingReview: daysLogged - reviewed,
    adherencePct: reviewed > 0 ? Math.round((kept / reviewed) * 100) : null,
    closedTrades: closed,
    wins,
    losses,
    totalR,
    avgR: closed > 0 ? totalR / closed : null,
    totalPnlInr: totalPnl,
  };
}

export function formatR(r: number): string {
  const v = Math.round(r * 100) / 100;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}R`;
}

export function formatRR(rr: number): string {
  return `1:${(Math.round(rr * 100) / 100).toFixed(2).replace(/\.?0+$/, "")}`;
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
export function formatInr(v: number, signed = false): string {
  const s = inr.format(Math.abs(v));
  if (!signed) return v < 0 ? `−${s}` : s;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${s}`;
}

/** Today's date in IST as YYYY-MM-DD (the challenge counts one entry per IST calendar day). */
export function istToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
