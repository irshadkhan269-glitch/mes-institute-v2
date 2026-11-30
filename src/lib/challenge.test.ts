import { describe, expect, it } from "vitest";
import { assessEntry, checkRules, formatInr, formatR, formatRR, istToday, maxQuantity, num, planError, planMetrics, summarise, tradeResult, type EntryLike } from "./challenge";

const rules = { days: 30, maxRiskPct: 1, minRR: 2 };

function trade(over: Partial<EntryLike> = {}): EntryLike {
  return {
    kind: "trade",
    side: "long",
    entry_price: 500,
    stop_loss: 490,
    target_price: 520,
    quantity: 10,
    outcome: null,
    exit_price: null,
    followed_plan: null,
    reviewed_at: null,
    ...over,
  };
}

describe("planError", () => {
  it("accepts consistent long and short plans", () => {
    expect(planError({ side: "long", entry: 500, stop: 490, target: 520, quantity: 10 })).toBeNull();
    expect(planError({ side: "short", entry: 500, stop: 510, target: 480, quantity: 1 })).toBeNull();
  });
  it("rejects levels on the wrong side", () => {
    expect(planError({ side: "long", entry: 500, stop: 505, target: 520, quantity: 10 })).toMatch(/long/);
    expect(planError({ side: "short", entry: 500, stop: 490, target: 480, quantity: 10 })).toMatch(/short/);
  });
  it("rejects missing values and fractional quantity", () => {
    expect(planError({ side: "long", entry: 500, stop: 490, quantity: 10 })).toMatch(/prices/);
    expect(planError({ side: "long", entry: 500, stop: 490, target: 520, quantity: 1.5 })).toMatch(/quantity/);
    expect(planError({ entry: 500, stop: 490, target: 520, quantity: 1 })).toMatch(/long or short/);
  });
});

describe("planMetrics and rules", () => {
  it("computes risk, reward and reward-to-risk", () => {
    const m = planMetrics({ side: "long", entry: 500, stop: 490, target: 520, quantity: 10 }, 20000);
    expect(m.riskInr).toBe(100);
    expect(m.rewardInr).toBe(200);
    expect(m.rr).toBe(2);
    expect(m.riskPct).toBeCloseTo(0.5);
    expect(m.positionValue).toBe(5000);
    expect(checkRules(m, rules)).toEqual({ rrOk: true, riskOk: true });
  });
  it("flags too much risk and too little reward", () => {
    const m = planMetrics({ side: "short", entry: 200, stop: 210, target: 190, quantity: 50 }, 20000);
    expect(m.riskInr).toBe(500);
    expect(m.riskPct).toBeCloseTo(2.5);
    expect(checkRules(m, rules)).toEqual({ rrOk: false, riskOk: false });
  });
  it("can't judge risk without capital", () => {
    const m = planMetrics({ side: "long", entry: 100, stop: 95, target: 115, quantity: 5 }, null);
    expect(m.riskPct).toBeNull();
    expect(checkRules(m, rules).riskOk).toBeNull();
  });
  it("sizes the maximum quantity from capital and risk", () => {
    expect(maxQuantity(50000, 1, 482, 474)).toBe(62); // ₹500 ÷ ₹8 = 62.5
    expect(maxQuantity(50000, 1, 100, 100)).toBe(0);
  });
});

describe("tradeResult", () => {
  const plan = { side: "long" as const, entry: 500, stop: 490, target: 520, quantity: 10 };
  it("measures R and gross P&L for each outcome", () => {
    expect(tradeResult(plan, "target_hit", 520)).toEqual({ r: 2, pnlInr: 200 });
    expect(tradeResult(plan, "stop_hit", 490)).toEqual({ r: -1, pnlInr: -100 });
    expect(tradeResult(plan, "manual_exit", 505)).toEqual({ r: 0.5, pnlInr: 50 });
    expect(tradeResult(plan, "not_triggered", null)).toBeNull();
    expect(tradeResult(plan, null, null)).toBeNull();
  });
  it("handles shorts", () => {
    expect(tradeResult({ side: "short", entry: 300, stop: 306, target: 288, quantity: 4 }, "target_hit", 288)).toEqual({ r: 2, pnlInr: 48 });
  });
});

describe("assessEntry and summarise", () => {
  it("only counts rules kept after review", () => {
    expect(assessEntry(trade(), rules, 20000).keptRules).toBeNull();
    expect(assessEntry(trade({ reviewed_at: "x", followed_plan: true, outcome: "target_hit", exit_price: 520 }), rules, 20000).keptRules).toBe(true);
    expect(assessEntry(trade({ reviewed_at: "x", followed_plan: false, outcome: "stop_hit", exit_price: 490 }), rules, 20000).keptRules).toBe(false);
    // 1:1.5 breaks the 1:2 rule even if the plan was followed
    expect(assessEntry(trade({ target_price: 515, reviewed_at: "x", followed_plan: true, outcome: "target_hit", exit_price: 515 }), rules, 20000).keptRules).toBe(false);
  });
  it("accepts string numerics from Postgres", () => {
    const e = trade({ entry_price: "500.00" as unknown as number, stop_loss: "490" as unknown as number, target_price: "520" as unknown as number });
    expect(assessEntry(e, rules, null).metrics?.rr).toBe(2);
  });
  it("summarises a log", () => {
    const s = summarise(
      [
        trade({ reviewed_at: "x", followed_plan: true, outcome: "target_hit", exit_price: 520 }),
        trade({ reviewed_at: "x", followed_plan: true, outcome: "stop_hit", exit_price: 490 }),
        { ...trade(), kind: "no_trade", side: null, entry_price: null, stop_loss: null, target_price: null, quantity: null, reviewed_at: "x", followed_plan: true },
        trade(),
      ],
      rules,
      20000,
    );
    expect(s).toMatchObject({ daysLogged: 4, trades: 3, noTradeDays: 1, reviewed: 3, awaitingReview: 1, adherencePct: 100, closedTrades: 2, wins: 1, losses: 1, totalR: 1, avgR: 0.5, totalPnlInr: 100, percent: 13 });
  });
});

describe("formatting", () => {
  it("formats R, reward-to-risk and rupees", () => {
    expect(formatR(2)).toBe("+2.00R");
    expect(formatR(-1)).toBe("−1.00R");
    expect(formatR(0)).toBe("0.00R");
    expect(formatRR(2)).toBe("1:2");
    expect(formatRR(1.5)).toBe("1:1.5");
    expect(formatRR(2.333)).toBe("1:2.33");
    expect(formatInr(-1500)).toMatch(/^−₹1,500/);
    expect(formatInr(250, true)).toMatch(/^\+₹250/);
  });
  it("parses numerics and IST dates", () => {
    expect(num("12.50")).toBe(12.5);
    expect(num("")).toBeNull();
    expect(num(null)).toBeNull();
    expect(istToday(new Date("2026-11-24T20:00:00Z"))).toBe("2026-11-25");
  });
});
