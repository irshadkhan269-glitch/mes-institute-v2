import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  hmacSha256Hex,
  orderIdempotencyKey,
  safeEqualHex,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from "../payments/razorpay-signature";

const SECRET = "test_secret_abc123";

describe("razorpay signatures", () => {
  it("computes HMAC-SHA256 hex like Razorpay", () => {
    const expected = createHmac("sha256", SECRET).update("order_123|pay_456").digest("hex");
    expect(hmacSha256Hex(SECRET, "order_123|pay_456")).toBe(expected);
  });

  it("accepts a valid checkout signature", () => {
    const sig = createHmac("sha256", SECRET).update("order_ABC|pay_XYZ").digest("hex");
    expect(verifyPaymentSignature(SECRET, "order_ABC", "pay_XYZ", sig)).toBe(true);
  });

  it("rejects tampered order, payment or signature", () => {
    const sig = createHmac("sha256", SECRET).update("order_ABC|pay_XYZ").digest("hex");
    expect(verifyPaymentSignature(SECRET, "order_ABD", "pay_XYZ", sig)).toBe(false);
    expect(verifyPaymentSignature(SECRET, "order_ABC", "pay_XYY", sig)).toBe(false);
    expect(verifyPaymentSignature("other_secret", "order_ABC", "pay_XYZ", sig)).toBe(false);
    expect(verifyPaymentSignature(SECRET, "order_ABC", "pay_XYZ", sig.replace(/.$/, "0"))).toBe(sig.endsWith("0"));
    expect(verifyPaymentSignature(SECRET, "order_ABC", "pay_XYZ", "")).toBe(false);
    expect(verifyPaymentSignature("", "order_ABC", "pay_XYZ", sig)).toBe(false);
  });

  it("verifies webhook bodies byte-for-byte", () => {
    const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_1" } } } });
    const sig = createHmac("sha256", "whsec").update(body).digest("hex");
    expect(verifyWebhookSignature("whsec", body, sig)).toBe(true);
    expect(verifyWebhookSignature("whsec", body + " ", sig)).toBe(false);
    expect(verifyWebhookSignature("", body, sig)).toBe(false);
  });

  it("safeEqualHex rejects malformed input", () => {
    expect(safeEqualHex("abcd", "abc")).toBe(false);
    expect(safeEqualHex("zz", "zz")).toBe(false);
    expect(safeEqualHex("", "")).toBe(false);
  });

  it("builds stable, distinct idempotency keys", () => {
    const a = orderIdempotencyKey(["s1", "c1", "p1", 49900]);
    expect(a).toBe(orderIdempotencyKey(["s1", "c1", "p1", 49900]));
    expect(a).not.toBe(orderIdempotencyKey(["s1", "c1", "p1", 49901]));
    expect(a.length).toBeGreaterThanOrEqual(16);
    expect(a.length).toBeLessThanOrEqual(200);
  });
});
