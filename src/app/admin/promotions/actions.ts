"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { PROMO_CODE_RE, normalizePromoCode } from "@/lib/promo";
import { createClient } from "@/lib/supabase/server";

const promoSchema = z
  .object({
    code: z
      .string()
      .transform(normalizePromoCode)
      .pipe(z.string().regex(PROMO_CODE_RE, "must be 3–32 letters, numbers, - or _ (starting with a letter or number)")),
    description: f.optText(200),
    discount_type: z.enum(["percent", "amount"]),
    percent_off: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().gt(0, "must be more than 0").lt(100, "must be less than 100").optional()),
    amount_off: f.optRupees(),
    course_id: f.optUuid(),
    valid_from: f.optIstDateTime(),
    valid_until: f.optIstDateTime(),
    max_redemptions: f.optInt(1, 100000),
    per_student_limit: f.int(1, 100),
    min_amount: f.optRupees(),
    is_active: f.bool(),
  })
  .superRefine((v, ctx) => {
    if (v.discount_type === "percent" && v.percent_off == null) ctx.addIssue({ code: "custom", path: ["percent_off"], message: "is required for a percentage discount" });
    if (v.discount_type === "amount" && (v.amount_off == null || v.amount_off <= 0)) ctx.addIssue({ code: "custom", path: ["amount_off"], message: "is required for a fixed discount" });
    if (v.valid_from && v.valid_until && v.valid_until <= v.valid_from) ctx.addIssue({ code: "custom", path: ["valid_until"], message: "must be after the start" });
  });

function refresh() {
  revalidatePath("/admin/promotions");
}

export async function createPromo(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("promotions.manage");
  const p = parseForm(promoSchema, fd);
  if (!p.data) return fail(p.error);
  const v = p.data;
  const supabase = await createClient();
  const { error } = await supabase.from("promo_codes").insert({
    code: v.code,
    description: v.description,
    discount_type: v.discount_type,
    percent_off: v.discount_type === "percent" ? v.percent_off : null,
    amount_off_paise: v.discount_type === "amount" ? v.amount_off : null,
    course_id: v.course_id,
    valid_from: v.valid_from,
    valid_until: v.valid_until,
    max_redemptions: v.max_redemptions,
    per_student_limit: v.per_student_limit,
    min_amount_paise: v.min_amount,
    is_active: v.is_active,
  });
  if (error) {
    if (error.code === "23505") return fail(`The code ${v.code} already exists.`);
    return dbFail(error, "Could not create the promo code.");
  }
  refresh();
  return ok(`Promo code ${v.code} created.`);
}

export async function setPromoActive(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("promotions.manage");
  const p = parseForm(z.object({ id: f.uuid(), active: f.bool() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("promo_codes").update({ is_active: p.data.active }).eq("id", p.data.id).select("code");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to change this code.");
  refresh();
  return ok(`${data[0].code} ${p.data.active ? "activated" : "deactivated"}.`);
}

export async function deletePromo(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("promotions.manage");
  const p = parseForm(z.object({ id: f.uuid() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("promo_codes").delete().eq("id", p.data.id).select("code");
  if (error) {
    if (error.code === "23503") return fail("This code has been used in paid orders, so it's kept for the record. Deactivate it instead.");
    return dbFail(error);
  }
  if (!data?.length) return fail("You don't have permission to delete this code.");
  refresh();
  return ok(`${data[0].code} deleted.`);
}
