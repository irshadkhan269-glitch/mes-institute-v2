"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/server";

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .max(60, "must be at most 60 characters")
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "use lowercase letters, numbers and single hyphens");

const optEnum = <const T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), z.enum(values).optional()).transform((v) => v ?? null);

const optDecimal = (min: number, max: number) =>
  z
    .preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().min(min, `must be ≥ ${min}`).max(max, `must be ≤ ${max}`).optional())
    .transform((v) => (v == null ? null : Math.round(v * 100) / 100));

function refreshCourse(id?: string) {
  revalidatePath("/admin/courses");
  if (id) revalidatePath(`/admin/courses/${id}`);
  revalidatePath("/courses");
  revalidatePath("/", "layout");
}

/* ─── Course ──────────────────────────────────────────────────────────────── */

const createSchema = z.object({ title: f.text(120, 2), slug, summary: f.optText(1000) });

export async function createCourse(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(createSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("courses").insert({ title: p.data.title, slug: p.data.slug, summary: p.data.summary, status: "draft" }).select("id").single();
  if (error) return dbFail(error, "Could not create the course.");
  refreshCourse();
  redirect(`/admin/courses/${data.id}?created=1`);
}

const courseSchema = z.object({
  id: f.uuid(),
  title: f.text(120, 2),
  slug,
  summary: f.optText(1000),
  description: f.optText(5000),
  status: z.enum(["draft", "published", "archived"]),
  sort_order: f.int(0, 10000),
  delivery: optEnum(["live", "recorded", "hybrid"]),
  level: optEnum(["beginner", "intermediate", "advanced", "all_levels"]),
  category: f.optText(60),
  duration_label: f.optText(60),
  access_days: f.optInt(1, 3650),
  eligibility_summary: f.optText(1000),
  certificate_min_progress: f.int(0, 100),
  certificate_requires_assessment: f.bool(),
  challenge_days: f.optInt(1, 90),
  challenge_max_risk_pct: optDecimal(0.1, 10),
  challenge_min_rr: optDecimal(0.5, 10),
  certificate_requires_challenge: f.bool(),
  instructor_name: f.optText(120),
  instructor_bio: f.optText(1000),
  is_flagship: f.bool(),
});

export async function updateCourse(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(courseSchema, fd);
  if (!p.data) return fail(p.error);
  const { id, ...fields } = p.data;
  const supabase = await createClient();
  const { data: current } = await supabase.from("courses").select("published_at").eq("id", id).maybeSingle();
  const { data, error } = await supabase
    .from("courses")
    .update({
      ...fields,
      published_at: fields.status === "published" && !current?.published_at ? new Date().toISOString() : current?.published_at ?? null,
    })
    .eq("id", id)
    .select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to edit this course.");
  refreshCourse(id);
  return ok("Course saved.");
}

export async function deleteCourse(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(z.object({ id: f.uuid() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("courses").delete().eq("id", p.data.id).eq("status", "draft").select("id");
  if (error) {
    if (error.code === "23503") return fail("This course has modules, batches, access grants or orders. Archive it instead.");
    return dbFail(error);
  }
  if (!data?.length) return fail("Only draft courses can be deleted. Archive published courses instead.");
  refreshCourse();
  redirect("/admin/courses?deleted=1");
}

/* ─── Modules ─────────────────────────────────────────────────────────────── */

const moduleSchema = z.object({ course_id: f.uuid(), title: f.text(120, 2), summary: f.optText(1000) });

export async function createModule(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(moduleSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data: last } = await supabase.from("course_modules").select("position").eq("course_id", p.data.course_id).order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("course_modules").insert({ ...p.data, position: (last?.position ?? 0) + 1 });
  if (error) return dbFail(error, "Could not add the module.");
  refreshCourse(p.data.course_id);
  return ok("Module added.");
}

const moduleUpdateSchema = moduleSchema.extend({ id: f.uuid() });

export async function updateModule(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(moduleUpdateSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("course_modules").update({ title: p.data.title, summary: p.data.summary }).eq("id", p.data.id).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("Module not found or not editable.");
  refreshCourse(p.data.course_id);
  return ok("Saved.");
}

export async function deleteModule(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(z.object({ id: f.uuid(), course_id: f.uuid() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("course_modules").delete().eq("id", p.data.id).select("id");
  if (error) {
    if (error.code === "23503") return fail("Move or delete this module's lessons, materials and sessions first.");
    return dbFail(error);
  }
  if (!data?.length) return fail("Module not found or not deletable.");
  refreshCourse(p.data.course_id);
  return ok("Module deleted.");
}

export async function moveModule(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(z.object({ id: f.uuid(), course_id: f.uuid(), dir: z.enum(["up", "down"]) }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { error } = await supabase.rpc("move_module", { p_module_id: p.data.id, p_direction: p.data.dir === "up" ? -1 : 1 });
  if (error) return dbFail(error);
  refreshCourse(p.data.course_id);
  return ok("Reordered.");
}

/* ─── Pricing ─────────────────────────────────────────────────────────────── */

const pricingSchema = z
  .object({
    course_id: f.uuid(),
    model: z.enum(["free", "one_time", "subscription", "eligibility"]),
    label: f.text(80, 1),
    amount_paise: f.optRupees(),
    compare_at_paise: f.optRupees(),
    billing_interval: optEnum(["month", "quarter", "year"]),
    promo_label: f.optText(80),
    valid_from: f.optIstDateTime(),
    valid_until: f.optIstDateTime(),
    is_active: f.bool(),
  })
  .superRefine((v, ctx) => {
    const paid = v.model === "one_time" || v.model === "subscription";
    if (paid && !(v.amount_paise && v.amount_paise > 0)) ctx.addIssue({ code: "custom", path: ["amount_paise"], message: "is required for paid pricing" });
    if (!paid && v.amount_paise) ctx.addIssue({ code: "custom", path: ["amount_paise"], message: "must be empty for free or eligibility-based pricing" });
    if (v.model === "subscription" && !v.billing_interval) ctx.addIssue({ code: "custom", path: ["billing_interval"], message: "is required for subscriptions" });
    if (v.model !== "subscription" && v.billing_interval) ctx.addIssue({ code: "custom", path: ["billing_interval"], message: "only applies to subscriptions" });
    if (v.compare_at_paise != null && (!paid || !v.amount_paise || v.compare_at_paise <= v.amount_paise))
      ctx.addIssue({ code: "custom", path: ["compare_at_paise"], message: "must be higher than the price (paid pricing only)" });
    if (v.valid_from && v.valid_until && new Date(v.valid_until) <= new Date(v.valid_from))
      ctx.addIssue({ code: "custom", path: ["valid_until"], message: "must be after the start" });
  });

export async function createPricing(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(pricingSchema, fd);
  if (!p.data) return fail(p.error);
  const v = p.data;
  const supabase = await createClient();
  const { error } = await supabase.from("course_pricing").insert({
    ...v,
    amount_paise: v.model === "free" || v.model === "eligibility" ? 0 : v.amount_paise,
    currency: "INR",
  });
  if (error) return dbFail(error, "Could not add pricing.");
  refreshCourse(v.course_id);
  return ok("Pricing added.");
}

export async function setPricingActive(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(z.object({ id: f.uuid(), course_id: f.uuid(), active: z.enum(["true", "false"]) }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("course_pricing").update({ is_active: p.data.active === "true" }).eq("id", p.data.id).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("Pricing not found.");
  refreshCourse(p.data.course_id);
  return ok(p.data.active === "true" ? "Activated." : "Deactivated.");
}

export async function deletePricing(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(z.object({ id: f.uuid(), course_id: f.uuid() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("course_pricing").delete().eq("id", p.data.id).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("Pricing not found.");
  refreshCourse(p.data.course_id);
  return ok("Pricing removed. Existing orders keep their recorded amount.");
}

/* ─── Eligibility rules ───────────────────────────────────────────────────── */

const ruleSchema = z.object({
  course_id: f.uuid(),
  rule_type: z.enum(["min_age", "prior_course", "document_verification", "staff_approval", "custom"]),
  description: f.text(500, 4),
  sort_order: f.int(0, 1000),
});

export async function createRule(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(ruleSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { error } = await supabase.from("course_eligibility_rules").insert({ ...p.data, is_active: true });
  if (error) return dbFail(error, "Could not add the rule.");
  refreshCourse(p.data.course_id);
  return ok("Rule added. It is disclosed on the course page before enrolment.");
}

export async function setRuleActive(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(z.object({ id: f.uuid(), course_id: f.uuid(), active: z.enum(["true", "false"]) }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("course_eligibility_rules").update({ is_active: p.data.active === "true" }).eq("id", p.data.id).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("Rule not found.");
  refreshCourse(p.data.course_id);
  return ok("Saved.");
}

export async function deleteRule(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("courses.manage");
  const p = parseForm(z.object({ id: f.uuid(), course_id: f.uuid() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("course_eligibility_rules").delete().eq("id", p.data.id).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("Rule not found.");
  refreshCourse(p.data.course_id);
  return ok("Rule removed.");
}
