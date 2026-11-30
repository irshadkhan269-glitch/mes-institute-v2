import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { ConfirmLink } from "@/components/auth/ConfirmLink";

export const metadata: Metadata = { title: "Signing you in", robots: { index: false } };

/** Landing page for sign-up confirmation and password-reset emails (session arrives in the URL fragment). */
export default function ConfirmPage() {
  return (
    <AuthCard eyebrow="Account" title="One moment">
      <ConfirmLink />
    </AuthCard>
  );
}
