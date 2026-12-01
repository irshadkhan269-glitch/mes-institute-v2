import { describe, expect, it } from "vitest";
import { canRemind, daysBetween, effectiveStatus, ipoDate, istToday, minimumAmount, priceBandLabel, sortBoard, subscriptionLabel, timingNote } from "./format";
import type { Ipo } from "./types";

const ipo = (over: Partial<Ipo>): Ipo => ({
  id: "x-ipo",
  symbol: "X",
  name: "X IPO",
  status: "open",
  isin: null,
  issueType: "mainboard",
  issueSizeCr: 100,
  industry: null,
  priceMin: 100,
  priceMax: 105,
  biddingStart: "2026-12-01",
  biddingEnd: "2026-12-03",
  subscription: 1.5,
  ...over,
});

describe("istToday", () => {
  it("uses the Indian calendar date", () => {
    expect(istToday(new Date("2026-11-30T18:29:00Z"))).toBe("2026-11-30");
    expect(istToday(new Date("2026-11-30T18:31:00Z"))).toBe("2026-12-01");
  });
});

describe("labels", () => {
  it("formats price bands", () => {
    expect(priceBandLabel({ priceMin: 51, priceMax: 52 })).toBe("₹51 – ₹52");
    expect(priceBandLabel({ priceMin: 83, priceMax: 83 })).toBe("₹83");
    expect(priceBandLabel({ priceMin: null, priceMax: null })).toBe("Not announced");
  });
  it("formats dates without shifting the day", () => {
    expect(ipoDate("2026-05-25")).toBe("25 May 2026");
    expect(ipoDate("2026-05-25", false)).toBe("25 May");
  });
  it("hides subscription before bidding", () => {
    expect(subscriptionLabel({ status: "upcoming", subscription: 0 })).toBeNull();
    expect(subscriptionLabel({ status: "open", subscription: 1.27 })).toBe("1.27×");
  });
  it("computes the minimum amount at the upper price", () => {
    expect(minimumAmount({ minQuantity: 6000, lotSize: 3000, priceMax: 41 })).toBe(246000);
    expect(minimumAmount({ minQuantity: null, lotSize: 150, priceMax: 99.5 })).toBe(14925);
    expect(minimumAmount({ minQuantity: null, lotSize: null, priceMax: 41 })).toBeNull();
  });
});

describe("timing", () => {
  it("counts days", () => {
    expect(daysBetween("2026-12-01", "2026-12-03")).toBe(2);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
  });
  it("describes open and upcoming IPOs", () => {
    expect(timingNote(ipo({ biddingEnd: "2026-12-01" }), "2026-12-01")).toBe("Closes today");
    expect(timingNote(ipo({ biddingEnd: "2026-12-02" }), "2026-12-01")).toBe("Closes tomorrow");
    expect(timingNote(ipo({ status: "upcoming", biddingStart: "2026-12-04" }), "2026-12-01")).toBe("Opens in 3 days");
    expect(timingNote(ipo({ status: "upcoming", biddingStart: null }), "2026-12-01")).toBe("Dates not announced");
    expect(timingNote(ipo({ status: "listed" }), "2026-12-01")).toBeNull();
  });
  it("allows reminders only before bidding ends", () => {
    expect(canRemind(ipo({}), "2026-12-03")).toBe(true);
    expect(canRemind(ipo({}), "2026-12-04")).toBe(false);
    expect(canRemind(ipo({ status: "closed" }), "2026-12-01")).toBe(false);
    expect(canRemind(ipo({ status: "upcoming", biddingEnd: null }), "2026-12-01")).toBe(true);
  });
});

describe("effectiveStatus", () => {
  it("goes by the bidding dates for open and upcoming IPOs", () => {
    // Upstox says "open" (its pre-apply window) but bidding starts tomorrow
    expect(effectiveStatus(ipo({ status: "open", biddingStart: "2026-12-02", biddingEnd: "2026-12-04" }), "2026-12-01")).toBe("upcoming");
    // Upstox still says "upcoming" on the first bidding day
    expect(effectiveStatus(ipo({ status: "upcoming", biddingStart: "2026-12-01", biddingEnd: "2026-12-03" }), "2026-12-01")).toBe("open");
    // Upstox still says "open" after bidding ended
    expect(effectiveStatus(ipo({ status: "open", biddingStart: "2026-11-25", biddingEnd: "2026-11-27" }), "2026-12-01")).toBe("closed");
    expect(effectiveStatus(ipo({ status: "upcoming", biddingStart: null, biddingEnd: null }), "2026-12-01")).toBe("upcoming");
  });
  it("keeps closed and listed as reported", () => {
    expect(effectiveStatus(ipo({ status: "listed", biddingStart: "2026-12-01" }), "2026-12-01")).toBe("listed");
    expect(effectiveStatus(ipo({ status: "closed", biddingEnd: "2026-12-05" }), "2026-12-01")).toBe("closed");
  });
});

describe("sortBoard", () => {
  it("orders open by closing date, upcoming by opening date (undated last), recent ones newest first", () => {
    const s = sortBoard({
      open: [ipo({ id: "a", biddingEnd: "2026-12-05" }), ipo({ id: "b", biddingEnd: "2026-12-02" })],
      upcoming: [ipo({ id: "c", status: "upcoming", biddingStart: null }), ipo({ id: "d", status: "upcoming", biddingStart: "2026-12-09" })],
      closed: [ipo({ id: "e", status: "closed", biddingEnd: "2026-11-20" }), ipo({ id: "f", status: "closed", biddingEnd: "2026-11-28" })],
      listed: [],
    });
    expect(s.open.map((i) => i.id)).toEqual(["b", "a"]);
    expect(s.upcoming.map((i) => i.id)).toEqual(["d", "c"]);
    expect(s.closed.map((i) => i.id)).toEqual(["f", "e"]);
  });
});
