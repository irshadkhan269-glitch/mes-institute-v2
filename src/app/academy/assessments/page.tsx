import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { AcademyHeader, EmptyState } from "@/components/academy/ui";

export const metadata: Metadata = { title: "Assessments" };

export default async function AssessmentsPage() {
  const access = await requireStudent("/academy/assessments");
  const supabase = await createClient();
  const [{ data: assessments }, { data: attempts }] = await Promise.all([
    supabase.from("assessments").select("id, title, description, is_final, pass_percent, max_attempts, time_limit_minutes, courses(title, slug)").eq("status", "published").order("created_at"),
    supabase.from("assessment_attempts").select("assessment_id, percent, passed").eq("student_id", access.userId),
  ]);

  return (
    <div className="space-y-10">
      <AcademyHeader eyebrow="Practice & proof" title="Assessments" lede="Multiple-choice quizzes for your courses. Final assessments count toward your certificate." />
      {(assessments ?? []).length === 0 ? (
        <EmptyState icon={<ClipboardCheck className="size-5" aria-hidden />} title="No assessments yet">Assessments for your courses will appear here once published.</EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {(assessments ?? []).map((a) => {
            const mine = (attempts ?? []).filter((t) => t.assessment_id === a.id);
            const best = mine.length ? Math.max(...mine.map((t) => Number(t.percent))) : null;
            const passed = mine.some((t) => t.passed);
            const left = a.max_attempts - mine.length;
            return (
              <li key={a.id}>
                <Link href={`/academy/assessments/${a.id}`} className="panel flex h-full flex-col p-6 transition-colors hover:border-line-strong">
                  <div className="flex flex-wrap gap-2">
                    {a.is_final && <Badge>Final</Badge>}
                    {passed ? <Badge variant="accent">Passed</Badge> : left <= 0 ? <Badge variant="danger">No attempts left</Badge> : null}
                  </div>
                  <p className="mt-4 font-display text-[19px] tracking-[-0.02em]">{a.title}</p>
                  <p className="mt-1 text-[13px] text-muted">{(a.courses as { title: string } | null)?.title}</p>
                  <div className="mt-auto flex items-center justify-between pt-6 text-[13px] text-muted">
                    <span className="mono">Pass {a.pass_percent}% · {mine.length}/{a.max_attempts} attempts{best != null ? ` · best ${Math.round(best)}%` : ""}</span>
                    <ArrowRight className="size-4" aria-hidden />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
