"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { changePasswordAction, updateProfileAction } from "@/app/academy/_lib/actions";

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  mobile: z
    .string()
    .trim()
    .max(20)
    .refine((v) => !v || /^(\+?91)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, "")), "Enter a valid 10-digit Indian mobile number"),
});

export function ProfileForm({ fullName, mobile, email }: { fullName: string; mobile: string; email: string }) {
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const { register, handleSubmit, formState } = useForm<z.input<typeof profileSchema>>({ resolver: zodResolver(profileSchema), defaultValues: { fullName, mobile } });
  const onSubmit = handleSubmit((values) =>
    start(async () => {
      const res = await updateProfileAction(values);
      setStatus(res.ok ? { tone: "success", text: res.message ?? "Saved." } : { tone: "danger", text: res.error });
    }),
  );
  return (
    <form onSubmit={onSubmit} noValidate className="max-w-xl space-y-5">
      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      <Field id="fullName" label="Full name" hint="Printed on your certificates." error={formState.errors.fullName?.message}>
        <Input id="fullName" autoComplete="name" aria-invalid={!!formState.errors.fullName} {...register("fullName")} />
      </Field>
      <Field id="email" label="Email" hint="Contact support to change your sign-in email.">
        <Input id="email" value={email} readOnly disabled />
      </Field>
      <Field id="mobile" label="Mobile" error={formState.errors.mobile?.message}>
        <Input id="mobile" type="tel" autoComplete="tel" aria-invalid={!!formState.errors.mobile} {...register("mobile")} />
      </Field>
      <Button type="submit" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Save profile</Button>
    </form>
  );
}

const pwSchema = z
  .object({ password: z.string().min(8, "Use at least 8 characters").max(72), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Passwords don't match", path: ["confirm"] });

export function ChangePasswordForm() {
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const { register, handleSubmit, formState, reset } = useForm<z.input<typeof pwSchema>>({ resolver: zodResolver(pwSchema), defaultValues: { password: "", confirm: "" } });
  const onSubmit = handleSubmit((values) =>
    start(async () => {
      const res = await changePasswordAction(values);
      setStatus(res.ok ? { tone: "success", text: res.message ?? "Updated." } : { tone: "danger", text: res.error });
      if (res.ok) reset();
    }),
  );
  return (
    <form onSubmit={onSubmit} noValidate className="max-w-xl space-y-5">
      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      <Field id="new-password" label="New password" error={formState.errors.password?.message}>
        <Input id="new-password" type="password" autoComplete="new-password" aria-invalid={!!formState.errors.password} {...register("password")} />
      </Field>
      <Field id="confirm-password" label="Confirm new password" error={formState.errors.confirm?.message}>
        <Input id="confirm-password" type="password" autoComplete="new-password" aria-invalid={!!formState.errors.confirm} {...register("confirm")} />
      </Field>
      <Button type="submit" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Update password</Button>
    </form>
  );
}
