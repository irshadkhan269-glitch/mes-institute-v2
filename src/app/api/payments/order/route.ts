import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getFeatureFlags, primaryPricing } from "@/lib/data/catalogue";
import * as razorpay from "@/lib/integrations/payments/razorpay";
import { buildCourseLineItems } from "@/lib/integrations/payments/magic-checkout";
import { publicEnv } from "@/lib/env";
import { orderIdempotencyKey } from "@/lib/integrations/payments/razorpay-signature";
import { getMyCourseIds } from "@/app/academy/_lib/data";
import { PROMO_CODE_RE, normalizePromoCode, parsePromoQuote, promoReasonMessage } from "@/lib/promo";

const bodySchema = z.object({ courseId: z.uuid(), promoCode: z.string().max(40).optional() });
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/**
 * Creates (or reuses) an order for a one-time course purchase. The amount always comes from the DB; a promo
 * code is re-quoted here by the database, so the browser never decides the price.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.nextUrl.host) return fail(403, "Forbidden");
  const rl = await rateLimit(`pay-order:${clientIp(request.headers)}`, 10, 60_000);
  if (!rl.ok) return fail(429, "Too many attempts. Please wait a minute.");

  const access = await getAccess();
  if (!access?.isStudent) return fail(401, "Please sign in as a student.");
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(400, "Invalid request.");

  const flags = await getFeatureFlags();
  const admin = createAdminClient();
  if (!razorpay.isConfigured() || !flags["module.payments"] || !admin) return fail(503, "Online payments are not enabled yet. Please contact admissions.");

  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, title, summary, course_pricing(*), course_eligibility_rules(id, is_active)")
    .eq("id", parsed.data.courseId)
    .eq("status", "published")
    .maybeSingle();
  if (!course) return fail(404, "Course not found.");
  const pricing = primaryPricing(course.course_pricing ?? []);
  if (!pricing || pricing.model !== "one_time" || !pricing.amount_paise) return fail(409, "This course isn't available for online purchase.");

  const { ids } = await getMyCourseIds(supabase, access.userId);
  if (ids.includes(course.id)) return fail(409, "You're already enrolled in this course.");
  if ((course.course_eligibility_rules ?? []).some((r) => r.is_active)) {
    const { data: elig } = await supabase.from("eligibility_requests").select("status").eq("course_id", course.id).eq("student_id", access.userId).maybeSingle();
    if (elig?.status !== "approved") return fail(403, "Eligibility must be approved before payment.");
  }

  // Optional promo code → server-side quote against this exact price.
  let promo: { id: string; code: string; discount: number; final: number } | null = null;
  if (parsed.data.promoCode) {
    const code = normalizePromoCode(parsed.data.promoCode);
    if (!PROMO_CODE_RE.test(code)) return fail(409, promoReasonMessage("not_found"));
    const { data: q, error: qErr } = await supabase.rpc("quote_promo_code", { p_code: code, p_pricing_id: pricing.id });
    if (qErr) return fail(502, promoReasonMessage("error"));
    const quote = parsePromoQuote(q);
    if (!quote.ok) return fail(409, promoReasonMessage(quote.reason, quote.retryAfter));
    if (quote.list_paise !== pricing.amount_paise) return fail(409, "The course price changed. Please refresh and try again.");
    promo = { id: quote.promo_code_id, code: quote.code, discount: quote.discount_paise, final: quote.final_paise };
  }
  const amountPaise = promo ? promo.final : pricing.amount_paise;

  const { data: student } = await supabase.from("students").select("full_name, mobile, email").eq("id", access.userId).maybeSingle();
  // Razorpay Magic Checkout (1-click) when enabled; Standard Checkout otherwise. The checkout mode is part
  // of the idempotency key because a Magic order (with line items) can't be reused for Standard and vice versa.
  const checkout: "magic" | "standard" = flags["payments.magic_checkout"] ? "magic" : "standard";
  const key = orderIdempotencyKey([access.userId, course.id, pricing.id, amountPaise, pricing.currency, checkout, promo?.id ?? "no-promo"]);

  let { data: order } = await admin.from("orders").select("*").eq("idempotency_key", key).maybeSingle();
  if (order?.status === "paid") return fail(409, "This order is already paid.");
  if (!order) {
    const ins = await admin
      .from("orders")
      .insert({
        student_id: access.userId,
        course_id: course.id,
        pricing_id: pricing.id,
        amount_paise: amountPaise,
        list_amount_paise: pricing.amount_paise,
        discount_paise: promo?.discount ?? 0,
        promo_code_id: promo?.id ?? null,
        currency: pricing.currency,
        idempotency_key: key,
        status: "created",
      })
      .select("*")
      .single();
    if (ins.error) {
      // Concurrent request created it first: re-read.
      const again = await admin.from("orders").select("*").eq("idempotency_key", key).maybeSingle();
      if (!again.data) return fail(500, "Couldn't create the order.");
      order = again.data;
    } else order = ins.data;
  }

  if (!order.provider_order_id || order.status === "failed" || order.status === "cancelled") {
    const rz = await razorpay.createOrder({
      amountPaise: order.amount_paise,
      currency: order.currency,
      receipt: order.order_no,
      notes: { mes_order_id: order.id, course: course.slug, ...(promo ? { promo_code: promo.code } : {}) },
      magic:
        checkout === "magic"
          ? buildCourseLineItems({
              slug: course.slug,
              pricingId: pricing.id,
              title: course.title,
              summary: course.summary,
              amountPaise: order.amount_paise,
              // With a promo code, Magic Checkout shows the full price struck through.
              compareAtPaise: Math.max(pricing.compare_at_paise ?? 0, order.list_amount_paise ?? pricing.amount_paise),
              siteUrl: publicEnv.NEXT_PUBLIC_SITE_URL,
            })
          : undefined,
    });
    if (!rz.ok) {
      await admin.from("orders").update({ status: "failed" }).eq("id", order.id);
      return fail(502, "The payment gateway is unavailable. Please try again shortly.");
    }
    const upd = await admin.from("orders").update({ provider_order_id: rz.data.id, status: "created" }).eq("id", order.id).select("*").single();
    if (upd.error || !upd.data) return fail(500, "Couldn't save the order.");
    order = upd.data;
  }

  return NextResponse.json({
    orderId: order.id,
    orderNo: order.order_no,
    razorpayOrderId: order.provider_order_id,
    amount: order.amount_paise,
    currency: order.currency,
    discount: order.discount_paise,
    promoCode: promo?.code ?? null,
    keyId: razorpay.keyId(),
    checkout,
    description: course.title,
    prefill: { name: student?.full_name ?? "", email: student?.email ?? access.email ?? "", contact: student?.mobile ?? "" },
  });
}
