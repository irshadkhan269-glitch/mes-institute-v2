import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, CalendarPlus, MapPin, Video } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AcademyHeader, EmptyState, SectionTitle } from "@/components/academy/ui";
import { joinWindow, normaliseJoinUrl, PROVIDER_LABEL } from "@/lib/integrations/live/provider";
import { getMyCourseIds, isoFromNow } from "../_lib/data";

export const metadata: Metadata = { title: "Live Classes" };

const time = (iso: string) => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date(iso));
const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(iso));

const ATTENDANCE: Record<string, { label: string; variant: "accent" | "warn" | "danger" | "default" }> = {
  present: { label: "Present", variant: "accent" },
  late: { label: "Late", variant: "warn" },
  absent: { label: "Absent", variant: "danger" },
  excused: { label: "Excused", variant: "default" },
};

export default async function LivePage() {
  const access = await requireStudent("/academy/live");
  const supabase = await createClient();
  const { enrolments } = await getMyCourseIds(supabase, access.userId);
  const myBatches = enrolments.filter((e) => e.cohorts);
  const activeBatchIds = myBatches.filter((e) => e.status === "active" || e.status === "completed").map((e) => e.cohort_id);

  const [sessionsRes, attendanceRes] = await Promise.all([
    activeBatchIds.length
      ? supabase
          .from("cohort_sessions")
          .select("id, cohort_id, title, starts_at, duration_minutes, join_url, location, notes")
          .in("cohort_id", activeBatchIds)
          .gte("starts_at", isoFromNow(-45 * 86_400_000))
          .order("starts_at")
      : Promise.resolve({ data: [] as never[] }),
    supabase.from("attendance").select("session_id, status").eq("student_id", access.userId),
  ]);
  const sessions = sessionsRes.data ?? [];
  const attendance = new Map((attendanceRes.data ?? []).map((a) => [a.session_id, a.status]));
  const now = new Date(isoFromNow());
  const upcoming = sessions.filter((s) => joinWindow(s.starts_at, s.duration_minutes, now).state !== "ended");
  const past = sessions.filter((s) => joinWindow(s.starts_at, s.duration_minutes, now).state === "ended").reverse();
  const batchName = new Map(myBatches.map((e) => [e.cohort_id, e.cohorts?.name ?? "Batch"]));

  const groups = new Map<string, typeof upcoming>();
  for (const s of upcoming) {
    const k = dayKey(s.starts_at);
    groups.set(k, [...(groups.get(k) ?? []), s]);
  }

  return (
    <div className="space-y-12">
      <AcademyHeader eyebrow="Live learning" title="Live classes" lede="Your batches, the class calendar (IST) and attendance. Join links open 15 minutes before each class." />

      <section aria-labelledby="batches">
        <SectionTitle title="My batches" />
        {myBatches.length === 0 ? (
          <EmptyState icon={<CalendarDays className="size-5" aria-hidden />} title="You're not in a batch yet" action={<Button asChild variant="secondary"><Link href="/live-classes">See open batches</Link></Button>}>
            Live classes appear here once a batch seat is confirmed.
          </EmptyState>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {myBatches.map((e) => (
              <li key={e.id} className="panel p-6">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-display text-[18px] tracking-[-0.02em]">{e.cohorts!.name}</p>
                  <Badge variant={e.status === "active" ? "accent" : e.status === "requested" || e.status === "awaiting_payment" ? "warn" : "default"}>{e.status.replace("_", " ")}</Badge>
                </div>
                <p className="mt-2 text-[13.5px] text-muted">
                  {e.cohorts!.starts_on ? `${formatDate(e.cohorts!.starts_on)} – ${formatDate(e.cohorts!.ends_on)}` : "Dates to be announced"}
                  {e.cohorts!.schedule_note ? ` · ${e.cohorts!.schedule_note}` : ""}
                </p>
                {(e.status === "active" || e.status === "completed") && (
                  <a href={`/api/calendar/${e.cohort_id}`} className="mt-4 inline-flex items-center gap-2 text-[13px] text-fg underline-offset-4 hover:text-brand hover:underline">
                    <CalendarPlus className="size-4" aria-hidden /> Add classes to my calendar (.ics)
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="calendar">
        <SectionTitle title="Class calendar" />
        {upcoming.length === 0 ? (
          <p className="text-[14px] text-muted">No upcoming classes scheduled.</p>
        ) : (
          <div className="space-y-6">
            {[...groups.entries()].map(([day, list]) => (
              <div key={day} className="grid gap-3 md:grid-cols-[160px_1fr]">
                <p className="mono pt-4 text-[12px] uppercase tracking-[0.16em] text-muted">{formatDate(list[0].starts_at, { weekday: "short", day: "numeric", month: "short" })}</p>
                <ul className="space-y-3">
                  {list.map((s) => {
                    const w = joinWindow(s.starts_at, s.duration_minutes, now);
                    const link = normaliseJoinUrl(s.join_url);
                    return (
                      <li key={s.id} className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-[15px] text-fg">{s.title}</p>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                            <span className="mono text-fg/80">{time(s.starts_at)} IST · {s.duration_minutes} min</span>
                            <span>{batchName.get(s.cohort_id)}</span>
                            {s.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{s.location}</span>}
                          </p>
                          {s.notes && <p className="mt-2 text-[13px] text-muted">{s.notes}</p>}
                        </div>
                        {link ? (
                          w.state === "open" ? (
                            <Button asChild size="sm"><a href={link.url} target="_blank" rel="noopener noreferrer"><Video className="size-4" aria-hidden /> Join on {PROVIDER_LABEL[link.provider]}</a></Button>
                          ) : (
                            <p className="shrink-0 text-[12.5px] text-muted">Join opens {time(w.opensAt.toISOString())}</p>
                          )
                        ) : (
                          <p className="shrink-0 text-[12.5px] text-muted">{s.location ? "In person" : "Join link coming soon"}</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="attendance">
        <SectionTitle title="Attendance" />
        {past.length === 0 ? (
          <p className="text-[14px] text-muted">Attendance appears after your first class.</p>
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-line">
            <table className="w-full min-w-[520px] text-left text-[14px]">
              <thead className="border-b border-line text-[12px] uppercase tracking-[0.12em] text-muted">
                <tr><th className="px-5 py-3 font-medium">Class</th><th className="px-5 py-3 font-medium">Date</th><th className="px-5 py-3 font-medium">Status</th></tr>
              </thead>
              <tbody>
                {past.map((s) => {
                  const a = attendance.get(s.id);
                  const meta = a ? ATTENDANCE[a] : null;
                  return (
                    <tr key={s.id} className="border-b border-line last:border-0">
                      <td className="px-5 py-3 text-fg">{s.title}</td>
                      <td className="mono px-5 py-3 text-[12.5px] text-muted">{formatDate(s.starts_at)}</td>
                      <td className="px-5 py-3">{meta ? <Badge variant={meta.variant}>{meta.label}</Badge> : <span className="text-[13px] text-muted">Not marked</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
