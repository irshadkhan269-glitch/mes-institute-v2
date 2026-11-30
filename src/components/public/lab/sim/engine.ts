import type { Bar } from "../sim-data";

/**
 * Trading Simulator engine — pure functions, no React. Virtual money on simulated prices; nothing here can
 * reach a broker. Rules (kept deliberately simple and conservative for teaching):
 *  - Orders are placed after a session closes and fill at the NEXT session's open.
 *  - One position at a time, long or short, fully cash-secured (no leverage).
 *  - Stop-loss and target are checked on every new session. A gap through a level fills at the open.
 *    If a session touches both, the stop is assumed to fill first.
 *  - Equity = cash + open profit/loss marked at the latest close.
 */

export type Side = "long" | "short";
export type ExitReason = "manual" | "stop" | "target" | "end";

export type Position = {
  side: Side;
  qty: number;
  entry: number;
  entryIndex: number;
  sl: number | null;
  tp: number | null;
  /** Risk per share at entry (|entry − stop|), for R-multiples. */
  initialRisk: number | null;
  note: string;
};

export type Trade = {
  id: number;
  side: Side;
  qty: number;
  entry: number;
  exit: number;
  entryIndex: number;
  exitIndex: number;
  pnl: number;
  r: number | null;
  reason: ExitReason;
  note: string;
};

export type Pending =
  | { kind: "open"; side: Side; qty: number; sl: number | null; tp: number | null; note: string; placedAt: number }
  | { kind: "close"; placedAt: number };

export type SimState = {
  scenarioId: string;
  /** Index of the latest revealed session. */
  cursor: number;
  startCash: number;
  cash: number;
  position: Position | null;
  pending: Pending | null;
  trades: Trade[];
  /** Equity at the close of each revealed session, starting at the first tradable one. */
  equity: number[];
  finished: boolean;
  nextId: number;
};

export const START_CASH = 100_000;

export function initialState(scenarioId: string, history: number, startCash = START_CASH): SimState {
  return {
    scenarioId,
    cursor: history - 1,
    startCash,
    cash: startCash,
    position: null,
    pending: null,
    trades: [],
    equity: [startCash],
    finished: false,
    nextId: 1,
  };
}

const dir = (side: Side) => (side === "long" ? 1 : -1);
const round2 = (n: number) => Math.round(n * 100) / 100;

export function unrealized(p: Position | null, price: number): number {
  return p ? round2((price - p.entry) * p.qty * dir(p.side)) : 0;
}

export function equityAt(s: SimState, bars: Bar[]): number {
  return round2(s.cash + unrealized(s.position, bars[s.cursor].c));
}

export type OrderInput = { side: Side; qty: number; sl: number | null; tp: number | null; note: string };

/** Validate an order against the latest close. Returns a message per problem (empty = OK). */
export function validateOrder(s: SimState, bars: Bar[], o: OrderInput): string[] {
  const errors: string[] = [];
  const last = bars[s.cursor].c;
  if (s.finished) errors.push("This session has ended. Reset to practise again.");
  if (s.position || s.pending) errors.push("You already have a position or an order waiting. Close it first.");
  if (!Number.isInteger(o.qty) || o.qty < 1) errors.push("Quantity must be a whole number of at least 1.");
  else if (o.qty * last > s.cash) errors.push(`Not enough virtual cash: ${o.qty} × ₹${last.toFixed(2)} is more than you have.`);
  if (o.sl != null && !(o.sl > 0)) errors.push("Stop-loss must be a positive price.");
  if (o.tp != null && !(o.tp > 0)) errors.push("Target must be a positive price.");
  if (o.side === "long") {
    if (o.sl != null && o.sl >= last) errors.push("For a buy, the stop-loss must be below the current price.");
    if (o.tp != null && o.tp <= last) errors.push("For a buy, the target must be above the current price.");
  } else {
    if (o.sl != null && o.sl <= last) errors.push("For a short, the stop-loss must be above the current price.");
    if (o.tp != null && o.tp >= last) errors.push("For a short, the target must be below the current price.");
  }
  return errors;
}

/** Validate new exit levels for the open position against the latest close. */
export function validateExits(s: SimState, bars: Bar[], sl: number | null, tp: number | null): string[] {
  const p = s.position;
  if (!p) return ["There is no open position."];
  const last = bars[s.cursor].c;
  const errors: string[] = [];
  if (p.side === "long") {
    if (sl != null && sl >= last) errors.push("Stop-loss must be below the current price.");
    if (tp != null && tp <= last) errors.push("Target must be above the current price.");
  } else {
    if (sl != null && sl <= last) errors.push("Stop-loss must be above the current price.");
    if (tp != null && tp >= last) errors.push("Target must be below the current price.");
  }
  return errors;
}

/**
 * Position size so that hitting the stop loses about `riskPct` of equity:
 * floor(equity × risk% ÷ |entry − stop|), capped by available cash.
 */
export function suggestQty(equity: number, cash: number, riskPct: number, entry: number, stop: number): number {
  const perShare = Math.abs(entry - stop);
  if (!(perShare > 0) || !(entry > 0) || !(riskPct > 0)) return 0;
  const byRisk = Math.floor((equity * riskPct) / 100 / perShare);
  const byCash = Math.floor(cash / entry);
  return Math.max(0, Math.min(byRisk, byCash));
}

function closeTrade(s: SimState, price: number, index: number, reason: ExitReason): SimState {
  const p = s.position!;
  const pnl = unrealized(p, price);
  const trade: Trade = {
    id: s.nextId,
    side: p.side,
    qty: p.qty,
    entry: p.entry,
    exit: price,
    entryIndex: p.entryIndex,
    exitIndex: index,
    pnl,
    r: p.initialRisk ? round2((price - p.entry) * dir(p.side) / p.initialRisk) : null,
    reason,
    note: p.note,
  };
  return { ...s, cash: round2(s.cash + pnl), position: null, trades: [...s.trades, trade], nextId: s.nextId + 1 };
}

/** Stop/target check for one session. Stop wins ties (conservative). */
function checkExits(s: SimState, bar: Bar, index: number): SimState {
  const p = s.position;
  if (!p) return s;
  if (p.side === "long") {
    if (p.sl != null && bar.l <= p.sl) return closeTrade(s, Math.min(p.sl, bar.o), index, "stop");
    if (p.tp != null && bar.h >= p.tp) return closeTrade(s, Math.max(p.tp, bar.o), index, "target");
  } else {
    if (p.sl != null && bar.h >= p.sl) return closeTrade(s, Math.max(p.sl, bar.o), index, "stop");
    if (p.tp != null && bar.l <= p.tp) return closeTrade(s, Math.min(p.tp, bar.o), index, "target");
  }
  return s;
}

export type SimAction =
  | { type: "place"; order: OrderInput }
  | { type: "cancel" }
  | { type: "close" }
  | { type: "exits"; sl: number | null; tp: number | null }
  | { type: "step" }
  | { type: "finish" }
  | { type: "reset"; scenarioId: string; history: number };

export function simReducer(bars: Bar[]) {
  return (s: SimState, a: SimAction): SimState => {
    switch (a.type) {
      case "reset":
        return initialState(a.scenarioId, a.history, s.startCash);
      case "place":
        if (validateOrder(s, bars, a.order).length) return s;
        return { ...s, pending: { kind: "open", ...a.order, note: a.order.note.trim().slice(0, 280), placedAt: s.cursor } };
      case "cancel":
        return s.pending ? { ...s, pending: null } : s;
      case "close":
        return s.position && !s.pending && !s.finished ? { ...s, pending: { kind: "close", placedAt: s.cursor } } : s;
      case "exits":
        if (validateExits(s, bars, a.sl, a.tp).length) return s;
        return { ...s, position: { ...s.position!, sl: a.sl, tp: a.tp } };
      case "step": {
        if (s.finished || s.cursor >= bars.length - 1) return s;
        const index = s.cursor + 1;
        const bar = bars[index];
        let next: SimState = { ...s, cursor: index };
        const pending = s.pending;
        next.pending = null;
        if (pending?.kind === "open") {
          const qty = Math.min(pending.qty, Math.floor(next.cash / bar.o)); // a gap can make the full size unaffordable
          if (qty >= 1) {
            next.position = {
              side: pending.side,
              qty,
              entry: bar.o,
              entryIndex: index,
              sl: pending.sl,
              tp: pending.tp,
              initialRisk: pending.sl != null ? Math.abs(bar.o - pending.sl) || null : null,
              note: pending.note,
            };
          }
        } else if (pending?.kind === "close" && next.position) {
          next = closeTrade(next, bar.o, index, "manual");
        }
        next = checkExits(next, bar, index);
        next.equity = [...s.equity, round2(next.cash + unrealized(next.position, bar.c))];
        if (index >= bars.length - 1) return finish(next, bars);
        return next;
      }
      case "finish":
        return finish(s, bars);
    }
  };
}

function finish(s: SimState, bars: Bar[]): SimState {
  if (s.finished) return s;
  let next: SimState = { ...s, pending: null };
  if (next.position) next = closeTrade(next, bars[s.cursor].c, s.cursor, "end");
  const eq = [...next.equity];
  eq[eq.length - 1] = next.cash;
  return { ...next, equity: eq, finished: true };
}

export type SimStats = {
  trades: number;
  wins: number;
  winRate: number | null;
  totalPnl: number;
  avgR: number | null;
  best: number | null;
  worst: number | null;
  maxDrawdownPct: number;
  returnPct: number;
};

export function stats(s: SimState, equityNow: number): SimStats {
  const t = s.trades;
  const wins = t.filter((x) => x.pnl > 0).length;
  const rs = t.map((x) => x.r).filter((r): r is number => r != null);
  let peak = s.equity[0] ?? s.startCash;
  let maxDd = 0;
  for (const e of [...s.equity, equityNow]) {
    peak = Math.max(peak, e);
    maxDd = Math.max(maxDd, peak > 0 ? (peak - e) / peak : 0);
  }
  return {
    trades: t.length,
    wins,
    winRate: t.length ? wins / t.length : null,
    totalPnl: round2(t.reduce((sum, x) => sum + x.pnl, 0)),
    avgR: rs.length ? round2(rs.reduce((a, b) => a + b, 0) / rs.length) : null,
    best: t.length ? Math.max(...t.map((x) => x.pnl)) : null,
    worst: t.length ? Math.min(...t.map((x) => x.pnl)) : null,
    maxDrawdownPct: round2(maxDd * 100),
    returnPct: round2(((equityNow - s.startCash) / s.startCash) * 100),
  };
}

/** Journal as CSV (for the student's own records). */
export function journalCsv(trades: Trade[]): string {
  const esc = (v: string | number | null) => {
    const str = v == null ? "" : String(v);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const rows = [
    ["#", "Side", "Qty", "Entry session", "Entry", "Exit session", "Exit", "P&L (virtual ₹)", "R", "Exit reason", "Note"],
    ...trades.map((t) => [t.id, t.side, t.qty, t.entryIndex + 1, t.entry, t.exitIndex + 1, t.exit, t.pnl, t.r, t.reason, t.note]),
  ];
  return rows.map((r) => r.map(esc).join(",")).join("\n");
}
