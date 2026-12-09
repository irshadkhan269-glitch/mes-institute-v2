"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { registerAction, resendSignupCodeAction, verifyEmailOtpAction } from "@/app/(auth)/actions";
import { passwordScore, registerSchema } from "./schemas";
import { FormError } from "./AuthCard";
import { GoogleButton } from "./GoogleButton";

const STRENGTH = ["Too short", "Weak", "Fair", "Good", "Strong"];

export function RegisterForm({ next }: { next?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);
  const form = useForm<z.input<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", mobile: "", password: "", terms: false as unknown as true, next },
  });
  const { register, handleSubmit, formState, control, setError: setFieldError } = form;
  const pw = useWatch({ control, name: "password" }) ?? "";
  const score = passwordScore(pw);

  const onSubmit = handleSubmit((values) => {
    setError(null);
    start(async () => {
      const res = await registerAction({ ...values, next });
      if (!res.ok) {
        setError(res.error);
        Object.entries(res.fieldErrors ?? {}).forEach(([k, m]) => setFieldError(k as keyof typeof values, { message: m }));
        return;
      }
      if (res.state === "confirm_email") {
        setConfirmEmail(res.message ?? values.email);
        return;
      }
      router.replace(res.redirectTo ?? "/academy");
      router.refresh();
    });
  });

  if (confirmEmail) return <ConfirmCode email={confirmEmail} next={next} />;

  return (
    <>
    <GoogleButton next={next} />
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormError message={error} />
      <Field id="fullName" label="Full name" error={formState.errors.fullName?.message}>
        <Input id="fullName" autoComplete="name" aria-invalid={!!formState.errors.fullName} {...register("fullName")} />
      </Field>
      <Field id="email" label="Email" error={formState.errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" inputMode="email" aria-invalid={!!formState.errors.email} {...register("email")} />
      </Field>
      <Field id="mobile" label={<>Mobile <span className="font-normal text-muted">(optional)</span></>} hint="Used only for class reminders and account help." error={formState.errors.mobile?.message}>
        <Input id="mobile" type="tel" autoComplete="tel" inputMode="tel" placeholder="98765 43210" aria-invalid={!!formState.errors.mobile} {...register("mobile")} />
      </Field>
      <Field id="password" label="Password" error={formState.errors.password?.message}>
        <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!formState.errors.password} aria-describedby="password-strength" {...register("password")} />
        <div id="password-strength" className="mt-2 flex items-center gap-3" aria-live="polite">
          <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={cn("h-1 rounded-full transition-colors", i < score ? (score >= 3 ? "bg-accent" : "bg-warn") : "bg-ink/10")} />
            ))}
          </div>
          <span className="mono w-16 text-right text-[10.5px] uppercase tracking-[0.14em] text-muted">{pw ? STRENGTH[score] : ""}</span>
        </div>
      </Field>
      <label className="flex items-start gap-3 text-[13.5px] leading-relaxed text-muted">
        <input type="checkbox" className="mt-1 size-4 shrink-0 accent-[var(--brand)]" aria-invalid={!!formState.errors.terms} {...register("terms")} />
        <span>
          I agree to the{" "}
          <Link href="/legal#terms" className="text-fg underline underline-offset-4">Terms</Link> and{" "}
          <Link href="/legal#privacy" className="text-fg underline underline-offset-4">Privacy Policy</Link>, and understand MES Institute provides
          education, not investment advice.
        </span>
      </label>
      {formState.errors.terms && <p role="alert" className="-mt-2 text-[13px] text-danger">{formState.errors.terms.message}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Create account
      </Button>
      <p className="text-center text-[13.5px] text-muted">
        Already have an account?{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="text-fg underline-offset-4 hover:text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </form>
    </>
  );
}

/** Shown after sign-up: enter the code from the confirmation email to activate the account and sign in. */
function ConfirmCode({ email, next }: { email: string; next?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function verify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!/^\d{6,8}$/.test(code.trim())) {
      setError("Enter the code from the email.");
      return;
    }
    start(async () => {
      const res = await verifyEmailOtpAction({ email, token: code.trim(), next });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.replace(res.redirectTo ?? "/academy");
      router.refresh();
    });
  }

  function resend() {
    setError(null);
    setInfo(null);
    start(async () => {
      const res = await resendSignupCodeAction({ email });
      if (res.ok) setInfo("We sent the email again.");
      else setError(res.error);
    });
  }

  return (
    <form onSubmit={verify} noValidate className="space-y-5">
      <div className="text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-accent/12 text-brand">
          <MailCheck className="size-6" aria-hidden />
        </span>
        <h2 className="mt-4 font-display text-[24px] tracking-[-0.03em]">Verify your email</h2>
        <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
          We sent a one-time code to <span className="text-fg">{email}</span>. Enter it below to continue. Check spam if it doesn&apos;t arrive
          in a few minutes. If this email already has an MES account, the code signs you in to it.
        </p>
      </div>
      <FormError message={error} />
      {info && <p role="status" className="text-center text-[13.5px] text-brand">{info}</p>}
      <Field id="signup-code" label="Code from the email">
        <Input id="signup-code" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={8} className="mono tracking-[0.4em]" />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Verify &amp; continue
      </Button>
      <div className="flex items-center justify-between text-[13px] text-muted">
        <button type="button" onClick={resend} disabled={pending} className="hover:text-fg disabled:opacity-50">
          Send the email again
        </button>
        <Link href="/login" className="hover:text-fg">
          Go to sign in
        </Link>
      </div>
    </form>
  );
}
