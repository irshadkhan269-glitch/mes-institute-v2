"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { loginAction, requestOtpAction, verifyOtpAction } from "@/app/(auth)/actions";
import { loginSchema } from "./schemas";
import { FormError } from "./AuthCard";

type Tab = "email" | "otp";

export function LoginForm({ next, otpEnabled, notice }: { next?: string; otpEnabled: boolean; notice?: string | null }) {
  const [tab, setTab] = useState<Tab>("email");
  return (
    <div>
      <div role="tablist" aria-label="Sign-in method" className="mb-7 grid grid-cols-2 rounded-full border border-line-strong p-1">
        {(
          [
            ["email", "Email"],
            ["otp", "Mobile OTP"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`panel-${key}`}
            onClick={() => setTab(key)}
            className={cn(
              "h-10 rounded-full text-[13.5px] font-medium transition-colors",
              tab === key ? "bg-fg text-bg-deep" : "text-muted hover:text-fg",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {notice && <div className="mb-5"><FormError message={notice} /></div>}
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "email" ? <EmailLogin next={next} /> : <OtpLogin next={next} enabled={otpEnabled} />}
      </div>
    </div>
  );
}

function EmailLogin({ next }: { next?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.input<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", next },
  });
  const { register, handleSubmit, formState, setError: setFieldError } = form;

  const onSubmit = handleSubmit((values) => {
    setError(null);
    start(async () => {
      const res = await loginAction({ ...values, next });
      if (!res.ok) {
        setError(res.error);
        Object.entries(res.fieldErrors ?? {}).forEach(([k, m]) => setFieldError(k as "email" | "password", { message: m }));
        return;
      }
      router.replace(res.redirectTo ?? "/academy");
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormError message={error} />
      <Field id="email" label="Email" error={formState.errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" inputMode="email" aria-invalid={!!formState.errors.email} aria-describedby={formState.errors.email ? "email-error" : undefined} {...register("email")} />
      </Field>
      <div className="relative">
        {/* The reset link sits outside the <label> so the field's accessible name stays "Password". */}
        <Link href="/forgot-password" className="absolute right-0 top-0 text-[12.5px] text-muted underline-offset-4 hover:text-brand hover:underline">
          Forgot password?
        </Link>
        <Field id="password" label="Password" error={formState.errors.password?.message}>
          <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!formState.errors.password} aria-describedby={formState.errors.password ? "password-error" : undefined} {...register("password")} />
        </Field>
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Sign in
      </Button>
      <p className="text-center text-[13.5px] text-muted">
        New to MES Institute?{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="text-fg underline-offset-4 hover:text-brand hover:underline">
          Create a free account
        </Link>
      </p>
    </form>
  );
}

const otpPhoneSchema = z.object({ mobile: z.string().trim().min(10, "Enter your mobile number").max(16) });
const otpCodeSchema = z.object({ token: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code") });

function OtpLogin({ next, enabled }: { next?: string; enabled: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const phoneForm = useForm<z.input<typeof otpPhoneSchema>>({ resolver: zodResolver(otpPhoneSchema), defaultValues: { mobile: "" } });
  const codeForm = useForm<z.input<typeof otpCodeSchema>>({ resolver: zodResolver(otpCodeSchema), defaultValues: { token: "" } });

  if (!enabled) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-line-strong bg-ink/[0.02] p-5">
          <p className="font-medium text-fg">Mobile OTP sign-in is coming soon</p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
            We&apos;re setting up SMS delivery. Until then, please sign in or create your account with email.
          </p>
        </div>
        <Field id="otp-mobile-disabled" label="Mobile number">
          <Input id="otp-mobile-disabled" disabled placeholder="+91 98765 43210" />
        </Field>
        <Button type="button" size="lg" className="w-full" disabled>
          Send code
        </Button>
      </div>
    );
  }

  const sendCode = phoneForm.handleSubmit((values) => {
    setError(null);
    start(async () => {
      const res = await requestOtpAction(values);
      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors?.mobile) phoneForm.setError("mobile", { message: res.fieldErrors.mobile });
        return;
      }
      setSentTo(res.message ?? values.mobile);
    });
  });

  const verify = codeForm.handleSubmit((values) => {
    setError(null);
    start(async () => {
      const res = await verifyOtpAction({ mobile: sentTo, token: values.token, next });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.replace(res.redirectTo ?? "/academy");
      router.refresh();
    });
  });

  return sentTo ? (
    <form onSubmit={verify} noValidate className="space-y-5">
      <FormError message={error} />
      <p className="text-[14px] text-muted">
        We sent a 6-digit code to <span className="mono text-fg">{sentTo}</span>.
      </p>
      <Field id="otp-token" label="Verification code" error={codeForm.formState.errors.token?.message}>
        <Input id="otp-token" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="mono tracking-[0.4em]" aria-invalid={!!codeForm.formState.errors.token} {...codeForm.register("token")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Verify &amp; sign in
      </Button>
      <button type="button" onClick={() => setSentTo(null)} className="w-full text-center text-[13px] text-muted hover:text-fg">
        Use a different number
      </button>
    </form>
  ) : (
    <form onSubmit={sendCode} noValidate className="space-y-5">
      <FormError message={error} />
      <Field id="otp-mobile" label="Mobile number" hint="We'll text you a one-time code. Standard SMS rates may apply." error={phoneForm.formState.errors.mobile?.message}>
        <Input id="otp-mobile" type="tel" autoComplete="tel" inputMode="tel" placeholder="+91 98765 43210" aria-invalid={!!phoneForm.formState.errors.mobile} {...phoneForm.register("mobile")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Send code
      </Button>
    </form>
  );
}
