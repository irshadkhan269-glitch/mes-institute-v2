import type { Metadata } from "next";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { AcademyHeader } from "@/components/academy/ui";
import { ProfileForm } from "@/components/academy/AccountForms";
import { getStudentProfile } from "../_lib/data";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const access = await requireStudent("/academy/profile");
  const supabase = await createClient();
  const profile = await getStudentProfile(supabase, access.userId);
  return (
    <div className="space-y-10">
      <AcademyHeader eyebrow="Account" title="Profile" lede={profile?.created_at ? `Student since ${formatDate(profile.created_at, { month: "long", year: "numeric" })}.` : undefined} />
      <ProfileForm fullName={profile?.full_name ?? ""} mobile={profile?.mobile ?? ""} email={access.email ?? profile?.email ?? ""} />
    </div>
  );
}
