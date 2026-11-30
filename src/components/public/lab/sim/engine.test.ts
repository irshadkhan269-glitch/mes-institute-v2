import { describe, expect, it } from "vitest";
import type { Bar } from "../sim-data";
import { equityAt, initialState, journalCsv, simReducer, stats, suggestQty, validateExits, validateOrder, type SimState } from "./engine";
import { SCENARIOS, scenarioBars, tick } from "./scenarios";

const bar = (i: number, o: number, h: number, l: number, c: number): Bar => ({ i, o, h, l, c, v: 1000 });

// Session 0 is history; trading starts after it.
function setup(rest: [number, number, number, number][]) {
  const bars = [bar(0, 100, 101, 99, 100), ...rest.map(([o, h, l, c], k) => bar(k + 1, o, h, l, c))];
  const reduce = simReducer(bars);
  return { bars, reduce, s0: initialState("test", 1, 10_000) };
}

describe("order validation", () => {
  const { bars, s0 } = setup([[100, 102, 99, 101]]);
  it("accepts a sensible long order", () => {
    expect(validateOrder(s0, bars, { side: "long", qty: 10, sl: 95, tp: 110, note: "" })).toEqual([]);
  });
  it("rejects wrong-side stops and targets, bad quantities and unaffordable size", () => {
    expect(validateOrder(s0, bars, { side: "long", qty: 10, sl: 105, tp: null, note: "" }).join()).toContain("below");
    expect(validateOrder(s0, bars, { side: "short", qty: 10, sl: 95, tp: null, note: "" }).join()).toContain("above");
    expect(validateOrder(s0, bars, { side: "long", qty: 1.5, sl: null, tp: null, note: "" }).join()).toContain("whole number");
    expect(validateOrder(s0, bars, { side: "long", qty: 1000, sl: null, tp: null, note: "" }).join()).toContain("Not enough");
  });
});

describe("fills and exits", () => {
  it("fills at the next session's open and marks equity at the close", () => {
    const { reduce, s0, bars } = setup([[102, 104, 101, 103]]);
    let s = reduce(s0, { type: "place", order: { side: "long", qty: 10, sl: null, tp: null, note: "trend" } });
    expect(s.pending?.kind).toBe("open");
    s = reduce(s, { type: "step" });
    // last session → auto-finish closes at the close
    expect(s.finished).toBe(true);
    expect(s.trades[0]).toMatchObject({ entry: 102, exit: 103, pnl: 10, reason: "end", note: "trend" });
    expect(equityAt(s, bars)).toBe(10_010);
  });

  it("hits the stop, including a gap through it", () => {
    const { reduce, s0 } = setup([
      [100, 101, 99, 100],
      [94, 95, 92, 93], // gaps below the stop at 96
      [93, 94, 92, 93],
    ]);
    let s = reduce(s0, { type: "place", order: { side: "long", qty: 10, sl: 96, tp: 110, note: "" } });
    s = reduce(s, { type: "step" }); // filled at 100
    s = reduce(s, { type: "step" }); // gap → exit at the open, 94
    expect(s.trades[0]).toMatchObject({ entry: 100, exit: 94, reason: "stop", pnl: -60 });
    expect(s.trades[0].r).toBeCloseTo(-1.5); // risk was 4 per share, lost 6
  });

  it("takes the target and computes R", () => {
    const { reduce, s0 } = setup([
      [100, 101, 99, 100],
      [101, 109, 100, 108],
      [108, 109, 107, 108],
    ]);
    let s = reduce(s0, { type: "place", order: { side: "long", qty: 5, sl: 96, tp: 108, note: "" } });
    s = reduce(s, { type: "step" });
    s = reduce(s, { type: "step" });
    expect(s.trades[0]).toMatchObject({ exit: 108, reason: "target", pnl: 40 });
    expect(s.trades[0].r).toBe(2);
  });

  it("assumes the stop fills first when one session touches both levels", () => {
    const { reduce, s0 } = setup([
      [100, 101, 99, 100],
      [100, 112, 90, 105],
      [105, 106, 104, 105],
    ]);
    let s = reduce(s0, { type: "place", order: { side: "long", qty: 1, sl: 95, tp: 110, note: "" } });
    s = reduce(s, { type: "step" });
    s = reduce(s, { type: "step" });
    expect(s.trades[0].reason).toBe("stop");
  });

  it("handles shorts symmetrically", () => {
    const { reduce, s0 } = setup([
      [100, 101, 99, 100],
      [99, 100, 91, 92],
      [92, 93, 91, 92],
    ]);
    let s = reduce(s0, { type: "place", order: { side: "short", qty: 10, sl: 104, tp: 92, note: "" } });
    s = reduce(s, { type: "step" });
    s = reduce(s, { type: "step" });
    expect(s.trades[0]).toMatchObject({ side: "short", entry: 100, exit: 92, reason: "target", pnl: 80 });
  });

  it("closes manually at the next open and lets you move exits", () => {
    const { reduce, s0, bars } = setup([
      [100, 101, 99, 100],
      [102, 103, 101, 102],
      [103, 104, 102, 103],
      [104, 105, 103, 104],
    ]);
    let s = reduce(s0, { type: "place", order: { side: "long", qty: 10, sl: 95, tp: null, note: "" } });
    s = reduce(s, { type: "step" });
    s = reduce(s, { type: "step" });
    expect(validateExits(s, bars, 99, null)).toEqual([]);
    s = reduce(s, { type: "exits", sl: 99, tp: null });
    expect(s.position?.sl).toBe(99);
    s = reduce(s, { type: "exits", sl: 200, tp: null }); // invalid → ignored
    expect(s.position?.sl).toBe(99);
    s = reduce(s, { type: "close" });
    s = reduce(s, { type: "step" });
    expect(s.trades[0]).toMatchObject({ exit: 103, reason: "manual", pnl: 30 });
  });

  it("ignores orders while one is pending or a position is open", () => {
    const { reduce, s0 } = setup([[100, 101, 99, 100], [100, 101, 99, 100]]);
    const order = { side: "long" as const, qty: 1, sl: null, tp: null, note: "" };
    const s1 = reduce(s0, { type: "place", order });
    expect(reduce(s1, { type: "place", order })).toBe(s1);
    expect(reduce(s1, { type: "cancel" }).pending).toBeNull();
  });

  it("finishing closes the open position at the last close", () => {
    const { reduce, s0 } = setup([[100, 101, 99, 100], [100, 103, 99, 102], [102, 103, 101, 102]]);
    let s = reduce(s0, { type: "place", order: { side: "long", qty: 2, sl: null, tp: null, note: "" } });
    s = reduce(s, { type: "step" });
    s = reduce(s, { type: "step" });
    s = reduce(s, { type: "finish" });
    expect(s.finished).toBe(true);
    expect(s.trades.at(-1)).toMatchObject({ reason: "end", exit: 102 });
    expect(s.equity.at(-1)).toBe(s.cash);
    expect(reduce(s, { type: "step" })).toBe(s);
  });
});

describe("sizing, stats and journal", () => {
  it("sizes positions from the risk rule and cash", () => {
    expect(suggestQty(100_000, 100_000, 1, 500, 490)).toBe(100); // ₹1,000 risk ÷ ₹10 per share
    expect(suggestQty(100_000, 10_000, 1, 500, 490)).toBe(20); // capped by cash
    expect(suggestQty(100_000, 100_000, 1, 500, 500)).toBe(0);
  });

  it("summarises results", () => {
    const s: SimState = {
      ...initialState("x", 1, 10_000),
      cash: 10_050,
      equity: [10_000, 10_200, 9_900, 10_050],
      trades: [
        { id: 1, side: "long", qty: 1, entry: 1, exit: 2, entryIndex: 1, exitIndex: 2, pnl: 200, r: 2, reason: "target", note: "" },
        { id: 2, side: "short", qty: 1, entry: 1, exit: 2, entryIndex: 3, exitIndex: 4, pnl: -150, r: -1, reason: "stop", note: "a, \"quoted\" note" },
      ],
    };
    const st = stats(s, 10_050);
    expect(st).toMatchObject({ trades: 2, wins: 1, winRate: 0.5, totalPnl: 50, avgR: 0.5, best: 200, worst: -150, returnPct: 0.5 });
    expect(st.maxDrawdownPct).toBeCloseTo(2.94, 2);
    const csv = journalCsv(s.trades);
    expect(csv.split("\n")).toHaveLength(3);
    expect(csv).toContain('"a, ""quoted"" note"');
  });
});

describe("scenarios", () => {
  it("are deterministic, well-formed and on 5-paisa ticks", () => {
    for (const sc of SCENARIOS) {
      const a = scenarioBars(sc);
      expect(a).toEqual(scenarioBars(sc));
      expect(a.length).toBe(sc.regimes.reduce((n, r) => n + r.bars, 0));
      expect(sc.history).toBeLessThan(a.length - 50);
      for (const b of a) {
        expect(b.h).toBeGreaterThanOrEqual(Math.max(b.o, b.c));
        expect(b.l).toBeLessThanOrEqual(Math.min(b.o, b.c));
        expect(b.l).toBeGreaterThan(0);
        for (const p of [b.o, b.h, b.l, b.c]) expect(Math.abs(p * 20 - Math.round(p * 20))).toBeLessThan(1e-6);
      }
    }
    expect(tick(100.03)).toBe(100.05);
  });

  it("never name a real instrument", () => {
    for (const sc of SCENARIOS) expect(sc.asset).toMatch(/^Practice Asset [A-Z]$/);
  });
});
