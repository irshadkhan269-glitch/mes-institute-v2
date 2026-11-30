import { describe, expect, it } from "vitest";
import { generateSeries, movingAverage } from "./market-data";

describe("generateSeries", () => {
  it("is deterministic for a seed", () => {
    expect(generateSeries(20, 3)).toEqual(generateSeries(20, 3));
  });
  it("produces valid OHLC candles", () => {
    for (const c of generateSeries(60, 11)) {
      expect(c.h).toBeGreaterThanOrEqual(Math.max(c.o, c.c));
      expect(c.l).toBeLessThanOrEqual(Math.min(c.o, c.c));
    }
  });
  it("trends upward overall (the shape the hero teaches)", () => {
    const s = generateSeries(48, 11);
    expect(s[s.length - 1].c).toBeGreaterThan(s[0].o);
  });
});

describe("movingAverage", () => {
  it("averages closes over the window", () => {
    const s = [1, 2, 3, 4].map((c) => ({ o: c, h: c, l: c, c, v: 1 }));
    expect(movingAverage(s, 2)).toEqual([1, 1.5, 2.5, 3.5]);
  });
});
