import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { ResetPasswordForm } from "@/components/auth/PasswordForms";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return (
    <AuthCard eyebrow="Account help" title="Choose a new password">
      {data.user ? (
        <ResetPasswordForm />
      ) : (
        <p className="text-[14.5px] leading-relaxed text-muted">
          Your reset link has expired or was already used.{" "}
          <Link href="/forgot-password" className="text-fg underline underline-offset-4">Request a new link</Link>.
        </p>
      )}
    </AuthCard>
  );
}
