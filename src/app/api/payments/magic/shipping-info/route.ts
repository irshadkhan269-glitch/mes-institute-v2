import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { digitalShippingResponse } from "@/lib/integrations/payments/magic-checkout";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/**
 * Razorpay Magic Checkout → "Shipping info" API (configured in the Razorpay Dashboard under
 * Magic Checkout → Shipping Setup → Shipping Service type "API").
 *
 * Razorpay requires this endpoint to be public and unauthenticated. It reads nothing from the
 * database and returns only a static answer: every address gets free "Digital access" delivery and
 * no cash-on-delivery, because courses are never shipped.
 */
const addressSchema = z.object({
  id: z.union([z.string().max(64), z.number()]).optional(),
  zipcode: z.string().max(16).optional(),
  state_code: z.string().max(8).optional(),
  country: z.string().max(8).optional(),
});
const bodySchema = z
  .object({ addresses: z.array(addressSchema).max(50).optional() })
  .passthrough();

function respond(addresses: z.infer<typeof addressSchema>[]) {
  return NextResponse.json(digitalShippingResponse(addresses), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const rl = await rateLimit(`magic-ship:${clientIp(request.headers)}`, 120, 60_000);
  if (!rl.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  return respond(parsed.success ? parsed.data.addresses ?? [] : []);
}

// The Razorpay docs show this call as GET with the same fields; accept both.
export async function GET(request: NextRequest) {
  const rl = await rateLimit(`magic-ship:${clientIp(request.headers)}`, 120, 60_000);
  if (!rl.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const zip = request.nextUrl.searchParams.get("zipcode") ?? undefined;
  return respond(zip ? [{ id: "0", zipcode: zip.slice(0, 16), country: "in" }] : []);
}
