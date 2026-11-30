"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/server";

const toggleSchema = z.object({
  role_key: z.string().regex(/^[a-z_]{2,40}$/),
  permission_key: z.string().regex(/^[a-z_]+\.[a-z_]+$/),
  grant: z.enum(["true", "false"]),
});

export async function togglePermission(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("settings.manage");
  const p = parseForm(toggleSchema, fd);
  if (!p.data) return fail(p.error);
  if (p.data.role_key === "super_admin") return fail("Super Admin always has every permission.");
  if (p.data.role_key === "student") return fail("Students can't hold staff permissions.");
  const supabase = await createClient();
  if (p.data.grant === "true") {
    const { error } = await supabase.from("role_permissions").insert({ role_key: p.data.role_key, permission_key: p.data.permission_key, granted_by: access.userId });
    if (error && error.code !== "23505") return dbFail(error, "Could not grant the permission.");
  } else {
    const { error } = await supabase.from("role_permissions").delete().eq("role_key", p.data.role_key).eq("permission_key", p.data.permission_key);
    if (error) return dbFail(error, "Could not revoke the permission.");
  }
  revalidatePath("/admin", "layout");
  return ok(p.data.grant === "true" ? `Granted ${p.data.permission_key} to ${p.data.role_key}.` : `Revoked ${p.data.permission_key} from ${p.data.role_key}.`);
}

const flagSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_.]{1,60}$/),
  enabled: z.enum(["true", "false"]),
  audience: z.enum(["all", "staff", "students"]),
});

export async function updateFlag(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("settings.manage");
  const p = parseForm(flagSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("feature_flags")
    .update({ enabled: p.data.enabled === "true", audience: p.data.audience, updated_by: access.userId })
    .eq("key", p.data.key)
    .select("key");
  if (error) return dbFail(error);
  if (!data?.length) return fail("Flag not found or not editable.");
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  return ok(`${p.data.key} ${p.data.enabled === "true" ? "enabled" : "disabled"}.`);
}
