import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { SessionFields } from "@/components/admin/SessionFields";
import { AdminPageHeader, EmptyState, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { requestNow } from "@/lib/admin/format";
import { param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { deleteSession, saveAttendance, updateSession } from "../actions";

export const metadata = { title: "Live class" };
const STATUSES = ["present", "late", "absent", "excused"] as const;

export default async function LiveClassDetailPage(props: PageProps<"/admin/live-classes/[id]">) {
  await requireStaff("live_classes.manage");
  const { id } = await props.params;
  const sp = (await props.searchParams) as SP;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: session } = await supabase.from("cohort_sessions").select("*, cohorts(id, name, courses(title))").eq("id", id).maybeSingle();
  if (!session) notFound();
  const [{ data: cohorts }, { data: modules }, { data: members }, { data: marks }] = await Promise.all([
    supabase.from("cohorts").select("id, name, courses(title)").order("starts_on"),
    supabase.from("course_modules").select("id, position, title, courses(title)").order("position"),
    supabase.from("enrolments").select("student_id, students(full_name, email)").eq("cohort_id", session.cohort_id).in("status", ["active", "completed"]),
    supabase.from("attendance").select("student_id, status, marked_at").eq("session_id", id),
  ]);
  const markOf = new Map((marks ?? []).map((m) => [m.student_id, m.status]));
  const started = new Date(session.starts_at).getTime() <= requestNow();

  return (
    <>
      <AdminPageHeader title={session.title} description={`${session.cohorts?.name} · ${formatDateTime(session.starts_at)} IST · ${session.duration_minutes} min`} back={{ href: "/admin/live-classes", label: "Live Classes" }} />
      {param(sp, "created") && <Alert tone="success" className="mb-6" title="Class scheduled">Enrolled students of this batch will see it in their academy calendar.</Alert>}

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Class details">
          <ActionForm action={updateSession}>
            <input type="hidden" name="id" value={session.id} />
            <SessionFields cohorts={cohorts ?? []} modules={modules ?? []} session={session} />
            <div className="mt-4">
              <SubmitButton>Save class</SubmitButton>
            </div>
          </ActionForm>
          <ActionForm action={deleteSession} className="mt-4 border-t border-line pt-4">
            <input type="hidden" name="id" value={session.id} />
            <SubmitButton variant="danger" size="sm" confirm="Delete this class? Classes with recorded attendance can't be deleted.">
              Delete class
            </SubmitButton>
          </ActionForm>
        </Panel>

        <Panel title="Attendance" description={started ? `${marks?.length ?? 0} of ${members?.length ?? 0} marked` : "You can mark attendance once the class starts."}>
          {!members?.length ? (
            <EmptyState title="No active members in this batch" />
          ) : (
            <ActionForm action={saveAttendance}>
              <input type="hidden" name="session_id" value={session.id} />
              <ul className="divide-y divide-line">
                {members.map((m) => {
                  const current = markOf.get(m.student_id);
                  return (
                    <li key={m.student_id} className="py-3">
                      <fieldset>
                        <legend className="text-[14px] text-fg">
                          {m.students?.full_name || m.students?.email || "Student"}
                          {current && <span className="ml-2 text-[11.5px] text-muted">(currently {current})</span>}
                        </legend>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {STATUSES.map((s) => (
                            <label key={s} className="cursor-pointer">
                              <input type="radio" name={`status_${m.student_id}`} value={s} defaultChecked={current === s} className="peer sr-only" disabled={!started} />
                              <span className="inline-flex h-7 items-center rounded-full border border-line-strong px-3 text-[12px] capitalize text-muted transition-colors peer-checked:border-accent/60 peer-checked:bg-accent/15 peer-checked:text-fg peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-accent peer-disabled:opacity-40">
                                {s}
                              </span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4">
                <SubmitButton disabled={!started}>Save attendance</SubmitButton>
              </div>
            </ActionForm>
          )}
        </Panel>
      </div>
    </>
  );
}
