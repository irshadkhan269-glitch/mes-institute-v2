import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { formatDate } from "@/lib/utils";
import { LogoMark } from "@/components/site/Logo";
import { PrintButton } from "@/components/academy/ActionButtons";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Certificate" };

export default async function CertificatePage({ params }: PageProps<"/academy/certificates/[no]">) {
  const { no } = await params;
  const access = await requireStudent(`/academy/certificates/${no}`);
  if (!/^MES-C-[A-Z0-9]{6,20}$/.test(no)) notFound();
  const supabase = await createClient();
  const { data: cert } = await supabase
    .from("certificates")
    .select("certificate_no, status, issued_at, revoked_at, courses(title), students(full_name)")
    .eq("certificate_no", no)
    .eq("student_id", access.userId)
    .maybeSingle();
  if (!cert) notFound();
  const course = (cert.courses as { title: string } | null)?.title ?? "";
  const name = (cert.students as { full_name: string } | null)?.full_name || "Student";
  const verifyUrl = `${publicEnv.NEXT_PUBLIC_SITE_URL}/verify-certificate?no=${encodeURIComponent(cert.certificate_no)}`;

  return (
    <div className="space-y-6">
      <style>{`@media print { @page { size: A4 landscape; margin: 0; } html, body { background: var(--bg-deep) !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/academy/certificates" className="inline-flex items-center gap-2 text-[13.5px] text-muted hover:text-fg"><ArrowLeft className="size-4" aria-hidden /> All certificates</Link>
        <PrintButton />
      </div>
      {cert.status !== "issued" && <Alert tone="danger" title="This certificate has been revoked" className="print:hidden">Contact support if you believe this is a mistake.</Alert>}

      <section aria-label="Certificate" className="relative mx-auto aspect-[297/210] w-full max-w-[1100px] overflow-hidden rounded-[28px] border border-accent/30 bg-[radial-gradient(120%_90%_at_0%_0%,color-mix(in_srgb,var(--accent)_12%,transparent),#07111F_45%,var(--bg-deep))] p-[4.5%] text-fg print:max-w-none print:rounded-none print:border-0">
        <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div className="absolute inset-[2.2%] rounded-[20px] border border-ink/10 print:rounded-none" aria-hidden />
        <div className="relative flex h-full flex-col">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <LogoMark className="size-[clamp(28px,3.4vw,40px)]" />
              <span className="font-display text-[clamp(16px,1.9vw,22px)] tracking-[-0.03em]"><span className="font-semibold">MES</span> <span className="text-fg/70">Institute</span></span>
            </div>
            <p className="mono text-[clamp(9px,1vw,12px)] uppercase tracking-[0.2em] text-muted">No. {cert.certificate_no}</p>
          </div>
          <div className="my-auto">
            <p className="mono text-[clamp(10px,1.1vw,13px)] uppercase tracking-[0.3em] text-brand">Certificate of completion</p>
            <p className="mt-[2%] text-[clamp(12px,1.3vw,16px)] text-muted">This certifies that</p>
            <p className="mt-[1%] font-display text-[clamp(30px,5.4vw,68px)] leading-[1] tracking-[-0.04em]">{name}</p>
            <p className="mt-[2.5%] max-w-[70%] text-[clamp(12px,1.35vw,17px)] leading-relaxed text-fg/80">
              has completed <span className="text-fg">{course}</span> at MES Institute, meeting the course&apos;s completion criteria.
            </p>
          </div>
          <div className="flex items-end justify-between gap-6 border-t border-ink/10 pt-[2%]">
            <div>
              <p className="eyebrow text-[clamp(8px,0.85vw,11px)]">Issued</p>
              <p className="mt-1 text-[clamp(11px,1.2vw,15px)]">{formatDate(cert.issued_at, { day: "numeric", month: "long", year: "numeric" })}</p>
            </div>
            <div className="text-right">
              <p className="eyebrow text-[clamp(8px,0.85vw,11px)]">Verify</p>
              <p className="mono mt-1 break-all text-[clamp(9px,0.95vw,12px)] text-fg/80">{verifyUrl}</p>
            </div>
          </div>
          <p className="mt-[1.6%] text-[clamp(8px,0.8vw,10.5px)] text-muted">MES Institute certificate of completion. Not a SEBI or NISM certification. Education only; not investment advice.</p>
        </div>
      </section>
    </div>
  );
}
