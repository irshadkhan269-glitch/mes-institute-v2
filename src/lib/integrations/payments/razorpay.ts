import "server-only";
import { serverEnv } from "@/lib/env.server";
import { notConfigured, providerError, type AdapterResult } from "../types";
import { verifyPaymentSignature, verifyWebhookSignature } from "./razorpay-signature";
import type { MagicOrderFields } from "./magic-checkout";

const API = "https://api.razorpay.com/v1";

export type RazorpayOrder = { id: string; amount: number; currency: string; receipt: string; status: string };
export type RazorpayPayment = {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method?: string;
};

/** Payments need the gateway keys AND the service-role key (orders are written server-side only). */
export function isConfigured() {
  return Boolean(serverEnv.RAZORPAY_KEY_ID && serverEnv.RAZORPAY_KEY_SECRET && serverEnv.SUPABASE_SERVICE_ROLE_KEY);
}
export function isWebhookConfigured() {
  return Boolean(serverEnv.RAZORPAY_WEBHOOK_SECRET && serverEnv.SUPABASE_SERVICE_ROLE_KEY);
}
export function keyId() {
  return serverEnv.RAZORPAY_KEY_ID ?? null;
}
export function isTestMode() {
  return (serverEnv.RAZORPAY_KEY_ID ?? "").startsWith("rzp_test_");
}

function authHeader() {
  return "Basic " + Buffer.from(`${serverEnv.RAZORPAY_KEY_ID}:${serverEnv.RAZORPAY_KEY_SECRET}`).toString("base64");
}

async function call<T>(path: string, init?: RequestInit): Promise<AdapterResult<T>> {
  if (!isConfigured()) return notConfigured("Razorpay keys are not configured");
  try {
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: { Authorization: authHeader(), "Content-Type": "application/json", ...(init?.headers ?? {}) },
      cache: "no-store",
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (body as { error?: { description?: string } })?.error?.description ?? `HTTP ${res.status}`;
      return providerError(msg);
    }
    return { ok: true, data: body as T };
  } catch (e) {
    return providerError(e instanceof Error ? e.message : "Network error");
  }
}

/**
 * Creates a Razorpay order. Passing `magic` (line_items_total + line_items) makes it a Magic Checkout
 * (1-click) order; without it Razorpay opens Standard Checkout.
 */
export function createOrder(input: {
  amountPaise: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
  magic?: MagicOrderFields;
}) {
  if (input.magic && input.magic.line_items_total !== input.amountPaise) {
    return Promise.resolve(providerError("Magic Checkout line_items_total must equal the order amount"));
  }
  return call<RazorpayOrder>("/orders", {
    method: "POST",
    body: JSON.stringify({
      amount: input.amountPaise,
      currency: input.currency,
      receipt: input.receipt.slice(0, 40),
      notes: input.notes ?? {},
      ...(input.magic ?? {}),
    }),
  });
}

export function fetchPayment(paymentId: string) {
  return call<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}`);
}

export function capturePayment(paymentId: string, amountPaise: number, currency: string) {
  return call<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: "POST",
    body: JSON.stringify({ amount: amountPaise, currency }),
  });
}

export function checkPaymentSignature(orderId: string, paymentId: string, signature: string) {
  if (!serverEnv.RAZORPAY_KEY_SECRET) return false;
  return verifyPaymentSignature(serverEnv.RAZORPAY_KEY_SECRET, orderId, paymentId, signature);
}

export function checkWebhookSignature(rawBody: string, signature: string) {
  if (!serverEnv.RAZORPAY_WEBHOOK_SECRET) return false;
  return verifyWebhookSignature(serverEnv.RAZORPAY_WEBHOOK_SECRET, rawBody, signature);
}
