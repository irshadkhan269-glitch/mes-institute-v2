import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import * as razorpay from "@/lib/integrations/payments/razorpay";
import type { Json } from "@/lib/database.types";

export const runtime = "nodejs";

type RzEvent = {
  event: string;
  payload?: {
    payment?: { entity?: { id: string; order_id: string | null; amount: number; currency: string; status: string; method?: string } };
    order?: { entity?: { id: string; amount_paid?: number } };
  };
};

/**
 * Razorpay webhook: the source of truth when the browser never returns from Checkout.
 * Signature-verified, idempotent per event id, and fulfils through the same RPC as /verify.
 */
export async function POST(request: NextRequest) {
  const admin = createAdminClient();
  if (!razorpay.isWebhookConfigured() || !admin) return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!razorpay.checkWebhookSignature(raw, signature)) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });

  let evt: RzEvent;
  try {
    evt = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad payload" }, { status: 400 });
  }
  const eventId = request.headers.get("x-razorpay-event-id") ?? `${evt.event}:${evt.payload?.payment?.entity?.id ?? evt.payload?.order?.entity?.id ?? "unknown"}`;

  const ins = await admin
    .from("payment_events")
    .upsert({ provider: "razorpay", event_id: eventId, event_type: evt.event, payload: evt as unknown as Json }, { onConflict: "provider,event_id", ignoreDuplicates: true })
    .select("id");
  if (ins.error) return NextResponse.json({ error: "Storage error" }, { status: 500 });
  if (!ins.data || ins.data.length === 0) return NextResponse.json({ ok: true, duplicate: true });
  const eventRowId = ins.data[0].id;

  const pay = evt.payload?.payment?.entity;
  if ((evt.event === "payment.captured" || evt.event === "order.paid") && pay?.order_id && pay.status === "captured") {
    const { data: order } = await admin.from("orders").select("id, amount_paise, currency").eq("provider_order_id", pay.order_id).maybeSingle();
    if (order) {
      if (pay.amount !== order.amount_paise || pay.currency !== order.currency) {
        return NextResponse.json({ ok: false, error: "Amount mismatch" }, { status: 200 });
      }
      const { error } = await admin.rpc("fulfil_order", {
        p_order: order.id,
        p_provider_payment_id: pay.id,
        p_amount_paise: pay.amount,
        p_method: pay.method ?? "",
        p_raw: { id: pay.id, status: pay.status, method: pay.method ?? null, source: "webhook", event: evt.event } as Json,
        p_signature_verified: true,
      });
      if (error) return NextResponse.json({ error: "Fulfilment failed" }, { status: 500 }); // Razorpay retries
    }
  } else if (evt.event === "payment.failed" && pay?.order_id) {
    await admin.from("orders").update({ status: "failed" }).eq("provider_order_id", pay.order_id).neq("status", "paid");
  }

  await admin.from("payment_events").update({ processed_at: new Date().toISOString() }).eq("id", eventRowId);
  return NextResponse.json({ ok: true });
}
