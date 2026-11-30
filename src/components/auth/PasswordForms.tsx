"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { forgotPasswordAction, resetPasswordAction } from "@/app/(auth)/actions";
import { forgotSchema, resetSchema } from "./schemas";
import { FormError } from "./AuthCard";

export function ForgotPasswordForm() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<z.input<typeof forgotSchema>>({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } });

  const onSubmit = handleSubmit((values) => {
    setError(null);
    start(async () => {
      const res = await forgotPasswordAction(values);
      if (!res.ok) return setError(res.error);
      setDone(res.message ?? "Check your email for a reset link.");
    });
  });

  if (done)
    return (
      <div className="space-y-5">
        <Alert tone="success" title="Check your inbox">{done}</Alert>
        <Button asChild variant="secondary" className="w-full"><Link href="/login">Back to sign in</Link></Button>
      </div>
    );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormError message={error} />
      <Field id="email" label="Email" error={formState.errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!formState.errors.email} {...register("email")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Send reset link
      </Button>
      <p className="text-center text-[13.5px] text-muted">
        Remembered it? <Link href="/login" className="text-fg hover:text-brand">Sign in</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<z.input<typeof resetSchema>>({ resolver: zodResolver(resetSchema), defaultValues: { password: "", confirm: "" } });

  const onSubmit = handleSubmit((values) => {
    setError(null);
    start(async () => {
      const res = await resetPasswordAction(values);
      if (!res.ok) return setError(res.error);
      router.replace(res.redirectTo ?? "/academy");
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormError message={error} />
      <Field id="password" label="New password" hint="At least 8 characters." error={formState.errors.password?.message}>
        <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!formState.errors.password} {...register("password")} />
      </Field>
      <Field id="confirm" label="Confirm new password" error={formState.errors.confirm?.message}>
        <Input id="confirm" type="password" autoComplete="new-password" aria-invalid={!!formState.errors.confirm} {...register("confirm")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Update password
      </Button>
    </form>
  );
}
