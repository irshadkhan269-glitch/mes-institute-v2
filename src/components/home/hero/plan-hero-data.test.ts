import { describe, expect, it } from "vitest";
import { buildPath, CHART_X1, EXAMPLE_PLAN, inr, LEVELS, planFigures, priceAt, RISK_MAX, RISK_MIN, RISK_STEPS } from "./plan-hero-data";

describe("hero trade plan maths", () => {
  it("sizes the example position from 1% risk", () => {
    const f = planFigures(1);
    expect(f.riskAmount).toBe(1000);
    expect(f.stopDistance).toBe(4.2);
    expect(f.quantity).toBe(238);
    expect(f.lossIfStopped).toBe(999.6);
    expect(f.target).toBe(420.9);
    expect(f.gainAtTarget).toBe(1999.2);
  });

  it("never risks more than the budget, at every step the hero shows", () => {
    for (let r = RISK_MIN; r <= RISK_MAX; r += 0.25) {
      const f = planFigures(r);
      expect(f.lossIfStopped).toBeLessThanOrEqual(f.riskAmount);
      expect(f.riskAmount - f.lossIfStopped).toBeLessThan(f.stopDistance);
    }
    expect(RISK_STEPS.map((r) => planFigures(r).quantity)).toEqual([119, 238, 476, 238]);
  });

  it("returns zero shares when the stop isn't below the entry", () => {
    expect(planFigures(1, { ...EXAMPLE_PLAN, stop: 412.5 }).quantity).toBe(0);
  });

  it("formats rupees the Indian way", () => {
    expect(inr(100000)).toBe("₹1,00,000");
    expect(inr(999.6, 2)).toBe("₹999.60");
  });
});

describe("hero price path", () => {
  it("reaches the entry, then stays inside the plan until the exit it is meant to hit", () => {
    for (const outcome of ["target", "stop"] as const) {
      const pts = buildPath(7, outcome);
      const entryIdx = pts.findIndex((p) => p[1] === LEVELS.entry);
      expect(entryIdx).toBeGreaterThan(0);
      const after = pts.slice(entryIdx + 1, -1);
      for (const [, y] of after) {
        expect(y).toBeGreaterThan(LEVELS.target);
        expect(y).toBeLessThan(LEVELS.stop);
      }
      const last = pts[pts.length - 1];
      expect(last[0]).toBeCloseTo(CHART_X1);
      expect(last[1]).toBe(outcome === "target" ? LEVELS.target : LEVELS.stop);
    }
  });

  it("maps chart levels to the example prices", () => {
    expect(priceAt(LEVELS.entry)).toBe(412.5);
    expect(priceAt(LEVELS.target)).toBe(420.9);
    expect(priceAt(LEVELS.stop)).toBe(408.3);
  });
});
