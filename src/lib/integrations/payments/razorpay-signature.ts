import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** Pure crypto helpers for Razorpay (no env access → unit-testable). */
export function hmacSha256Hex(secret: string, payload: string) {
  return createHmac("sha256", secret).update(payload, "utf8").digest("hex");
}

export function safeEqualHex(a: string, b: string) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length || a.length === 0) return false;
  if (a.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(a) || !/^[0-9a-f]+$/i.test(b)) return false;
  try {
    return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

/** Checkout success signature: HMAC_SHA256(key_secret, `${order_id}|${payment_id}`). */
export function verifyPaymentSignature(secret: string, orderId: string, paymentId: string, signature: string) {
  if (!secret || !orderId || !paymentId || !signature) return false;
  return safeEqualHex(hmacSha256Hex(secret, `${orderId}|${paymentId}`), signature);
}

/** Webhook signature: HMAC_SHA256(webhook_secret, raw request body). */
export function verifyWebhookSignature(secret: string, rawBody: string, signature: string) {
  if (!secret || !signature) return false;
  return safeEqualHex(hmacSha256Hex(secret, rawBody), signature);
}

/** Deterministic idempotency key for an order: one open order per student/course/price/amount. */
export function orderIdempotencyKey(parts: (string | number)[]) {
  return "ord_" + createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 48);
}
