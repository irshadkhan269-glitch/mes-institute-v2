import { z } from "zod";
import { formatPaise } from "@/lib/utils";

/**
 * Promo codes — shared helpers. The discount itself is always computed in the database
 * (`quote_promo_code`), both when a student previews a code and again when the order is created.
 */

export const PROMO_CODE_RE = /^[A-Z0-9][A-Z0-9_-]{2,31}$/;

export function normalizePromoCode(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}

export const PROMO_REASONS = [
  "sign_in",
  "rate_limited",
  "not_found",
  "not_purchasable",
  "not_started",
  "expired",
  "wrong_course",
  "below_minimum",
  "exhausted",
  "already_used",
  "no_discount",
] as const;
export type PromoReason = (typeof PROMO_REASONS)[number] | "error";

const okSchema = z.object({
  ok: z.literal(true),
  promo_code_id: z.uuid(),
  code: z.string(),
  description: z.string().nullable().optional(),
  pricing_id: z.uuid(),
  course_id: z.uuid(),
  currency: z.string(),
  list_paise: z.number().int().positive(),
  discount_paise: z.number().int().positive(),
  final_paise: z.number().int().positive(),
});
const failSchema = z.object({ ok: z.literal(false), reason: z.string(), retry_after: z.number().optional() });

export type PromoQuoteOk = z.infer<typeof okSchema>;
export type PromoQuote = PromoQuoteOk | { ok: false; reason: PromoReason; retryAfter?: number };

/** Validate the database's quote result; anything unexpected becomes an "error" quote. */
export function parsePromoQuote(data: unknown): PromoQuote {
  const ok = okSchema.safeParse(data);
  if (ok.success && ok.data.final_paise === ok.data.list_paise - ok.data.discount_paise) return ok.data;
  const fail = failSchema.safeParse(data);
  if (fail.success) {
    const reason = (PROMO_REASONS as readonly string[]).includes(fail.data.reason) ? (fail.data.reason as PromoReason) : "error";
    return { ok: false, reason, retryAfter: fail.data.retry_after };
  }
  return { ok: false, reason: "error" };
}

/** Student-facing message for a code that can't be applied. Deliberately vague about codes that don't exist. */
export function promoReasonMessage(reason: PromoReason, retryAfter?: number): string {
  switch (reason) {
    case "sign_in":
      return "Please sign in again to use a promo code.";
    case "rate_limited":
      return `Too many attempts. Please try again${retryAfter ? ` in ${Math.ceil(retryAfter / 60)} min` : " shortly"}.`;
    case "not_found":
      return "That code isn't valid.";
    case "not_purchasable":
      return "Promo codes can't be used for this course right now.";
    case "not_started":
      return "That code isn't active yet.";
    case "expired":
      return "That code has expired.";
    case "wrong_course":
      return "That code is for a different course.";
    case "below_minimum":
      return "That code doesn't apply to this course's price.";
    case "exhausted":
      return "That code has reached its usage limit.";
    case "already_used":
      return "You've already used that code.";
    case "no_discount":
      return "That code doesn't reduce the price of this course.";
    default:
      return "We couldn't check that code. Please try again.";
  }
}

/** "20% off" / "₹500 off" for admin lists. */
export function describeDiscount(p: { discount_type: string; percent_off: number | null; amount_off_paise: number | null }, currency = "INR"): string {
  if (p.discount_type === "percent" && p.percent_off != null) return `${Number(p.percent_off)}% off`;
  if (p.discount_type === "amount" && p.amount_off_paise != null) return `${formatPaise(p.amount_off_paise, currency)} off`;
  return "—";
}

/** Status of a code at a moment in time, for admin lists and filters. */
export function promoStatus(
  p: { is_active: boolean; valid_from: string | null; valid_until: string | null; max_redemptions: number | null },
  redeemed: number,
  now = Date.now(),
): "active" | "inactive" | "scheduled" | "expired" | "used_up" {
  if (!p.is_active) return "inactive";
  if (p.valid_until && new Date(p.valid_until).getTime() <= now) return "expired";
  if (p.max_redemptions != null && redeemed >= p.max_redemptions) return "used_up";
  if (p.valid_from && new Date(p.valid_from).getTime() > now) return "scheduled";
  return "active";
}
