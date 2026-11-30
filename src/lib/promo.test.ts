import { describe, expect, it } from "vitest";
import { buildCourseLineItems } from "@/lib/integrations/payments/magic-checkout";
import { PROMO_CODE_RE, describeDiscount, normalizePromoCode, parsePromoQuote, promoReasonMessage, promoStatus } from "./promo";

const okQuote = {
  ok: true,
  promo_code_id: "8b0f6a4e-4c6b-4a53-9a8f-2f1d5f0f3a11",
  code: "TEST20",
  description: "20% off",
  pricing_id: "0d6b0a32-0b1c-4f62-a8c5-5f0c9b8f7e22",
  course_id: "4f0e2b5a-7c3d-4e1f-9a2b-6c7d8e9f0a33",
  currency: "INR",
  list_paise: 1_000_000,
  discount_paise: 200_000,
  final_paise: 800_000,
};

describe("promo codes", () => {
  it("normalises what students type", () => {
    expect(normalizePromoCode("  welcome 10 ")).toBe("WELCOME10");
    expect(PROMO_CODE_RE.test("WELCOME10")).toBe(true);
    expect(PROMO_CODE_RE.test("EARLY-BIRD_2")).toBe(true);
    expect(PROMO_CODE_RE.test("AB")).toBe(false);
    expect(PROMO_CODE_RE.test("-START")).toBe(false);
    expect(PROMO_CODE_RE.test("BAD CODE")).toBe(false);
  });

  it("accepts a consistent quote from the database", () => {
    const q = parsePromoQuote(okQuote);
    expect(q.ok).toBe(true);
    if (q.ok) expect(q.final_paise).toBe(800_000);
  });

  it("rejects a quote whose numbers don't add up", () => {
    expect(parsePromoQuote({ ...okQuote, final_paise: 1 }).ok).toBe(false);
  });

  it("maps refusal reasons and unknown shapes", () => {
    expect(parsePromoQuote({ ok: false, reason: "expired" })).toEqual({ ok: false, reason: "expired", retryAfter: undefined });
    expect(parsePromoQuote({ ok: false, reason: "something_new" })).toMatchObject({ ok: false, reason: "error" });
    expect(parsePromoQuote(null)).toMatchObject({ ok: false, reason: "error" });
    expect(promoReasonMessage("not_found")).toBe("That code isn't valid.");
    expect(promoReasonMessage("rate_limited", 300)).toContain("5 min");
  });

  it("describes discounts for admins", () => {
    expect(describeDiscount({ discount_type: "percent", percent_off: 20, amount_off_paise: null })).toBe("20% off");
    expect(describeDiscount({ discount_type: "amount", percent_off: null, amount_off_paise: 50_000 })).toMatch(/500 off$/);
  });

  it("works out a code's status", () => {
    const base = { is_active: true, valid_from: null, valid_until: null, max_redemptions: null };
    const now = Date.parse("2026-11-21T10:00:00Z");
    expect(promoStatus(base, 0, now)).toBe("active");
    expect(promoStatus({ ...base, is_active: false }, 0, now)).toBe("inactive");
    expect(promoStatus({ ...base, valid_until: "2026-11-20T00:00:00Z" }, 0, now)).toBe("expired");
    expect(promoStatus({ ...base, valid_from: "2026-12-01T00:00:00Z" }, 0, now)).toBe("scheduled");
    expect(promoStatus({ ...base, max_redemptions: 2 }, 2, now)).toBe("used_up");
  });

  it("shows the full price struck through and charges the discounted price in Magic Checkout", () => {
    const items = buildCourseLineItems({
      slug: "30-day-bootcamp",
      pricingId: okQuote.pricing_id,
      title: "30-Day Practical Stock Market Bootcamp",
      amountPaise: okQuote.final_paise,
      compareAtPaise: okQuote.list_paise,
      siteUrl: "https://mesinstitute.com",
    });
    expect(items.line_items[0].price).toBe(1_000_000);
    expect(items.line_items[0].offer_price).toBe(800_000);
    expect(items.line_items_total).toBe(800_000);
  });
});
