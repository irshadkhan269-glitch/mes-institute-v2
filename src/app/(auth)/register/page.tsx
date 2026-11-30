import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { safeNext } from "@/lib/utils";

export const metadata: Metadata = { title: "Create your account", robots: { index: false } };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? safeNext(sp.next) : undefined;
  return (
    <AuthCard
      eyebrow="Free account"
      title="Create your account"
      lede="An account gives you the Student Academy. Course access is added when you enrol — free, eligibility-based or paid, always disclosed first."
    >
      <RegisterForm next={next} />
    </AuthCard>
  );
}
