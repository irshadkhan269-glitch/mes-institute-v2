import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DELIVERY_LABEL, LEVEL_LABEL, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AcademyHeader, EmptyState, ProgressRing } from "@/components/academy/ui";
import { getMyCourses } from "../_lib/data";

export const metadata: Metadata = { title: "My Courses" };

export default async function MyCoursesPage() {
  const access = await requireStudent("/academy/courses");
  const supabase = await createClient();
  const { courses, enrolments } = await getMyCourses(supabase, access.userId);
  const pending = enrolments.filter((e) => e.status === "requested" || e.status === "awaiting_payment");

  return (
    <div className="space-y-10">
      <AcademyHeader eyebrow="Learning" title="My courses" lede="Everything you have access to, with your progress." actions={<Button asChild variant="secondary"><Link href="/courses">Browse catalogue</Link></Button>} />

      {pending.length > 0 && (
        <section aria-label="Pending enrolments" className="rounded-3xl border border-warn/30 bg-warn/[0.05] p-5">
          <p className="text-[14px] font-medium text-fg">Pending batch requests</p>
          <ul className="mt-3 space-y-2 text-[14px] text-muted">
            {pending.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-2">
                <span className="text-fg">{e.cohorts?.name ?? "Batch"}</span>
                <Badge variant="warn">{e.status === "awaiting_payment" ? "Awaiting payment" : "Requested"}</Badge>
                <span>— our admissions team will confirm your seat.</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {courses.length === 0 ? (
        <EmptyState icon={<BookOpen className="size-5" aria-hidden />} title="No courses yet" action={<Button asChild><Link href="/courses">Explore courses</Link></Button>}>
          When you enrol in a course — or a batch you requested is confirmed — it appears here.
        </EmptyState>
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2">
          {courses.map((c) => (
            <li key={c.id} className="panel flex flex-col p-7">
              <div className="flex items-start justify-between gap-6">
                <div>
                  <div className="flex flex-wrap gap-2">
                    {c.delivery && <Badge>{DELIVERY_LABEL[c.delivery]}</Badge>}
                    {c.level && <Badge>{LEVEL_LABEL[c.level]}</Badge>}
                    {c.progress?.certificate_no && <Badge variant="accent">Certificate issued</Badge>}
                  </div>
                  <h2 className="mt-4 font-display text-[22px] leading-tight tracking-[-0.03em]">{c.title}</h2>
                  {c.summary && <p className="mt-2 text-[14px] leading-relaxed text-muted">{c.summary}</p>}
                </div>
                <ProgressRing value={c.progress?.percent ?? 0} />
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                <p className="flex items-center gap-2 text-[13px] text-muted">
                  <Clock className="size-4" aria-hidden />
                  {c.progress?.completed_lessons ?? 0} of {c.progress?.total_lessons ?? 0} lessons
                  {c.duration_label ? ` · ${c.duration_label}` : ""}
                </p>
                <Button asChild size="sm"><Link href={`/academy/courses/${c.slug}`}>Open course <ArrowRight className="size-4" aria-hidden /></Link></Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {courses.length > 0 && <p className="text-[12.5px] text-muted">Progress updates as you complete lessons. Updated {formatDate(new Date())}.</p>}
    </div>
  );
}
