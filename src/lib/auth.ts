import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Permission =
  | "overview.view"
  | "students.view"
  | "students.manage"
  | "courses.manage"
  | "lessons.manage"
  | "batches.manage"
  | "live_classes.manage"
  | "assessments.manage"
  | "enrolments.manage"
  | "payments.view"
  | "payments.refund"
  | "promotions.manage"
  | "certificates.manage"
  | "enquiries.view"
  | "enquiries.manage"
  | "staff.manage"
  | "settings.manage"
  | "audit.view"
  | "ipo.manage";

export type Access = {
  userId: string;
  email: string | null;
  /** Email address confirmed (alert emails are only sent to confirmed addresses). */
  emailConfirmed: boolean;
  isStaff: boolean;
  isStudent: boolean;
  role: string | null;
  permissions: Permission[];
};

/**
 * Data Access Layer: the single place that reads the session and the caller's access.
 * `getUser()` revalidates the JWT with Supabase Auth (never trust a cookie alone).
 * Cached per request.
 */
export const getAccess = cache(async (): Promise<Access | null> => {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return null;

  const { data, error } = await supabase.rpc("my_access");
  if (error || !data) {
    return { userId: user.id, email: user.email ?? null, emailConfirmed: Boolean(user.email_confirmed_at), isStaff: false, isStudent: false, role: null, permissions: [] };
  }
  const access = data as { is_staff: boolean; is_student: boolean; role: string | null; permissions: Permission[] };
  return {
    userId: user.id,
    email: user.email ?? null,
    emailConfirmed: Boolean(user.email_confirmed_at),
    isStaff: access.is_staff,
    isStudent: access.is_student,
    role: access.role,
    permissions: access.permissions ?? [],
  };
});

export function can(access: Access | null, permission: Permission) {
  if (!access?.isStaff) return false;
  return access.role === "super_admin" || access.permissions.includes(permission);
}

/** Require any signed-in user; redirects to login otherwise. */
export async function requireUser(next = "/academy") {
  const access = await getAccess();
  if (!access) redirect(`/login?next=${encodeURIComponent(next)}`);
  return access;
}

/** Require a student account (staff are sent to /admin). */
export async function requireStudent(next = "/academy") {
  const access = await requireUser(next);
  if (!access.isStudent) {
    if (access.isStaff) redirect("/admin");
    redirect("/login?error=no_student_profile");
  }
  return access;
}

/** Require active staff, optionally with a permission. Non-staff get a 404-style redirect home. */
export async function requireStaff(permission?: Permission, next = "/admin") {
  const access = await requireUser(next);
  if (!access.isStaff) redirect("/academy");
  if (permission && !can(access, permission)) redirect("/admin?denied=" + encodeURIComponent(permission));
  return access;
}
