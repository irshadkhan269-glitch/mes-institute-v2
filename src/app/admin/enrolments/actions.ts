"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/server";

const statusSchema = z.object({
  id: f.uuid(),
  status: z.enum(["active", "awaiting_payment", "completed", "cancelled", "rejected"]),
});

const LABEL: Record<string, string> = {
  active: "Enrolment confirmed — the student now has course access.",
  awaiting_payment: "Marked as awaiting payment.",
  completed: "Marked as completed.",
  cancelled: "Enrolment cancelled.",
  rejected: "Request rejected.",
};

export async function setEnrolmentStatus(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("enrolments.manage");
  const p = parseForm(statusSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("enrolments").update({ status: p.data.status }).eq("id", p.data.id).select("id");
  if (error) return dbFail(error, "Could not update the enrolment.");
  if (!data?.length) return fail("Your role can't change enrolments (needs academic admin rights).");
  revalidatePath("/admin/enrolments");
  revalidatePath("/admin");
  return ok(LABEL[p.data.status]);
}

const addSchema = z.object({
  email: z.email("must be a valid email").transform((v) => v.trim().toLowerCase()),
  cohort_id: f.uuid(),
  status: z.enum(["requested", "active"]),
});

export async function addEnrolment(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("enrolments.manage");
  const p = parseForm(addSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data: student } = await supabase.from("students").select("id").ilike("email", p.data.email).maybeSingle();
  if (!student) return fail("No student account with that email. The student must create an account first.");
  const { error } = await supabase.from("enrolments").insert({
    student_id: student.id,
    cohort_id: p.data.cohort_id,
    status: p.data.status,
    source: "staff",
    created_by: access.userId,
  });
  if (error) {
    if (error.code === "23505") return fail("This student is already in that batch.");
    return dbFail(error, "Could not add the enrolment.");
  }
  revalidatePath("/admin/enrolments");
  return ok(p.data.status === "active" ? "Student enrolled." : "Seat request recorded.");
}

const reviewSchema = z.object({
  id: f.uuid(),
  decision: z.enum(["approved", "rejected"]),
  review_note: f.optText(1000),
});

export async function reviewEligibility(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("enrolments.manage");
  const p = parseForm(reviewSchema, fd);
  if (!p.data) return fail(p.error);
  if (p.data.decision === "rejected" && !p.data.review_note) return fail("Add a short note explaining why, so the student understands the decision.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("eligibility_requests")
    .update({ status: p.data.decision, review_note: p.data.review_note, reviewed_by: access.userId, reviewed_at: new Date().toISOString() })
    .eq("id", p.data.id)
    .select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to review eligibility.");
  revalidatePath("/admin/enrolments");
  return ok(p.data.decision === "approved" ? "Approved. Access is granted automatically for free/eligibility-priced courses." : "Request rejected.");
}
