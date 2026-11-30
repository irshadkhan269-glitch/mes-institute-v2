import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Circle, ClipboardCheck, Download, ExternalLink, FileText, Lock, PlayCircle } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DELIVERY_LABEL, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { AcademyHeader, ProgressBar, SectionTitle } from "@/components/academy/ui";
import { ClaimCertificateButton } from "@/components/academy/ActionButtons";
import { getMyCourseIds, getProgress } from "../../_lib/data";

export const metadata: Metadata = { title: "Course" };

export default async function AcademyCoursePage({ params, searchParams }: PageProps<"/academy/courses/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const access = await requireStudent(`/academy/courses/${slug}`);
  const supabase = await createClient();

  const { data: course } = await supabase.from("courses").select("*").eq("slug", slug).maybeSingle();
  if (!course) notFound();

  const { ids } = await getMyCourseIds(supabase, access.userId);
  if (!ids.includes(course.id)) {
    return (
      <div className="space-y-8">
        <AcademyHeader eyebrow="Course" title={course.title} lede={course.summary ?? undefined} />
        <div className="panel flex flex-col items-start gap-5 p-8">
          <Lock className="size-6 text-muted" aria-hidden />
          <p className="max-w-lg text-[15px] leading-relaxed text-muted">You don&apos;t have access to this course yet. See eligibility, pricing and batch options before enrolling.</p>
          <Button asChild><Link href={`/academy/enrol/${course.slug}`}>See enrolment options <ArrowRight className="size-4" aria-hidden /></Link></Button>
        </div>
      </div>
    );
  }

  const [modulesRes, lessonsRes, progressRows, materialsRes, assessmentsRes, attemptsRes, progress] = await Promise.all([
    supabase.from("course_modules").select("id, position, title, summary").eq("course_id", course.id).order("position"),
    supabase.from("lessons").select("id, module_id, position, title, summary, duration_seconds, video_provider").eq("course_id", course.id).eq("status", "published").order("position"),
    supabase.from("lesson_progress").select("lesson_id, completed_at, last_activity_at").eq("student_id", access.userId),
    supabase.from("materials").select("id, title, description, kind, file_name, lesson_id, module_id").eq("course_id", course.id).eq("is_published", true).order("created_at"),
    supabase.from("assessments").select("id, title, is_final, pass_percent, max_attempts, module_id").eq("course_id", course.id).eq("status", "published"),
    supabase.from("assessment_attempts").select("assessment_id, percent, passed").eq("student_id", access.userId),
    getProgress(supabase, course.id),
  ]);

  const lessons = lessonsRes.data ?? [];
  const done = new Map((progressRows.data ?? []).map((p) => [p.lesson_id, p]));
  const firstIncomplete = lessons.find((l) => !done.get(l.id)?.completed_at) ?? lessons[0];
  const attempts = attemptsRes.data ?? [];
  const path = `/academy/courses/${course.slug}`;

  return (
    <div className="space-y-12">
      {sp.welcome === "1" && <Alert tone="success" title="You're enrolled">Welcome to {course.title}. Start with the first lesson below.</Alert>}
      <AcademyHeader
        eyebrow={course.delivery ? `${DELIVERY_LABEL[course.delivery]} course` : "Course"}
        title={course.title}
        lede={course.summary ?? undefined}
        actions={firstIncomplete ? <Button asChild><Link href={`${path}/lessons/${firstIncomplete.id}`}><PlayCircle className="size-4" aria-hidden />{done.size ? "Continue" : "Start learning"}</Link></Button> : undefined}
      />

      <section className="grid gap-4 md:grid-cols-[1.4fr_1fr]" aria-label="Progress">
        <div className="panel p-6">
          <p className="eyebrow">Your progress</p>
          <div className="mt-4 flex items-end gap-4">
            <p className="font-display text-[44px] leading-none tracking-[-0.04em]">{progress?.percent ?? 0}%</p>
            <p className="pb-1 text-[13.5px] text-muted">{progress?.completed_lessons ?? 0} of {progress?.total_lessons ?? 0} lessons complete</p>
          </div>
          <ProgressBar value={progress?.percent ?? 0} className="mt-5" label="Course progress" />
        </div>
        <div className="panel flex flex-col p-6">
          <p className="eyebrow">Certificate</p>
          {progress?.certificate_no ? (
            <>
              <p className="mt-3 text-[14px] text-muted">Issued · <span className="mono text-fg">{progress.certificate_no}</span></p>
              <Button asChild variant="secondary" size="sm" className="mt-auto self-start"><Link href={`/academy/certificates/${progress.certificate_no}`}>View certificate</Link></Button>
            </>
          ) : progress?.eligible ? (
            <div className="mt-3 space-y-3">
              <p className="text-[14px] text-muted">You&apos;ve met the completion criteria.</p>
              <ClaimCertificateButton courseId={course.id} path={path} />
            </div>
          ) : (
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
              Complete at least {progress?.min_progress ?? course.certificate_min_progress}% of lessons
              {(progress?.requires_challenge ?? (course.certificate_requires_challenge && course.challenge_days != null))
                ? `, log all ${progress?.challenge_days ?? course.challenge_days} days of the trading challenge${progress ? ` (${progress.challenge_days_logged} so far)` : ""}`
                : ""}
              {(progress?.requires_assessment ?? course.certificate_requires_assessment) ? " and pass the final assessment" : ""} to earn an MES Institute certificate (not a SEBI or NISM certification).
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="curriculum">
        <SectionTitle title="Curriculum" />
        <ol className="space-y-4">
          {(modulesRes.data ?? []).map((m) => {
            const ml = lessons.filter((l) => l.module_id === m.id);
            const mDone = ml.filter((l) => done.get(l.id)?.completed_at).length;
            return (
              <li key={m.id} id={`module-${m.position}`} className="panel overflow-hidden">
                <div className="flex items-start justify-between gap-4 p-5 md:p-6">
                  <div>
                    <p className="mono text-[11px] uppercase tracking-[0.18em] text-brand">Module {String(m.position).padStart(2, "0")}</p>
                    <h3 className="mt-2 font-display text-[19px] tracking-[-0.02em]">{m.title}</h3>
                    {m.summary && <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{m.summary}</p>}
                  </div>
                  <span className="mono shrink-0 text-[12px] text-muted">{mDone}/{ml.length}</span>
                </div>
                {ml.length > 0 ? (
                  <ul className="border-t border-line">
                    {ml.map((l) => {
                      const complete = Boolean(done.get(l.id)?.completed_at);
                      return (
                        <li key={l.id} className="border-b border-line last:border-0">
                          <Link href={`${path}/lessons/${l.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-ink/[0.02] md:px-6">
                            {complete ? <CheckCircle2 className="size-5 shrink-0 text-brand" aria-label="Completed" /> : <Circle className="size-5 shrink-0 text-muted/60" aria-label="Not completed" />}
                            <span className="flex-1 text-[14.5px] text-fg/90">{l.title}</span>
                            {l.duration_seconds ? <span className="mono text-[12px] text-muted">{formatDuration(l.duration_seconds)}</span> : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="border-t border-line px-6 py-4 text-[13.5px] text-muted">Lessons for this module are being prepared.</p>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="materials">
          <SectionTitle title="Resources" />
          {(materialsRes.data ?? []).length === 0 ? (
            <p className="text-[14px] text-muted">No downloadable resources yet.</p>
          ) : (
            <ul className="divide-y divide-line rounded-3xl border border-line">
              {(materialsRes.data ?? []).map((m) => (
                <li key={m.id}>
                  <a href={`/api/materials/${m.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-ink/[0.02]" target={m.kind === "file" ? undefined : "_blank"} rel="noopener noreferrer">
                    <FileText className="size-5 shrink-0 text-muted" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] text-fg">{m.title}</span>
                      {m.description && <span className="block truncate text-[12.5px] text-muted">{m.description}</span>}
                    </span>
                    {m.kind === "file" ? <Download className="size-4 text-muted" aria-label="Download" /> : <ExternalLink className="size-4 text-muted" aria-label="Opens in a new tab" />}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="course-assessments">
          <SectionTitle title="Assessments" href="/academy/assessments" />
          {(assessmentsRes.data ?? []).length === 0 ? (
            <p className="text-[14px] text-muted">No assessments published for this course yet.</p>
          ) : (
            <ul className="divide-y divide-line rounded-3xl border border-line">
              {(assessmentsRes.data ?? []).map((a) => {
                const mine = attempts.filter((t) => t.assessment_id === a.id);
                const passed = mine.some((t) => t.passed);
                return (
                  <li key={a.id}>
                    <Link href={`/academy/assessments/${a.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-ink/[0.02]">
                      <ClipboardCheck className="size-5 shrink-0 text-muted" aria-hidden />
                      <span className="flex-1 text-[14.5px] text-fg">{a.title}</span>
                      {a.is_final && <Badge>Final</Badge>}
                      {passed ? <Badge variant="accent">Passed</Badge> : mine.length ? <Badge variant="warn">{mine.length}/{a.max_attempts} tries</Badge> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
