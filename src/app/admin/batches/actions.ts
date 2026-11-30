"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/server";

const cohortSchema = z
  .object({
    course_id: f.uuid(),
    name: f.text(120, 2),
    starts_on: f.optDate(),
    ends_on: f.optDate(),
    delivery_mode: z.enum(["online", "in_person", "hybrid"]),
    location: f.optText(200),
    schedule_note: f.optText(200),
    capacity: f.optInt(1, 1000),
    status: z.enum(["planned", "open", "in_progress", "completed", "cancelled"]),
    accepting_requests: f.bool(),
  })
  .superRefine((v, ctx) => {
    if (v.starts_on && v.ends_on && v.ends_on < v.starts_on) ctx.addIssue({ code: "custom", path: ["ends_on"], message: "must be on or after the start date" });
    if (v.accepting_requests && !["planned", "open"].includes(v.status))
      ctx.addIssue({ code: "custom", path: ["accepting_requests"], message: "only planned or open batches can take seat requests" });
  });

function refresh(id?: string) {
  revalidatePath("/admin/batches");
  if (id) revalidatePath(`/admin/batches/${id}`);
  revalidatePath("/live-classes");
}

export async function createCohort(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("batches.manage");
  const p = parseForm(cohortSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("cohorts").insert(p.data).select("id").single();
  if (error) return dbFail(error, "Could not create the batch.");
  refresh();
  redirect(`/admin/batches/${data.id}?created=1`);
}

export async function updateCohort(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("batches.manage");
  const id = z.uuid().safeParse(fd.get("id"));
  if (!id.success) return fail("Invalid batch.");
  const p = parseForm(cohortSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("cohorts").update(p.data).eq("id", id.data).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to edit this batch.");
  refresh(id.data);
  return ok("Batch saved.");
}

export async function deleteCohort(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("batches.manage");
  const p = parseForm(z.object({ id: f.uuid() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("cohorts").delete().eq("id", p.data.id).select("id");
  if (error) {
    if (error.code === "23503") return fail("This batch has enrolments, sessions or materials. Mark it cancelled or completed instead.");
    return dbFail(error);
  }
  if (!data?.length) return fail("You don't have permission to delete this batch.");
  refresh();
  redirect("/admin/batches?deleted=1");
}
