"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/server";

const assessmentSchema = z.object({
  course_id: f.uuid(),
  module_id: f.optUuid(),
  title: f.text(160, 2),
  description: f.optText(2000),
  pass_percent: f.int(1, 100),
  max_attempts: f.int(1, 20),
  time_limit_minutes: f.optInt(1, 300),
  is_final: f.bool(),
  status: z.enum(["draft", "published"]),
});

function refresh(id?: string) {
  revalidatePath("/admin/assessments");
  if (id) revalidatePath(`/admin/assessments/${id}`);
}

export async function createAssessment(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("assessments.manage");
  const p = parseForm(assessmentSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assessments")
    .insert({ ...p.data, status: "draft", created_by: access.userId })
    .select("id")
    .single();
  if (error) return dbFail(error, "Could not create the assessment.");
  refresh();
  redirect(`/admin/assessments/${data.id}?created=1`);
}

export async function updateAssessment(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("assessments.manage");
  const id = z.uuid().safeParse(fd.get("id"));
  if (!id.success) return fail("Invalid assessment.");
  const p = parseForm(assessmentSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  if (p.data.status === "published") {
    const { count } = await supabase.from("questions").select("id", { count: "exact", head: true }).eq("assessment_id", id.data);
    if (!count) return fail("Add at least one question before publishing.");
  }
  const { data, error } = await supabase.from("assessments").update(p.data).eq("id", id.data).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to edit this assessment.");
  refresh(id.data);
  return ok("Assessment saved.");
}

export async function deleteAssessment(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("assessments.manage");
  const p = parseForm(z.object({ id: f.uuid() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { count } = await supabase.from("assessment_attempts").select("id", { count: "exact", head: true }).eq("assessment_id", p.data.id);
  if (count) return fail("Students have attempted this assessment. Set it to draft instead of deleting, so their results are kept.");
  const { data, error } = await supabase.from("assessments").delete().eq("id", p.data.id).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to delete this assessment.");
  refresh();
  redirect("/admin/assessments?deleted=1");
}

const questionSchema = z
  .object({
    assessment_id: f.uuid(),
    prompt: f.text(2000, 2),
    options: z
      .string()
      .transform((v) =>
        v
          .split(/\r?\n/)
          .map((o) => o.trim())
          .filter(Boolean),
      )
      .pipe(z.array(z.string().max(500, "each option must be at most 500 characters")).min(2, "need at least 2 options").max(8, "allow at most 8 options")),
    correct: f.int(1, 8),
    explanation: f.optText(2000),
    points: f.int(1, 100),
  })
  .superRefine((v, ctx) => {
    if (v.correct > v.options.length) ctx.addIssue({ code: "custom", path: ["correct"], message: `must be between 1 and ${v.options.length}` });
  });

export async function addQuestion(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("assessments.manage");
  const p = parseForm(questionSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data: last } = await supabase.from("questions").select("position").eq("assessment_id", p.data.assessment_id).order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("questions").insert({
    assessment_id: p.data.assessment_id,
    position: (last?.position ?? 0) + 1,
    prompt: p.data.prompt,
    options: p.data.options,
    correct_index: p.data.correct - 1,
    explanation: p.data.explanation,
    points: p.data.points,
  });
  if (error) return dbFail(error, "Could not add the question.");
  refresh(p.data.assessment_id);
  return ok("Question added.");
}

export async function updateQuestion(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("assessments.manage");
  const id = z.uuid().safeParse(fd.get("id"));
  if (!id.success) return fail("Invalid question.");
  const p = parseForm(questionSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("questions")
    .update({ prompt: p.data.prompt, options: p.data.options, correct_index: p.data.correct - 1, explanation: p.data.explanation, points: p.data.points })
    .eq("id", id.data)
    .select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to edit this question.");
  refresh(p.data.assessment_id);
  return ok("Question saved.");
}

export async function deleteQuestion(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("assessments.manage");
  const p = parseForm(z.object({ id: f.uuid(), assessment_id: f.uuid() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("questions").delete().eq("id", p.data.id).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to delete this question.");
  refresh(p.data.assessment_id);
  return ok("Question removed.");
}
