"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { rpcErrorMessage } from "@/lib/utils";
import type { Json } from "@/lib/database.types";
import { PROMO_CODE_RE, normalizePromoCode, parsePromoQuote, promoReasonMessage, type PromoQuoteOk } from "@/lib/promo";

export type AcademyResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

const uuid = z.uuid();
const pathSchema = z.string().startsWith("/academy").max(300);

async function studentClient() {
  const access = await getAccess();
  if (!access || !access.isStudent) return null;
  return { access, supabase: await createClient() };
}

function revalidate(path?: string) {
  if (path && pathSchema.safeParse(path).success) revalidatePath(path);
  revalidatePath("/academy");
}

export async function setLessonCompleteAction(lessonId: string, complete: boolean, path: string): Promise<AcademyResult> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(lessonId).success) return { ok: false, error: "Invalid lesson." };
  const { error } = await ctx.supabase.rpc("set_lesson_complete", { p_lesson_id: lessonId, p_complete: Boolean(complete) });
  if (error) return { ok: false, error: rpcErrorMessage(error) };
  revalidate(path);
  return { ok: true };
}

export async function markNotificationReadAction(id: string): Promise<AcademyResult> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid notification." };
  const { error } = await ctx.supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).eq("user_id", ctx.access.userId);
  if (error) return { ok: false, error: "Couldn't update the notification." };
  revalidate();
  return { ok: true };
}

export async function claimCertificateAction(courseId: string, path: string): Promise<AcademyResult<{ certificate_no: string | null }>> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(courseId).success) return { ok: false, error: "Invalid course." };
  const { data, error } = await ctx.supabase.rpc("claim_certificate", { p_course: courseId });
  if (error) return { ok: false, error: rpcErrorMessage(error) };
  revalidate(path);
  revalidatePath("/academy/certificates");
  return { ok: true, data: { certificate_no: (data as { certificate_no?: string | null })?.certificate_no ?? null } };
}

export type SubmitResult = {
  score: number;
  max_score: number;
  percent: number;
  passed: boolean;
  pass_percent: number;
  attempt_no: number;
  attempts_left: number;
  review: { question_id: string; correct: boolean; correct_index: number; explanation: string | null }[] | null;
};

const answersSchema = z.record(z.uuid(), z.number().int().min(0).max(7));

export async function submitAssessmentAction(assessmentId: string, answers: Record<string, number>): Promise<AcademyResult<SubmitResult>> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(assessmentId).success) return { ok: false, error: "Invalid assessment." };
  const parsed = answersSchema.safeParse(answers ?? {});
  if (!parsed.success) return { ok: false, error: "Some answers were invalid. Please try again." };
  const payload: Json = Object.fromEntries(Object.entries(parsed.data).map(([k, v]) => [k, String(v)]));
  const { data, error } = await ctx.supabase.rpc("submit_assessment", { p_assessment: assessmentId, p_answers: payload });
  if (error) return { ok: false, error: rpcErrorMessage(error) };
  revalidatePath("/academy/assessments");
  revalidate();
  return { ok: true, data: data as unknown as SubmitResult };
}

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  mobile: z
    .string()
    .trim()
    .max(20)
    .refine((v) => !v || /^(\+?91)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, "")), "Enter a valid 10-digit Indian mobile number"),
});

export async function updateProfileAction(input: unknown): Promise<AcademyResult> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your details." };
  const mobile = parsed.data.mobile ? "+91" + parsed.data.mobile.replace(/[\s-]/g, "").slice(-10) : null;
  const { error } = await ctx.supabase.from("students").update({ full_name: parsed.data.fullName, mobile }).eq("id", ctx.access.userId);
  if (error) return { ok: false, error: "We couldn't save your profile. Please try again." };
  revalidatePath("/academy", "layout");
  return { ok: true, message: "Profile saved." };
}

const passwordSchema = z
  .object({ password: z.string().min(8, "Use at least 8 characters").max(72), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Passwords don't match", path: ["confirm"] });

export async function changePasswordAction(input: unknown): Promise<AcademyResult> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the password." };
  const { error } = await ctx.supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const msg = (error.code ?? "").includes("reauthentication")
      ? "For security, please sign out and use 'Forgot password' to set a new one."
      : error.code === "same_password"
        ? "Choose a password different from your current one."
        : error.code === "weak_password"
          ? error.message
          : "We couldn't update your password. Please try again.";
    return { ok: false, error: msg };
  }
  return { ok: true, message: "Password updated." };
}

// ─── Enrolment ───────────────────────────────────────────────────────────────

export async function enrolFreeAction(courseId: string, slug: string): Promise<AcademyResult<{ redirectTo: string }>> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(courseId).success) return { ok: false, error: "Invalid course." };
  const { error } = await ctx.supabase.rpc("enrol_free_course", { p_course: courseId });
  if (error) return { ok: false, error: rpcErrorMessage(error) };
  revalidate(`/academy/enrol/${slug}`);
  return { ok: true, data: { redirectTo: `/academy/courses/${encodeURIComponent(slug)}?welcome=1` } };
}

export async function requestEligibilityAction(courseId: string, note: string, slug: string): Promise<AcademyResult> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(courseId).success) return { ok: false, error: "Invalid course." };
  const clean = z.string().max(1000).safeParse(note ?? "");
  if (!clean.success) return { ok: false, error: "Please keep your note under 1,000 characters." };
  const { error } = await ctx.supabase.rpc("request_eligibility", { p_course: courseId, p_note: clean.data });
  if (error) return { ok: false, error: rpcErrorMessage(error) };
  revalidate(`/academy/enrol/${slug}`);
  return { ok: true, message: "Application received. Our team will review it and update you here." };
}

export async function requestSeatAction(cohortId: string, slug: string): Promise<AcademyResult> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(cohortId).success) return { ok: false, error: "Invalid batch." };
  const { error } = await ctx.supabase.rpc("request_enrolment", { p_cohort_id: cohortId });
  if (error) return { ok: false, error: rpcErrorMessage(error) };
  revalidate(`/academy/enrol/${slug}`);
  return { ok: true, message: "Seat requested. Our admissions team will confirm your seat and next steps." };
}

export async function cancelSeatAction(enrolmentId: string, slug: string): Promise<AcademyResult> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(enrolmentId).success) return { ok: false, error: "Invalid request." };
  const { error } = await ctx.supabase.rpc("cancel_enrolment_request", { p_enrolment_id: enrolmentId });
  if (error) return { ok: false, error: rpcErrorMessage(error) };
  revalidate(`/academy/enrol/${slug}`);
  return { ok: true, message: "Seat request cancelled." };
}

/** Preview a promo code for a course price. The database computes the discount and throttles attempts. */
export async function quotePromoAction(code: string, pricingId: string): Promise<AcademyResult<PromoQuoteOk>> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in as a student to use a promo code." };
  const normalized = normalizePromoCode(String(code ?? ""));
  if (!PROMO_CODE_RE.test(normalized)) return { ok: false, error: promoReasonMessage("not_found") };
  if (!uuid.safeParse(pricingId).success) return { ok: false, error: "Invalid course price." };
  const { data, error } = await ctx.supabase.rpc("quote_promo_code", { p_code: normalized, p_pricing_id: pricingId });
  if (error) return { ok: false, error: promoReasonMessage("error") };
  const quote = parsePromoQuote(data);
  if (!quote.ok) return { ok: false, error: promoReasonMessage(quote.reason, quote.retryAfter) };
  return { ok: true, data: quote };
}
