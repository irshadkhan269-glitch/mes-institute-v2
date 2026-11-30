import type { Metadata } from "next";
import { AcademyNav } from "@/components/academy/AcademyNav";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getStudentProfile } from "./_lib/data";

export const metadata: Metadata = { title: { default: "Student Academy", template: "%s · MES Academy" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AcademyLayout({ children }: LayoutProps<"/academy">) {
  const access = await requireStudent();
  const supabase = await createClient();
  // The Challenge nav item shows while the module is on and at least one published course runs a challenge.
  const [profile, { data: challengeCourse }, { data: challengeFlag }] = await Promise.all([
    getStudentProfile(supabase, access.userId),
    supabase.from("courses").select("id").eq("status", "published").not("challenge_days", "is", null).limit(1).maybeSingle(),
    supabase.from("feature_flags").select("enabled").eq("key", "module.challenge").maybeSingle(),
  ]);
  return (
    <div className="flex min-h-dvh bg-bg-deep">
      <AcademyNav name={profile?.full_name ?? ""} email={access.email} showChallenge={Boolean(challengeCourse) && challengeFlag?.enabled !== false} />
      <main id="main" className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-[1180px] px-5 pb-20 pt-8 md:px-10 md:pt-12 print:p-0">{children}</div>
      </main>
    </div>
  );
}
