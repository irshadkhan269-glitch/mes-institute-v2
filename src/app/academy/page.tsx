import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Award, Bell, BookOpen, CalendarClock, ClipboardCheck, PlayCircle } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DELIVERY_LABEL, formatDate, formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ProgressBar, SectionTitle } from "@/components/academy/ui";
import { MarkReadButton } from "@/components/academy/ActionButtons";
import { firstName, getMyCourses, getStudentProfile, greeting, isoFromNow } from "./_lib/data";

export const metadata: Metadata = { title: "Dashboard" };

export default async function AcademyDashboard() {
  const access = await requireStudent("/academy");
  const supabase = await createClient();
  const uid = access.userId;
  const nowIso = isoFromNow();
  const in14 = isoFromNow(14 * 86_400_000);

  const [profile, { courses }, lastLesson, sessions, assessments, attempts, certificates, notifications] = await Promise.all([
    getStudentProfile(supabase, uid),
    getMyCourses(supabase, uid),
    supabase
      .from("lesson_progress")
      .select("lesson_id, last_position_seconds, completed_at, last_activity_at, lessons(id, title, course_id, courses(slug, title))")
      .eq("student_id", uid)
      .order("last_activity_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("cohort_sessions")
      .select("id, title, starts_at, duration_minutes, cohorts(name)")
      .gte("starts_at", isoFromNow(-2 * 3_600_000))
      .lte("starts_at", in14)
      .order("starts_at")
      .limit(4),
    supabase.from("assessments").select("id, title, course_id, is_final, max_attempts").eq("status", "published"),
    supabase.from("assessment_attempts").select("assessment_id, passed").eq("student_id", uid),
    supabase.from("certificates").select("certificate_no, issued_at, courses(title)").eq("student_id", uid).eq("status", "issued").order("issued_at", { ascending: false }),
    supabase.from("notifications").select("id, title, body, link, created_at, read_at").eq("user_id", uid).is("read_at", null).order("created_at", { ascending: false }).limit(5),
  ]);

  const last = lastLesson.data as null | {
    lesson_id: string;
    last_position_seconds: number;
    completed_at: string | null;
    lessons: { id: string; title: string; course_id: string; courses: { slug: string; title: string } | null } | null;
  };
  const passedIds = new Set((attempts.data ?? []).filter((a) => a.passed).map((a) => a.assessment_id));
  const dueAssessments = (assessments.data ?? []).filter((a) => !passedIds.has(a.id)).slice(0, 4);
  const nextSession = sessions.data?.[0];

  return (
    <div className="space-y-12">
      <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-2"><span className="size-1.5 rounded-full bg-accent" aria-hidden />Student Academy</p>
          <h1 className="mt-3 font-display text-[clamp(30px,3.6vw,46px)] leading-[1.02] tracking-[-0.04em]">
            {greeting()}, {firstName(profile?.full_name)}.
          </h1>
          <p className="mt-2 text-[15px] text-muted">{formatDate(nowIso, { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <Button asChild variant="secondary"><Link href="/courses">Browse courses <ArrowRight className="size-4" aria-hidden /></Link></Button>
      </header>

      {/* Continue learning + next class */}
      <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]" aria-label="Continue">
        {last?.lessons?.courses ? (
          <Link
            href={`/academy/courses/${last.lessons.courses.slug}/lessons/${last.lesson_id}`}
            className="group relative overflow-hidden rounded-[28px] border border-accent/25 bg-[radial-gradient(120%_120%_at_0%_0%,color-mix(in_srgb,var(--accent)_16%,transparent),color-mix(in_srgb,var(--card)_90%,transparent)_55%)] p-7 transition-colors hover:border-accent/50 md:p-8"
          >
            <p className="eyebrow text-brand/90">Continue learning</p>
            <p className="mt-4 font-display text-[26px] leading-tight tracking-[-0.03em] text-fg">{last.lessons.title}</p>
            <p className="mt-1.5 text-[14px] text-muted">{last.lessons.courses.title}</p>
            <span className="mt-8 inline-flex items-center gap-2 text-[14px] font-medium text-fg">
              <PlayCircle className="size-5 text-brand" aria-hidden />
              {last.last_position_seconds > 10 ? `Resume at ${Math.floor(last.last_position_seconds / 60)}:${String(last.last_position_seconds % 60).padStart(2, "0")}` : "Open lesson"}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </span>
          </Link>
        ) : courses[0] ? (
          <Link href={`/academy/courses/${courses[0].slug}`} className="group rounded-[28px] border border-accent/25 bg-[radial-gradient(120%_120%_at_0%_0%,color-mix(in_srgb,var(--accent)_16%,transparent),color-mix(in_srgb,var(--card)_90%,transparent)_55%)] p-7 md:p-8">
            <p className="eyebrow text-brand/90">Start learning</p>
            <p className="mt-4 font-display text-[26px] leading-tight tracking-[-0.03em]">{courses[0].title}</p>
            <span className="mt-8 inline-flex items-center gap-2 text-[14px] font-medium">Open course <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
          </Link>
        ) : (
          <EmptyState icon={<BookOpen className="size-5" aria-hidden />} title="You haven't enrolled in a course yet" action={<Button asChild><Link href="/courses">Explore courses</Link></Button>}>
            Your account is ready. Pick a course — eligibility and pricing are shown before you enrol.
          </EmptyState>
        )}
        <div className="panel flex flex-col p-7">
          <p className="eyebrow">Next live class</p>
          {nextSession ? (
            <>
              <p className="mt-4 font-display text-[21px] leading-tight tracking-[-0.02em]">{nextSession.title}</p>
              <p className="mt-1.5 text-[14px] text-muted">{(nextSession.cohorts as { name: string } | null)?.name}</p>
              <p className="mono mt-5 text-[13px] text-fg">{formatDateTime(nextSession.starts_at)} IST · {nextSession.duration_minutes} min</p>
              <Button asChild variant="secondary" size="sm" className="mt-auto self-start"><Link href="/academy/live">Open schedule</Link></Button>
            </>
          ) : (
            <p className="mt-4 text-[14px] leading-relaxed text-muted">No live classes in the next two weeks. Batch schedules appear here once you&apos;re confirmed in a batch.</p>
          )}
        </div>
      </section>

      {/* Courses */}
      <section aria-labelledby="my-courses">
        <SectionTitle title="My courses" href="/academy/courses" />
        {courses.length === 0 ? (
          <p className="text-[14px] text-muted">No courses yet.</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {courses.map((c) => (
              <li key={c.id}>
                <Link href={`/academy/courses/${c.slug}`} className="panel block p-6 transition-colors hover:border-line-strong">
                  <div className="flex flex-wrap gap-2">
                    {c.delivery && <Badge>{DELIVERY_LABEL[c.delivery]}</Badge>}
                    {c.progress?.certificate_no && <Badge variant="accent">Certified</Badge>}
                  </div>
                  <p className="mt-4 font-display text-[19px] tracking-[-0.02em]">{c.title}</p>
                  <div className="mt-5 flex items-center gap-4">
                    <ProgressBar value={c.progress?.percent ?? 0} label={`${c.title} progress`} />
                    <span className="mono shrink-0 text-[12px] text-muted">{c.progress?.completed_lessons ?? 0}/{c.progress?.total_lessons ?? 0} lessons</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="upcoming">
          <SectionTitle title="Upcoming live classes" href="/academy/live" />
          {(sessions.data ?? []).length === 0 ? (
            <EmptyState icon={<CalendarClock className="size-5" aria-hidden />} title="Nothing scheduled" className="py-8" />
          ) : (
            <ul className="divide-y divide-line rounded-3xl border border-line">
              {(sessions.data ?? []).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-[14.5px] text-fg">{s.title}</p>
                    <p className="text-[12.5px] text-muted">{(s.cohorts as { name: string } | null)?.name}</p>
                  </div>
                  <p className="mono shrink-0 text-[12px] text-fg/80">{formatDateTime(s.starts_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="assess">
          <SectionTitle title="Assessments" href="/academy/assessments" />
          {dueAssessments.length === 0 ? (
            <EmptyState icon={<ClipboardCheck className="size-5" aria-hidden />} title="No assessments due" className="py-8" />
          ) : (
            <ul className="divide-y divide-line rounded-3xl border border-line">
              {dueAssessments.map((a) => (
                <li key={a.id}>
                  <Link href={`/academy/assessments/${a.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-ink/[0.02]">
                    <span className="text-[14.5px] text-fg">{a.title}</span>
                    {a.is_final ? <Badge variant="accent">Final</Badge> : <ArrowRight className="size-4 text-muted" aria-hidden />}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="certs">
          <SectionTitle title="Certificates" href="/academy/certificates" />
          {(certificates.data ?? []).length === 0 ? (
            <EmptyState icon={<Award className="size-5" aria-hidden />} title="No certificates yet" className="py-8">
              Complete a course&apos;s lessons and final assessment to earn an MES Institute certificate.
            </EmptyState>
          ) : (
            <ul className="space-y-3">
              {(certificates.data ?? []).map((c) => (
                <li key={c.certificate_no}>
                  <Link href={`/academy/certificates/${c.certificate_no}`} className="panel flex items-center justify-between p-5 hover:border-line-strong">
                    <span>
                      <span className="block text-[14.5px] text-fg">{(c.courses as { title: string } | null)?.title}</span>
                      <span className="mono text-[11.5px] text-muted">{c.certificate_no} · {formatDate(c.issued_at)}</span>
                    </span>
                    <Award className="size-5 text-brand" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="notes">
          <SectionTitle title="Notifications" />
          {(notifications.data ?? []).length === 0 ? (
            <EmptyState icon={<Bell className="size-5" aria-hidden />} title="You're all caught up" className="py-8" />
          ) : (
            <ul className="space-y-3">
              {(notifications.data ?? []).map((n) => (
                <li key={n.id} className="panel flex items-start justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <p className="text-[14.5px] text-fg">{n.link ? <Link href={n.link} className="hover:text-brand">{n.title}</Link> : n.title}</p>
                    {n.body && <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{n.body}</p>}
                    <p className="mono mt-2 text-[11px] text-muted">{formatDateTime(n.created_at)}</p>
                  </div>
                  <MarkReadButton id={n.id} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
