"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { publicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const STAFF_ROLES = ["super_admin", "admin", "instructor", "support", "office_manager", "senior_manager", "manager", "team_lead", "member"] as const;
const ADMIN_ROLES = new Set(["super_admin", "admin"]);

export async function setStaffRole(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("staff.manage");
  const p = parseForm(z.object({ id: f.uuid(), role: z.enum(STAFF_ROLES) }), fd);
  if (!p.data) return fail(p.error);
  if (p.data.id === access.userId) return fail("You can't change your own role.");
  if (ADMIN_ROLES.has(p.data.role) && access.role !== "super_admin") return fail("Only a Super Admin can grant admin roles.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").update({ role: p.data.role }).eq("id", p.data.id).select("role");
  if (error) return dbFail(error, "Could not change the role.");
  if (!data?.length) return fail("You can't edit this staff member.");
  // The database guard silently keeps the old role for non-admins — report that honestly.
  if (data[0].role !== p.data.role) return fail("Role unchanged: only Admins can change roles, and only a Super Admin can change admin roles.");
  revalidatePath("/admin/staff");
  return ok("Role updated.");
}

export async function setStaffActive(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("staff.manage");
  const p = parseForm(z.object({ id: f.uuid(), active: z.enum(["true", "false"]) }), fd);
  if (!p.data) return fail(p.error);
  if (p.data.id === access.userId) return fail("You can't deactivate your own account.");
  const active = p.data.active === "true";
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").update({ is_active: active }).eq("id", p.data.id).select("is_active");
  if (error) return dbFail(error);
  if (!data?.length || data[0].is_active !== active) return fail("Unchanged: only Admins can activate or deactivate staff.");
  revalidatePath("/admin/staff");
  return ok(active ? "Staff member reactivated." : "Staff member deactivated — they lose admin access immediately.");
}

export async function grantExtraRole(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("staff.manage");
  const p = parseForm(z.object({ user_id: f.uuid(), role_key: z.enum(STAFF_ROLES) }), fd);
  if (!p.data) return fail(p.error);
  if (ADMIN_ROLES.has(p.data.role_key) && access.role !== "super_admin") return fail("Only a Super Admin can grant admin roles.");
  const supabase = await createClient();
  const { error } = await supabase.from("user_roles").insert({ ...p.data, granted_by: access.userId });
  if (error) {
    if (error.code === "23505") return fail("They already have that role.");
    return dbFail(error, "Could not add the role.");
  }
  revalidatePath("/admin/staff");
  return ok("Additional role granted.");
}

export async function revokeExtraRole(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("staff.manage");
  const p = parseForm(z.object({ user_id: f.uuid(), role_key: z.string().regex(/^[a-z_]{2,40}$/) }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("user_roles").delete().eq("user_id", p.data.user_id).eq("role_key", p.data.role_key).select("role_key");
  if (error) return dbFail(error);
  if (!data?.length) return fail("Not removed — only a Super Admin can remove admin roles.");
  revalidatePath("/admin/staff");
  return ok("Role removed.");
}

const inviteSchema = z.object({
  email: z.email("must be a valid email").transform((v) => v.trim().toLowerCase()),
  full_name: f.text(120, 2),
  role: z.enum(STAFF_ROLES),
});

/** Invites a staff member by email (service role). The DB trigger creates their staff profile. */
export async function inviteStaff(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("staff.manage");
  const p = parseForm(inviteSchema, fd);
  if (!p.data) return fail(p.error);
  if (ADMIN_ROLES.has(p.data.role) && access.role !== "super_admin") return fail("Only a Super Admin can invite admins.");
  const admin = createAdminClient();
  if (!admin) return fail("Inviting staff needs SUPABASE_SERVICE_ROLE_KEY on the server.");
  const { data, error } = await admin.auth.admin.inviteUserByEmail(p.data.email, {
    data: { full_name: p.data.full_name },
    redirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/reset-password`,
  });
  if (error || !data.user) {
    if (error?.message?.toLowerCase().includes("already")) return fail("That email already has an account. Convert existing accounts to staff in Supabase Auth (app_metadata.account_type = staff).");
    return fail(error?.message ? `Invite failed: ${error.message}` : "Invite failed.");
  }
  // app_metadata can only be set by the server; the on_auth_user_app_metadata_changed trigger
  // creates the staff profile with this role.
  const { error: metaError } = await admin.auth.admin.updateUserById(data.user.id, {
    app_metadata: { account_type: "staff", staff_role: p.data.role },
  });
  if (metaError) return fail(`Invited, but the staff role could not be set: ${metaError.message}`);
  revalidatePath("/admin/staff");
  return ok(`Invitation sent to ${p.data.email}.`);
}
