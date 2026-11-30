"use client";

import { useActionState } from "react";
import { BadgeCheck, Loader2, SearchX, ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { verifyCertificate, type VerifyResult } from "@/app/(site)/verify-certificate/actions";
import { formatDate } from "@/lib/utils";

export function CertificateVerifier({ initial }: { initial?: string }) {
  const [state, action, pending] = useActionState<VerifyResult, FormData>(verifyCertificate, { state: "idle" });
  return (
    <div className="grid gap-6">
      <form action={action} className="panel grid gap-4 p-6 md:p-8">
        <Field
          id="number"
          label="Certificate number"
          error={state.state === "error" ? state.message : undefined}
          hint="Printed on the certificate, e.g. MES-C-1A2B3C4D5E"
        >
          <Input
            id="number"
            name="number"
            defaultValue={initial}
            autoComplete="off"
            spellCheck={false}
            className="mono uppercase tracking-[0.08em]"
            aria-invalid={state.state === "error"}
            aria-describedby={state.state === "error" ? "number-error" : "number-hint"}
            required
          />
        </Field>
        <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-fit">
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Verify certificate
        </Button>
      </form>

      <div aria-live="polite">
        {state.state === "found" && (
          <div className={state.valid ? "panel border-accent/40 p-6 md:p-8" : "panel border-danger/40 p-6 md:p-8"}>
            <div className="flex items-center gap-3">
              {state.valid ? <BadgeCheck className="size-6 text-brand" aria-hidden /> : <ShieldX className="size-6 text-danger" aria-hidden />}
              <p className="font-display text-[22px] tracking-[-0.02em]">{state.valid ? "Valid certificate" : "This certificate has been revoked"}</p>
            </div>
            <dl className="mt-6 grid gap-4 text-[14.5px] sm:grid-cols-2">
              <div>
                <dt className="text-muted">Issued to</dt>
                <dd className="mt-1 text-fg">{state.studentName || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Course</dt>
                <dd className="mt-1 text-fg">{state.courseTitle}</dd>
              </div>
              <div>
                <dt className="text-muted">Certificate number</dt>
                <dd className="mono mt-1 text-fg">{state.number}</dd>
              </div>
              <div>
                <dt className="text-muted">Issued on</dt>
                <dd className="mt-1 text-fg">{formatDate(state.issuedAt)}</dd>
              </div>
            </dl>
            <p className="mt-6 text-[12.5px] text-muted">
              MES Institute certificates confirm completion of an MES Institute course. They are not SEBI or NISM certifications.
            </p>
          </div>
        )}
        {state.state === "not_found" && (
          <div className="panel flex items-start gap-3 p-6">
            <SearchX className="mt-0.5 size-5 shrink-0 text-muted" aria-hidden />
            <p className="text-[14.5px] text-muted">
              No certificate matches <span className="mono text-fg">{state.number}</span>. Check the number for typos — it is not case-sensitive.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
