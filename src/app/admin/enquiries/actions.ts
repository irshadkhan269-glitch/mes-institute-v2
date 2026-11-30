"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/server";

const updateSchema = z.object({
  id: f.uuid(),
  status: z.enum(["new", "contacted", "follow_up", "qualified", "enrolled", "not_interested", "invalid"]),
  assigned_to: f.optUuid(),
  next_follow_up_at: f.optIstDateTime(),
});

export async function updateLead(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("enquiries.manage");
  const p = parseForm(updateSchema, fd);
  if (!p.data) return fail(p.error);
  const { id, ...fields } = p.data;
  const supabase = await createClient();
  const { data, error } = await supabase.from("leads").update(fields).eq("id", id).select("id");
  if (error) return dbFail(error, "Could not update the enquiry.");
  if (!data?.length) return fail("This enquiry is outside your team's scope.");
  revalidatePath(`/admin/enquiries/${id}`);
  revalidatePath("/admin/enquiries");
  return ok("Enquiry updated.");
}

const activitySchema = z.object({
  lead_id: f.uuid(),
  type: z.enum(["note", "call", "email", "meeting"]),
  body: f.text(4000, 2),
});

export async function addLeadActivity(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("enquiries.manage");
  const p = parseForm(activitySchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { error } = await supabase.from("lead_activities").insert({ ...p.data, actor_id: access.userId });
  if (error) return dbFail(error, "Could not log the activity.");
  revalidatePath(`/admin/enquiries/${p.data.lead_id}`);
  return ok("Logged.");
}
