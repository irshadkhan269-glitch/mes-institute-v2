import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { LoginForm } from "@/components/auth/LoginForm";
import { getFeatureFlags } from "@/lib/data/catalogue";
import { safeNext } from "@/lib/utils";

export const metadata: Metadata = { title: "Student Login", robots: { index: false } };

const NOTICES: Record<string, string> = {
  link_invalid: "That sign-in link is invalid or has expired. Please try again.",
  link_other_browser:
    "That link was opened in a different browser from the one that requested it. Request a new link — new links work in any browser on this device.",
  no_student_profile: "This account doesn't have a student profile. Contact support if you think this is a mistake.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const nextRaw = typeof sp.next === "string" ? sp.next : undefined;
  const next = nextRaw ? safeNext(nextRaw) : undefined;
  const errorKey = typeof sp.error === "string" ? sp.error : "";
  const flags = await getFeatureFlags();
  return (
    <AuthCard eyebrow="Student Academy" title="Welcome back" lede="Sign in to continue your lessons, live classes and assessments.">
      <LoginForm next={next} otpEnabled={Boolean(flags["auth.mobile_otp"])} notice={NOTICES[errorKey] ?? null} />
    </AuthCard>
  );
}
