import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { CohortFields } from "@/components/admin/CohortFields";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, EmptyState, Panel, StatusBadge, Table, Td, Th, Tr } from "@/components/admin/ui";
import { can, requireStaff } from "@/lib/auth";
import { param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime } from "@/lib/utils";
import { deleteCohort, updateCohort } from "../actions";

export const metadata = { title: "Batch" };

export default async function BatchDetailPage(props: PageProps<"/admin/batches/[id]">) {
  const access = await requireStaff("batches.manage");
  const { id } = await props.params;
  const sp = (await props.searchParams) as SP;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: cohort }, { data: courses }, enrolRes, sessionsRes] = await Promise.all([
    supabase.from("cohorts").select("*").eq("id", id).maybeSingle(),
    supabase.from("courses").select("id, title").order("sort_order"),
    supabase.from("enrolments").select("id, status, source, created_at, students(id, full_name, email, mobile)").eq("cohort_id", id).order("created_at"),
    supabase.from("cohort_sessions").select("id, title, starts_at, duration_minutes").eq("cohort_id", id).order("starts_at"),
  ]);
  if (!cohort) notFound();

  return (
    <>
      <AdminPageHeader title={cohort.name} description={<StatusBadge status={cohort.status} />} back={{ href: "/admin/batches", label: "Batches" }} />
      {param(sp, "created") && <Alert tone="success" className="mb-6" title="Batch created">Schedule live classes for it in Live Classes.</Alert>}
      <Panel title="Batch details">
        <ActionForm action={updateCohort}>
          <input type="hidden" name="id" value={cohort.id} />
          <CohortFields courses={courses ?? []} cohort={cohort} />
          <div className="mt-4">
            <SubmitButton>Save batch</SubmitButton>
          </div>
        </ActionForm>
        <ActionForm action={deleteCohort} className="mt-4 border-t border-line pt-4">
          <input type="hidden" name="id" value={cohort.id} />
          <SubmitButton variant="danger" size="sm" confirm="Delete this batch? Batches with enrolments or sessions can't be deleted.">
            Delete batch
          </SubmitButton>
        </ActionForm>
      </Panel>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Members" description="Confirm or reject seat requests in Enrolments." bodyClassName="p-0">
          {enrolRes.data?.length ? (
            <Table caption="Batch members" className="rounded-none border-0">
              <thead>
                <tr>
                  <Th>Student</Th>
                  <Th>Source</Th>
                  <Th>Requested</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {enrolRes.data.map((e) => (
                  <Tr key={e.id}>
                    <Td>
                      {can(access, "students.view") && e.students ? (
                        <Link href={`/admin/students/${e.students.id}`} className="text-fg hover:text-brand">
                          {e.students.full_name || e.students.email}
                        </Link>
                      ) : (
                        e.students?.full_name || "Student"
                      )}
                      <span className="block text-[12px] text-muted">{e.students?.email}</span>
                    </Td>
                    <Td className="text-muted">{e.source === "self" ? "Student" : "Staff"}</Td>
                    <Td className="text-muted">{formatDate(e.created_at)}</Td>
                    <Td>
                      <StatusBadge status={e.status} />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <div className="p-5">
              <EmptyState title="No members yet" />
            </div>
          )}
        </Panel>
        <Panel title="Sessions" actions={<Link href={`/admin/live-classes?cohort=${cohort.id}`} className="text-[12.5px] text-brand hover:underline">Schedule</Link>} bodyClassName="p-0">
          {sessionsRes.data?.length ? (
            <ul className="divide-y divide-line">
              {sessionsRes.data.map((s) => (
                <li key={s.id}>
                  <Link href={`/admin/live-classes/${s.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-ink/[0.02]">
                    <span className="text-[14px] text-fg">{s.title}</span>
                    <span className="mono text-[12px] text-muted">{formatDateTime(s.starts_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <EmptyState title="No sessions scheduled" />
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
