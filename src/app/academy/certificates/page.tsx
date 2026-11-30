import type { Metadata } from "next";
import Link from "next/link";
import { Award } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { AcademyHeader, EmptyState } from "@/components/academy/ui";

export const metadata: Metadata = { title: "Certificates" };

export default async function CertificatesPage() {
  const access = await requireStudent("/academy/certificates");
  const supabase = await createClient();
  const { data } = await supabase.from("certificates").select("certificate_no, status, issued_at, revoked_at, courses(title)").eq("student_id", access.userId).order("issued_at", { ascending: false });
  return (
    <div className="space-y-10">
      <AcademyHeader eyebrow="Recognition" title="Certificates" lede="MES Institute certificates of completion, issued when you meet a course's completion criteria. They are not SEBI or NISM certifications." />
      {(data ?? []).length === 0 ? (
        <EmptyState icon={<Award className="size-5" aria-hidden />} title="No certificates yet" action={<Link href="/academy/courses" className="text-[14px] text-fg underline underline-offset-4">Go to my courses</Link>}>
          Finish the required lessons and pass the final assessment, then claim your certificate from the course page.
        </EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {(data ?? []).map((c) => (
            <li key={c.certificate_no}>
              <Link href={`/academy/certificates/${c.certificate_no}`} className="panel flex h-full flex-col p-6 transition-colors hover:border-line-strong">
                <div className="flex items-center justify-between">
                  <Award className="size-6 text-brand" aria-hidden />
                  <Badge variant={c.status === "issued" ? "accent" : "danger"}>{c.status}</Badge>
                </div>
                <p className="mt-5 font-display text-[19px] tracking-[-0.02em]">{(c.courses as { title: string } | null)?.title}</p>
                <p className="mono mt-2 text-[12px] text-muted">{c.certificate_no} · issued {formatDate(c.issued_at)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
