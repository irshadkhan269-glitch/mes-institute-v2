import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getAccess } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import * as razorpay from "@/lib/integrations/payments/razorpay";
import type { Json } from "@/lib/database.types";

const bodySchema = z.object({
  orderId: z.uuid(),
  razorpay_order_id: z.string().min(6).max(64),
  razorpay_payment_id: z.string().min(6).max(64),
  razorpay_signature: z.string().regex(/^[0-9a-f]{64}$/i),
});
const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/**
 * Verifies a Checkout success callback: signature → ownership → gateway confirms capture and amount →
 * idempotent fulfilment (order paid + course access). Client-side success alone never grants access.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.nextUrl.host) return fail(403, "Forbidden");
  const rl = await rateLimit(`pay-verify:${clientIp(request.headers)}`, 20, 60_000);
  if (!rl.ok) return fail(429, "Too many attempts.");

  const access = await getAccess();
  if (!access?.isStudent) return fail(401, "Please sign in again.");
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(400, "Invalid payment response.");
  const admin = createAdminClient();
  if (!razorpay.isConfigured() || !admin) return fail(503, "Payments are not configured.");

  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
  if (!razorpay.checkPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) return fail(400, "Payment signature could not be verified.");

  const { data: order } = await admin.from("orders").select("id, student_id, course_id, amount_paise, currency, status, provider_order_id, courses(slug)").eq("id", orderId).maybeSingle();
  if (!order || order.student_id !== access.userId || order.provider_order_id !== razorpay_order_id) return fail(404, "Order not found.");
  const slug = (order.courses as { slug: string } | null)?.slug ?? "";
  const redirectTo = `/academy/courses/${slug}?welcome=1`;
  if (order.status === "paid") return NextResponse.json({ ok: true, redirectTo });

  let payment = await razorpay.fetchPayment(razorpay_payment_id);
  if (!payment.ok) return fail(502, "Couldn't confirm the payment with the gateway yet. Access is granted automatically once confirmed.");
  if (payment.data.order_id !== razorpay_order_id) return fail(400, "Payment doesn't match this order.");
  if (payment.data.status === "authorized") {
    payment = await razorpay.capturePayment(razorpay_payment_id, order.amount_paise, order.currency);
    if (!payment.ok) return fail(502, "Payment authorised but not captured yet. Access is granted automatically once captured.");
  }
  if (payment.data.status !== "captured") return fail(402, "The payment hasn't completed.");
  if (payment.data.amount !== order.amount_paise || payment.data.currency !== order.currency) return fail(400, "Payment amount doesn't match the order.");

  const { error } = await admin.rpc("fulfil_order", {
    p_order: order.id,
    p_provider_payment_id: razorpay_payment_id,
    p_amount_paise: payment.data.amount,
    p_method: payment.data.method ?? "",
    p_raw: { id: payment.data.id, status: payment.data.status, method: payment.data.method ?? null, source: "checkout_verify" } as Json,
    p_signature_verified: true,
  });
  if (error) return fail(500, "We couldn't activate your enrolment. Our team has been notified — please contact support with your payment ID.");
  return NextResponse.json({ ok: true, redirectTo });
}
