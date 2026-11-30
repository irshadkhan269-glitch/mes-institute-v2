import "server-only";
import { cache } from "react";
import { can, type Access } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_MODULES, type AdminModuleKey } from "./modules";

export const getFlags = cache(async (): Promise<Record<string, boolean>> => {
  const supabase = await createClient();
  const { data } = await supabase.from("feature_flags").select("key, enabled");
  return Object.fromEntries((data ?? []).map((f) => [f.key, f.enabled]));
});

/** Modules visible to this staff member: permission AND (no flag OR flag enabled). */
export async function visibleModules(access: Access): Promise<AdminModuleKey[]> {
  const flags = await getFlags();
  return ADMIN_MODULES.filter((m) => can(access, m.permission) && (!m.flag || flags[m.flag] !== false)).map((m) => m.key);
}

export type StaffMember = { id: string; full_name: string | null; role: string; is_active: boolean };

export const getStaffDirectory = cache(async (): Promise<StaffMember[]> => {
  const supabase = await createClient();
  const { data } = await supabase.rpc("staff_directory");
  return (data ?? []) as StaffMember[];
});
