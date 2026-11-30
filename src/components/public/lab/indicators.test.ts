import { describe, expect, it } from "vitest";
import { ema, rsi, sma, swings } from "./indicators";

describe("sma", () => {
  it("averages a sliding window and leaves the warm-up undefined", () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });
  it("period 1 returns the input", () => {
    expect(sma([5, 7, 9], 1)).toEqual([5, 7, 9]);
  });
  it("rejects invalid periods", () => {
    expect(() => sma([1], 0)).toThrow();
  });
});

describe("ema", () => {
  it("is seeded with the SMA and then weights recent values", () => {
    const out = ema([2, 4, 6, 8, 10], 3);
    expect(out.slice(0, 2)).toEqual([null, null]);
    expect(out[2]).toBeCloseTo(4); // SMA of 2,4,6
    expect(out[3]).toBeCloseTo(6); // 8*0.5 + 4*0.5
    expect(out[4]).toBeCloseTo(8); // 10*0.5 + 6*0.5
  });
  it("returns all nulls when there is not enough data", () => {
    expect(ema([1, 2], 5)).toEqual([null, null]);
  });
});

describe("rsi", () => {
  it("is 100 for a series that only rises", () => {
    const up = Array.from({ length: 20 }, (_, i) => i + 1);
    const out = rsi(up, 14);
    expect(out[13]).toBeNull();
    expect(out[14]).toBe(100);
    expect(out[19]).toBe(100);
  });
  it("is 0 for a series that only falls", () => {
    const down = Array.from({ length: 20 }, (_, i) => 100 - i);
    expect(rsi(down, 14)[19]).toBe(0);
  });
  it("stays within 0–100 and is 50 for a flat series", () => {
    const flat = new Array(20).fill(10);
    expect(rsi(flat, 14)[15]).toBe(50);
    const zig = Array.from({ length: 60 }, (_, i) => 100 + Math.sin(i) * 5);
    for (const v of rsi(zig, 14)) {
      if (v === null) continue;
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });
});

describe("swings", () => {
  it("finds an isolated peak and trough", () => {
    const highs = [1, 2, 3, 9, 3, 2, 1, 2, 3];
    const lows = [5, 5, 5, 5, 5, 5, 0, 5, 5];
    const { peaks, troughs } = swings(highs, lows, 2);
    expect(peaks).toEqual([3]);
    expect(troughs).toEqual([6]);
  });
});
