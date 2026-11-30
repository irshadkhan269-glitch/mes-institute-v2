"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const NO_KEYS = "Refund records need the server key (SUPABASE_SERVICE_ROLE_KEY). Add it to the environment and redeploy.";

const refundSchema = z.object({
  payment_id: f.uuid(),
  amount: z.coerce.number().positive("must be more than 0").max(10_000_000),
  reason: f.text(500, 4),
});

/**
 * Records a refund REQUEST. The Razorpay adapter in this release does not issue refunds, so finance
 * must process it in the Razorpay dashboard and then mark it processed here. Nothing is simulated.
 */
export async function requestRefund(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("payments.refund");
  const p = parseForm(refundSchema, fd);
  if (!p.data) return fail(p.error);
  const admin = createAdminClient();
  if (!admin) return fail(NO_KEYS);
  // Read the payment as the staff user first (RLS: payments.view) so we never act on unseen rows
  const supabase = await createClient();
  const { data: payment } = await supabase.from("payments").select("id, amount_paise, status").eq("id", p.data.payment_id).maybeSingle();
  if (!payment) return fail("Payment not found.");
  if (payment.status !== "captured") return fail("Only captured payments can be refunded.");
  const { data: existing } = await supabase.from("refunds").select("amount_paise, status").eq("payment_id", payment.id);
  const already = (existing ?? []).filter((r) => r.status !== "failed").reduce((s, r) => s + r.amount_paise, 0);
  const amountPaise = Math.round(p.data.amount * 100);
  if (amountPaise + already > payment.amount_paise) return fail("Refund would exceed the amount paid (including earlier refunds).");
  const { error } = await admin.from("refunds").insert({
    payment_id: payment.id,
    amount_paise: amountPaise,
    reason: p.data.reason,
    requested_by: access.userId,
    status: "requested",
  });
  if (error) return dbFail(error, "Could not record the refund request.");
  revalidatePath("/admin/payments");
  return ok("Refund request recorded. Process it in the Razorpay dashboard, then mark it processed here.");
}

const resolveSchema = z.object({
  id: f.uuid(),
  outcome: z.enum(["processed", "failed"]),
  provider_refund_id: z
    .preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().regex(/^rfnd_[A-Za-z0-9]{6,40}$/, "should look like rfnd_…").optional())
    .transform((v) => v ?? null),
});

export async function resolveRefund(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("payments.refund");
  const p = parseForm(resolveSchema, fd);
  if (!p.data) return fail(p.error);
  if (p.data.outcome === "processed" && !p.data.provider_refund_id) return fail("Enter the Razorpay refund ID (rfnd_…) to mark it processed.");
  const admin = createAdminClient();
  if (!admin) return fail(NO_KEYS);
  const { data, error } = await admin
    .from("refunds")
    .update({ status: p.data.outcome, provider_refund_id: p.data.provider_refund_id, processed_at: new Date().toISOString() })
    .eq("id", p.data.id)
    .eq("status", "requested")
    .select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("Refund not found or already resolved.");
  revalidatePath("/admin/payments");
  return ok(p.data.outcome === "processed" ? "Refund marked processed." : "Refund marked failed.");
}
