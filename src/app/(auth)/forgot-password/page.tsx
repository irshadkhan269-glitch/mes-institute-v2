import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { ForgotPasswordForm } from "@/components/auth/PasswordForms";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthCard eyebrow="Account help" title="Reset your password" lede="Enter the email you registered with and we'll send a secure reset link.">
      <ForgotPasswordForm />
    </AuthCard>
  );
}
