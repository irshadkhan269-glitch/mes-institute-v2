"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Award, Check, Loader2, Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { claimCertificateAction, markNotificationReadAction, setLessonCompleteAction } from "@/app/academy/_lib/actions";

export function CompleteButton({ lessonId, completed, path, nextHref }: { lessonId: string; completed: boolean; path: string; nextHref?: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const toggle = () =>
    start(async () => {
      setError(null);
      const res = await setLessonCompleteAction(lessonId, !completed, path);
      if (!res.ok) return setError(res.error);
      if (!completed && nextHref) router.push(nextHref);
      else router.refresh();
    });
  return (
    <div className="flex flex-col items-start gap-2">
      <Button onClick={toggle} disabled={pending} variant={completed ? "secondary" : "primary"}>
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : completed ? <X className="size-4" aria-hidden /> : <Check className="size-4" aria-hidden />}
        {completed ? "Mark as not complete" : nextHref ? "Complete & continue" : "Mark as complete"}
      </Button>
      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
    </div>
  );
}

export function ClaimCertificateButton({ courseId, path }: { courseId: string; path: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [no, setNo] = useState<string | null>(null);
  const claim = () =>
    start(async () => {
      setError(null);
      const res = await claimCertificateAction(courseId, path);
      if (!res.ok) return setError(res.error);
      setNo(res.data?.certificate_no ?? null);
      router.refresh();
    });
  if (no)
    return (
      <Button asChild>
        <Link href={`/academy/certificates/${encodeURIComponent(no)}`}>
          <Award className="size-4" aria-hidden /> View certificate
        </Link>
      </Button>
    );
  return (
    <div className="flex flex-col items-start gap-2">
      <Button onClick={claim} disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Award className="size-4" aria-hidden />} Claim certificate
      </Button>
      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
    </div>
  );
}

export function MarkReadButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      onClick={() => start(async () => { const r = await markNotificationReadAction(id); if (r.ok) router.refresh(); })}
      disabled={pending}
      className="shrink-0 rounded-full border border-line-strong px-3 py-1 text-[12px] text-muted transition-colors hover:text-fg disabled:opacity-50"
    >
      {pending ? "…" : "Mark read"}
    </button>
  );
}

export function PrintButton() {
  return (
    <Button variant="secondary" onClick={() => window.print()} className="print:hidden">
      <Printer className="size-4" aria-hidden /> Print / save as PDF
    </Button>
  );
}
