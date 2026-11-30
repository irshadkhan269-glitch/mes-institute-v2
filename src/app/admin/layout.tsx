import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireStaff } from "@/lib/auth";
import { visibleModules } from "@/lib/admin/context";
import { ROLE_LABEL } from "@/lib/admin/modules";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · MES Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  // Server-side gate: signed-in, active staff only. Each page re-checks its own permission.
  const access = await requireStaff();
  const supabase = await createClient();
  const [{ data: profile }, modules] = await Promise.all([
    supabase.from("profiles").select("full_name, email").eq("id", access.userId).maybeSingle(),
    visibleModules(access),
  ]);
  return (
    <AdminShell
      modules={modules}
      user={{
        name: profile?.full_name || "Staff member",
        email: profile?.email ?? access.email,
        roleLabel: ROLE_LABEL[access.role ?? ""] ?? "Staff",
      }}
    >
      {children}
    </AdminShell>
  );
}
