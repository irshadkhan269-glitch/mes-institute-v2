"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/server";

const sessionSchema = z.object({
  cohort_id: f.uuid(),
  module_id: f.optUuid(),
  title: f.text(160, 2),
  starts_at: f.istDateTime(),
  duration_minutes: f.int(10, 600),
  join_url: f.https(),
  location: f.optText(200),
  notes: f.optText(2000),
});

function refresh(id?: string) {
  revalidatePath("/admin/live-classes");
  if (id) revalidatePath(`/admin/live-classes/${id}`);
}

export async function createSession(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("live_classes.manage");
  const p = parseForm(sessionSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("cohort_sessions").insert(p.data).select("id").single();
  if (error) return dbFail(error, "Could not schedule the class.");
  refresh();
  redirect(`/admin/live-classes/${data.id}?created=1`);
}

export async function updateSession(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("live_classes.manage");
  const id = z.uuid().safeParse(fd.get("id"));
  if (!id.success) return fail("Invalid session.");
  const p = parseForm(sessionSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("cohort_sessions").update(p.data).eq("id", id.data).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to edit this class.");
  refresh(id.data);
  return ok("Class saved.");
}

export async function deleteSession(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("live_classes.manage");
  const p = parseForm(z.object({ id: f.uuid() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("cohort_sessions").delete().eq("id", p.data.id).select("id");
  if (error) {
    if (error.code === "23503") return fail("Attendance has been recorded for this class, so it can't be deleted.");
    return dbFail(error);
  }
  if (!data?.length) return fail("You don't have permission to delete this class (deleting needs academic admin rights).");
  refresh();
  redirect("/admin/live-classes?deleted=1");
}

const STATUSES = ["present", "late", "absent", "excused"] as const;

export async function saveAttendance(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("live_classes.manage");
  const sessionId = z.uuid().safeParse(fd.get("session_id"));
  if (!sessionId.success) return fail("Invalid session.");
  const rows: { session_id: string; student_id: string; status: (typeof STATUSES)[number]; marked_by: string; marked_at: string }[] = [];
  const now = new Date().toISOString();
  for (const [key, value] of fd.entries()) {
    if (!key.startsWith("status_")) continue;
    const studentId = z.uuid().safeParse(key.slice(7));
    const status = z.enum(STATUSES).safeParse(value);
    if (!studentId.success || !status.success) continue;
    rows.push({ session_id: sessionId.data, student_id: studentId.data, status: status.data, marked_by: access.userId, marked_at: now });
  }
  if (!rows.length) return fail("Mark at least one student.");
  if (rows.length > 1000) return fail("Too many rows.");
  const supabase = await createClient();
  // Only students enrolled in this session's batch can be marked
  const { data: session } = await supabase.from("cohort_sessions").select("cohort_id").eq("id", sessionId.data).maybeSingle();
  if (!session) return fail("Session not found.");
  const { data: members } = await supabase.from("enrolments").select("student_id").eq("cohort_id", session.cohort_id).in("status", ["active", "completed"]);
  const allowed = new Set((members ?? []).map((m) => m.student_id));
  const valid = rows.filter((r) => allowed.has(r.student_id));
  if (!valid.length) return fail("None of the marked students are enrolled in this batch.");
  const { error } = await supabase.from("attendance").upsert(valid, { onConflict: "session_id,student_id" });
  if (error) return dbFail(error, "Could not save attendance.");
  refresh(sessionId.data);
  return ok(`Attendance saved for ${valid.length} ${valid.length === 1 ? "student" : "students"}.`);
}
