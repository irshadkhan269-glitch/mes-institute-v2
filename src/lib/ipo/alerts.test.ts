import { describe, expect, it } from "vitest";
import { composeAlertEmail, planAlerts, type Recipient } from "./alerts";
import type { Ipo, IpoDetail } from "./types";

const TODAY = "2026-12-01";
const ipo = (over: Partial<Ipo>): Ipo => ({
  id: "x-ipo",
  symbol: null,
  name: "X IPO",
  status: "upcoming",
  isin: null,
  issueType: "mainboard",
  issueSizeCr: 100,
  industry: null,
  priceMin: 100,
  priceMax: 105,
  biddingStart: TODAY,
  biddingEnd: "2026-12-03",
  subscription: null,
  ...over,
});
const who = (over: Partial<Recipient>): Recipient => ({ userId: "u1", email: "u1@example.com", digest: false, includeSme: false, watched: [], ...over });

const MAIN_OPENS = ipo({ id: "main-opens-ipo", name: "Main Opens IPO" });
const SME_OPENS = ipo({ id: "sme-opens-ipo", name: "Sme Opens IPO", issueType: "sme" });
const CLOSES = ipo({ id: "closes-ipo", name: "Closes IPO", status: "open", biddingStart: "2026-11-27", biddingEnd: TODAY });
const ONE_DAY = ipo({ id: "one-day-ipo", name: "One Day IPO", biddingStart: TODAY, biddingEnd: TODAY });
const LATER = ipo({ id: "later-ipo", biddingStart: "2026-12-05", biddingEnd: "2026-12-09" });
const LISTED = ipo({ id: "listed-ipo", status: "listed", biddingStart: TODAY });
const ALL = [MAIN_OPENS, SME_OPENS, CLOSES, ONE_DAY, LATER, LISTED];

describe("planAlerts", () => {
  it("finds today's openings and closings", () => {
    const p = planAlerts(ALL, [], TODAY);
    expect(p.opensToday.map((i) => i.id)).toEqual(["main-opens-ipo", "sme-opens-ipo", "one-day-ipo"]);
    expect(p.closesToday.map((i) => i.id)).toEqual(["closes-ipo"]);
  });

  it("sends daily subscribers mainboard openings only, unless they include SME", () => {
    const p = planAlerts(ALL, [who({ userId: "a", digest: true }), who({ userId: "b", digest: true, includeSme: true })], TODAY);
    expect(p.byUser.get("a")).toEqual([
      { ipoId: "main-opens-ipo", kind: "opens_today" },
      { ipoId: "one-day-ipo", kind: "opens_today" },
    ]);
    expect(p.byUser.get("b")?.map((a) => a.ipoId)).toEqual(["main-opens-ipo", "sme-opens-ipo", "one-day-ipo"]);
  });

  it("sends reminders for watched IPOs on opening and closing day, without the daily email", () => {
    const p = planAlerts(ALL, [who({ userId: "w", watched: ["sme-opens-ipo", "closes-ipo", "later-ipo"] })], TODAY);
    expect(p.byUser.get("w")).toEqual([
      { ipoId: "sme-opens-ipo", kind: "opens_today" },
      { ipoId: "closes-ipo", kind: "closes_today" },
    ]);
  });

  it("does not double up when a daily subscriber also watches an opening IPO", () => {
    const p = planAlerts(ALL, [who({ userId: "d", digest: true, watched: ["main-opens-ipo"] })], TODAY);
    expect(p.byUser.get("d")?.filter((a) => a.ipoId === "main-opens-ipo")).toHaveLength(1);
  });

  it("leaves out people with nothing to receive and ignores closed/listed IPOs", () => {
    const p = planAlerts([LATER, LISTED], [who({ digest: true, includeSme: true, watched: ["listed-ipo"] })], TODAY);
    expect(p.byUser.size).toBe(0);
  });
});

describe("composeAlertEmail", () => {
  const detail: IpoDetail = {
    ...MAIN_OPENS,
    dailyStart: "10:00",
    dailyEnd: "17:00",
    faceValue: 10,
    tickSize: null,
    lotSize: 142,
    minQuantity: 142,
    cutOffPrice: null,
    listingPrice: null,
    listingExchange: "NSE,BSE",
    rhpUrl: null,
    drhpUrl: null,
    timeline: { preApplyStart: null, applicationStart: TODAY, applicationEnd: "2026-12-03", allotmentStart: null, allotment: null, refundInitiation: null, listing: null, mandateEnd: null },
    registrar: null,
  };

  it("writes a single-IPO email with the key facts and links", () => {
    const e = composeAlertEmail([{ kind: "opens_today", ipo: MAIN_OPENS, detail }], { siteUrl: "https://mesinstitute.com/", today: TODAY });
    expect(e.subject).toBe("Main Opens IPO opens today");
    expect(e.text).toContain("Price band: ₹100 – ₹105 · Lot: 142 shares · Minimum at the upper price: ₹14,910");
    expect(e.text).toContain("Bidding: 1 Dec – 3 Dec 2026, 10:00–17:00 IST");
    expect(e.text).toContain("https://mesinstitute.com/ipo/main-opens-ipo");
    expect(e.text).toContain("https://mesinstitute.com/ipo#alerts");
    expect(e.text).toContain("not advice");
  });

  it("summarises several alerts in the subject", () => {
    const e = composeAlertEmail(
      [
        { kind: "opens_today", ipo: MAIN_OPENS },
        { kind: "opens_today", ipo: SME_OPENS },
        { kind: "closes_today", ipo: CLOSES },
      ],
      { siteUrl: "https://mesinstitute.com", today: TODAY },
    );
    expect(e.subject).toBe("IPO alert: 2 IPOs open today, 1 closes today");
    expect(e.text).toContain("CLOSES TODAY (YOUR REMINDER)");
  });

  it("escapes names in the HTML version", () => {
    const evil = ipo({ id: "evil-ipo", name: `<img src=x onerror="alert(1)"> IPO` });
    const e = composeAlertEmail([{ kind: "opens_today", ipo: evil }], { siteUrl: "https://mesinstitute.com", today: TODAY });
    expect(e.html).not.toContain("<img src=x");
    expect(e.html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt; IPO");
  });
});
