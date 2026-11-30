"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { EXPERIENCE, INTERESTS, enquirySchema } from "./enquiry-schema";

type FormIn = z.input<typeof enquirySchema>;
type FormOut = z.output<typeof enquirySchema>;

function attribution() {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const out: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]) {
    const v = params.get(k);
    if (v) out[k] = v;
  }
  if (document.referrer && !document.referrer.startsWith(window.location.origin)) out.referrer = document.referrer;
  return out;
}

export function EnquiryForm({
  defaultInterest = "general",
  course,
  variant = "enquiry",
  source,
}: {
  defaultInterest?: string;
  course?: string;
  variant?: "enquiry" | "story";
  source?: string;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null | undefined>(undefined);
  const story = variant === "story";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      fullName: "",
      mobile: "",
      email: "",
      interest: story ? "student_story" : (INTERESTS.some((i) => i.value === defaultInterest) ? defaultInterest : "general"),
      experience: "",
      message: "",
      course,
      company: "",
    },
  });

  const onSubmit = async (values: FormOut) => {
    setServerError(null);
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, source: source ?? window.location.pathname, attribution: attribution() }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; reference?: string | null };
      if (!res.ok || !json.ok) {
        setServerError(json.error ?? "We couldn't send your message. Please try again.");
        return;
      }
      setReference(json.reference ?? null);
    } catch {
      setServerError("Network error — please check your connection and try again.");
    }
  };

  if (reference !== undefined) {
    return (
      <div className="panel p-8 md:p-10" role="status" aria-live="polite">
        <CheckCircle2 className="size-8 text-brand" aria-hidden />
        <h3 className="mt-5 font-display text-[26px] tracking-[-0.03em]">
          {story ? "Thank you for sharing." : "Thanks — we've received your enquiry."}
        </h3>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
          {story
            ? "Our team will verify your enrolment and contact you to confirm written consent before anything is published."
            : "Our admissions team will get back to you by email or phone."}
        </p>
        {reference && (
          <p className="mt-6 inline-flex items-center gap-3 rounded-full border border-line-strong px-4 py-2 text-[13px] text-fg/80">
            Reference <span className="mono text-brand">{reference}</span>
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="panel relative grid gap-5 p-6 md:p-9" aria-describedby={serverError ? "enquiry-error" : undefined}>
      {serverError && (
        <div id="enquiry-error">
          <Alert tone="danger" title="Not sent">
            {serverError}
          </Alert>
        </div>
      )}

      <Field id="fullName" label="Full name" error={errors.fullName?.message}>
        <Input id="fullName" autoComplete="name" aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "fullName-error" : undefined} {...register("fullName")} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="mobile" label="Mobile number" error={errors.mobile?.message} hint="Mobile or email — at least one">
          <Input id="mobile" type="tel" inputMode="tel" autoComplete="tel" placeholder="+91" aria-invalid={!!errors.mobile} aria-describedby={errors.mobile ? "mobile-error" : "mobile-hint"} {...register("mobile")} />
        </Field>
        <Field id="email" label="Email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} />
        </Field>
      </div>

      {!story && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="interest" label="I'm interested in">
            <NativeSelect id="interest" {...register("interest")}>
              {INTERESTS.map((i) => (
                <option key={i.value} value={i.value}>
                  {i.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field id="experience" label="Market experience">
            <NativeSelect id="experience" {...register("experience")}>
              <option value="">Prefer not to say</option>
              {EXPERIENCE.map((i) => (
                <option key={i.value} value={i.value}>
                  {i.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
      )}

      <Field id="message" label={story ? "Your experience" : "Message"} error={errors.message?.message} hint={story ? "Tell us what you learned and how you use it. Please don't include profit figures." : undefined}>
        <Textarea id="message" rows={story ? 6 : 4} aria-invalid={!!errors.message} {...register("message")} />
      </Field>

      {/* Honeypot (hidden from people and assistive tech) */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="company">Company</label>
        <input id="company" tabIndex={-1} autoComplete="off" {...register("company")} />
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-relaxed text-fg/85">
          <input
            type="checkbox"
            className="mt-1 size-4 shrink-0 accent-[var(--brand)]"
            aria-invalid={!!errors.consent}
            aria-describedby={errors.consent ? "consent-error" : undefined}
            {...register("consent")}
          />
          <span>
            {story
              ? "I agree that MES Institute may contact me to verify my enrolment and request written consent before publishing anything I share."
              : "I agree that MES Institute may contact me about my enquiry by phone, SMS or email."}{" "}
            See our <a href="/legal#privacy" className="text-brand underline underline-offset-2">Privacy Policy</a>.
          </span>
        </label>
        {errors.consent && (
          <p id="consent-error" role="alert" className="mt-1.5 text-[13px] text-danger">
            {errors.consent.message}
          </p>
        )}
      </div>

      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
          {isSubmitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {story ? "Share my experience" : "Send enquiry"}
          {!isSubmitting && <ArrowRight className="size-4" aria-hidden />}
        </Button>
        <p className="text-[12.5px] text-muted">Name plus a mobile number or email is all we need.</p>
      </div>
    </form>
  );
}
