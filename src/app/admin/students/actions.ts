"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/server";

const profileSchema = z.object({
  student_id: f.uuid(),
  full_name: f.text(120, 2),
  mobile: z
    .preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().regex(/^\+?[0-9 ]{10,18}$/, "must be a valid mobile number").optional())
    .transform((v) => (v ? v.replace(/\s/g, "") : null)),
});

export async function updateStudentProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("students.manage");
  const p = parseForm(profileSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("students")
    .update({ full_name: p.data.full_name, mobile: p.data.mobile })
    .eq("id", p.data.student_id)
    .select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to edit this student.");
  revalidatePath(`/admin/students/${p.data.student_id}`);
  return ok("Profile saved.");
}

const grantSchema = z.object({
  student_id: f.uuid(),
  course_id: f.uuid(),
  ends_on: f.optDate(),
  note: f.optText(300),
});

export async function grantCourseAccess(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("students.manage");
  const p = parseForm(grantSchema, fd);
  if (!p.data) return fail(p.error);
  const endsAt = p.data.ends_on ? new Date(`${p.data.ends_on}T23:59:59+05:30`).toISOString() : null;
  if (endsAt && new Date(endsAt) <= new Date()) return fail("End date must be in the future.");
  const supabase = await createClient();
  const { error } = await supabase.from("course_access").insert({
    student_id: p.data.student_id,
    course_id: p.data.course_id,
    source: "staff",
    note: p.data.note,
    ends_at: endsAt,
    granted_by: access.userId,
  });
  if (error) return dbFail(error, "Could not grant access.");
  revalidatePath(`/admin/students/${p.data.student_id}`);
  return ok("Access granted.");
}

const accessIdSchema = z.object({ access_id: f.uuid(), student_id: f.uuid(), mode: z.enum(["revoke", "restore"]) });

export async function setCourseAccessState(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("students.manage");
  const p = parseForm(accessIdSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_access")
    .update({ revoked_at: p.data.mode === "revoke" ? new Date().toISOString() : null })
    .eq("id", p.data.access_id)
    .eq("student_id", p.data.student_id)
    .select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to change this access.");
  revalidatePath(`/admin/students/${p.data.student_id}`);
  return ok(p.data.mode === "revoke" ? "Access revoked." : "Access restored.");
}
