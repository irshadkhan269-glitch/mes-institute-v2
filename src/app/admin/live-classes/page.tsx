import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { SessionFields } from "@/components/admin/SessionFields";
import { AdminPageHeader, Disclosure, EmptyState, FilterBar, FilterSelect, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { getFlags } from "@/lib/admin/context";
import { istDayKey } from "@/lib/admin/format";
import { oneOf, param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { createSession } from "./actions";

export const metadata = { title: "Live Classes" };

const timeFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true });

export default async function LiveClassesPage(props: PageProps<"/admin/live-classes">) {
  await requireStaff("live_classes.manage");
  const sp = (await props.searchParams) as SP;
  const when = oneOf(sp, "when", ["upcoming", "past", "all"] as const) ?? "upcoming";
  const cohort = param(sp, "cohort");
  const supabase = await createClient();
  const now = new Date().toISOString();

  let q = supabase
    .from("cohort_sessions")
    .select("id, title, starts_at, duration_minutes, join_url, location, cohort_id, cohorts(name, courses(title)), course_modules(title), attendance(count)")
    .order("starts_at", { ascending: when !== "past" })
    .limit(200);
  if (when === "upcoming") q = q.gte("starts_at", now);
  if (when === "past") q = q.lt("starts_at", now);
  if (cohort) q = q.eq("cohort_id", cohort);

  const [{ data: sessions, error }, { data: cohorts }, { data: modules }, flags] = await Promise.all([
    q,
    supabase.from("cohorts").select("id, name, courses(title)").in("status", ["planned", "open", "in_progress"]).order("starts_on"),
    supabase.from("course_modules").select("id, position, title, courses(title)").order("position"),
    getFlags(),
  ]);

  const groups = new Map<string, NonNullable<typeof sessions>>();
  for (const s of sessions ?? []) {
    const key = istDayKey(s.starts_at);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(s);
  }

  return (
    <>
      <AdminPageHeader title="Live Classes" description="Batch schedule, join links and attendance. Times are shown in IST." />
      {flags["module.live_classes"] === false && <Alert tone="warn" className="mb-4" title="Live classes module is switched off">Students won&apos;t see live classes until it is re-enabled in Settings.</Alert>}
      {param(sp, "deleted") && <Alert tone="success" className="mb-4" title="Class deleted" />}

      <Disclosure summary="Schedule a class" defaultOpen={Boolean(cohort)}>
        {cohorts?.length ? (
          <ActionForm action={createSession}>
            <SessionFields cohorts={cohorts} modules={modules ?? []} defaultCohort={cohort} />
            <div className="mt-4">
              <SubmitButton>Schedule class</SubmitButton>
            </div>
          </ActionForm>
        ) : (
          <p className="text-[13.5px] text-muted">
            Create a planned, open or in-progress batch first. <Link href="/admin/batches" className="text-brand hover:underline">Go to Batches</Link>
          </p>
        )}
      </Disclosure>

      <FilterBar action="/admin/live-classes" resetHref="/admin/live-classes">
        <FilterSelect name="when" label="When" value={when} options={[{ value: "upcoming", label: "Upcoming" }, { value: "past", label: "Past" }, { value: "all", label: "All" }]} />
        <FilterSelect name="cohort" label="Batch" value={cohort} options={(cohorts ?? []).map((c) => ({ value: c.id, label: c.name }))} />
      </FilterBar>

      {error ? (
        <EmptyState title="Could not load classes" />
      ) : !groups.size ? (
        <EmptyState title={when === "upcoming" ? "No upcoming classes" : "No classes found"} />
      ) : (
        <div className="space-y-5">
          {[...groups.entries()].map(([day, list]) => (
            <Panel key={day} title={formatDate(`${day}T12:00:00+05:30`, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} bodyClassName="p-0">
              <ul className="divide-y divide-line">
                {list.map((s) => (
                  <li key={s.id}>
                    <Link href={`/admin/live-classes/${s.id}`} className="grid gap-1 px-5 py-3 hover:bg-ink/[0.02] sm:grid-cols-[120px_1fr_auto] sm:items-center sm:gap-4">
                      <span className="mono text-[13px] text-brand">{timeFmt.format(new Date(s.starts_at))}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] text-fg">{s.title}</span>
                        <span className="block text-[12px] text-muted">
                          {s.cohorts?.name} · {s.cohorts?.courses?.title}
                          {s.course_modules?.title ? ` · ${s.course_modules.title}` : ""} · {s.duration_minutes} min
                        </span>
                      </span>
                      <span className="text-[12px] text-muted">
                        {s.join_url ? "Join link set" : s.location ? "In person" : <span className="text-warn">No join link</span>}
                        {" · "}
                        {(s.attendance as unknown as { count: number }[])[0]?.count ?? 0} marked
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
