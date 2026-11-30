import { describe, expect, it } from "vitest";
import { buildSetup, buildSetups, CYCLE, FORWARD_COUNT, HISTORY_COUNT, phaseAt, SETUP_PLAN, T } from "./trade-plan-data";

describe("trade-plan-data", () => {
  it("builds one setup per plan with a 1:2 reward-to-risk", () => {
    const setups = buildSetups();
    expect(setups).toHaveLength(SETUP_PLAN.length);
    for (const s of setups) {
      expect(s.history).toHaveLength(HISTORY_COUNT);
      expect(s.forward).toHaveLength(FORWARD_COUNT);
      expect((s.target - s.entry) / (s.entry - s.stop)).toBeCloseTo(2);
      expect(s.history[s.history.length - 1].c).toBeCloseTo(s.entry);
    }
  });

  it("never touches an exit before the final candle, then reaches the planned one", () => {
    for (const { seed, outcome } of SETUP_PLAN) {
      const s = buildSetup(seed, outcome);
      const before = s.forward.slice(0, -1);
      for (const c of before) {
        expect(c.h).toBeLessThan(s.target);
        expect(c.l).toBeGreaterThan(s.stop);
      }
      const last = s.forward[s.forward.length - 1];
      if (outcome === "target") {
        expect(last.h).toBeGreaterThanOrEqual(s.target);
        expect(last.l).toBeGreaterThan(s.stop);
      } else {
        expect(last.l).toBeLessThanOrEqual(s.stop);
        expect(last.h).toBeLessThan(s.target);
      }
    }
  });

  it("produces valid candles", () => {
    for (const s of buildSetups()) {
      for (const c of [...s.history, ...s.forward]) {
        expect(c.h).toBeGreaterThanOrEqual(Math.max(c.o, c.c));
        expect(c.l).toBeLessThanOrEqual(Math.min(c.o, c.c));
      }
    }
  });

  it("includes both outcomes, so the loop never implies every trade wins", () => {
    const outcomes = new Set(buildSetups().map((s) => s.outcome));
    expect(outcomes).toEqual(new Set(["target", "stop"]));
  });

  it("maps the cycle onto plan, protect and repeat", () => {
    expect(phaseAt(0.5).phase).toBe(0);
    expect(phaseAt(T.forwardStart + 0.1).phase).toBe(1);
    expect(phaseAt(T.outcome[1] + 0.1).phase).toBe(2);
    expect(phaseAt(CYCLE + 0.5).phase).toBe(0);
    const p = phaseAt(T.forwardStart / 2);
    expect(p.progress).toBeGreaterThan(0.4);
    expect(p.progress).toBeLessThan(0.6);
    // Forward candles finish before the outcome beat
    expect(T.forwardStart + FORWARD_COUNT * T.forwardStagger).toBeLessThanOrEqual(T.outcome[0] + T.rise);
  });
});
