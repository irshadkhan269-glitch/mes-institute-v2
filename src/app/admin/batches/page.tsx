import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { CohortFields } from "@/components/admin/CohortFields";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, Disclosure, EmptyState, FilterBar, FilterSelect, StatusBadge, Table, Td, Th, Tr } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { humanize } from "@/lib/admin/format";
import { oneOf, param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { createCohort } from "./actions";

export const metadata = { title: "Batches" };
const STATUSES = ["planned", "open", "in_progress", "completed", "cancelled"] as const;

export default async function BatchesPage(props: PageProps<"/admin/batches">) {
  await requireStaff("batches.manage");
  const sp = (await props.searchParams) as SP;
  const status = oneOf(sp, "status", STATUSES);
  const course = param(sp, "course");
  const supabase = await createClient();
  const { data: courses } = await supabase.from("courses").select("id, title").order("sort_order");
  let q = supabase
    .from("cohorts")
    .select("id, name, starts_on, ends_on, delivery_mode, capacity, status, accepting_requests, schedule_note, courses(title), enrolments(status), cohort_sessions(count)")
    .order("starts_on", { ascending: false, nullsFirst: true });
  if (status) q = q.eq("status", status);
  if (course) q = q.eq("course_id", course);
  const { data, error } = await q;

  return (
    <>
      <AdminPageHeader title="Batches" description="Live cohorts for hybrid and live courses. Students request seats on open batches; confirm them in Enrolments." />
      {param(sp, "deleted") && <Alert tone="success" className="mb-4" title="Batch deleted" />}
      <Disclosure summary="Create a batch">
        <ActionForm action={createCohort}>
          <CohortFields courses={courses ?? []} />
          <div className="mt-4">
            <SubmitButton>Create batch</SubmitButton>
          </div>
        </ActionForm>
      </Disclosure>
      <FilterBar action="/admin/batches" resetHref="/admin/batches">
        <FilterSelect name="course" label="Course" value={course} options={(courses ?? []).map((c) => ({ value: c.id, label: c.title }))} />
        <FilterSelect name="status" label="Status" value={status} options={STATUSES.map((s) => ({ value: s, label: humanize(s) }))} />
      </FilterBar>
      {error ? (
        <EmptyState title="Could not load batches" />
      ) : !data?.length ? (
        <EmptyState title="No batches found" />
      ) : (
        <Table caption="Batches">
          <thead>
            <tr>
              <Th>Batch</Th>
              <Th>Dates</Th>
              <Th>Delivery</Th>
              <Th align="right">Seats</Th>
              <Th align="right">Sessions</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((c) => {
              const active = c.enrolments.filter((e) => e.status === "active" || e.status === "completed").length;
              const pending = c.enrolments.filter((e) => e.status === "requested" || e.status === "awaiting_payment").length;
              return (
                <Tr key={c.id}>
                  <Td>
                    <Link href={`/admin/batches/${c.id}`} className="font-medium text-fg hover:text-brand">
                      {c.name}
                    </Link>
                    <span className="block text-[12px] text-muted">
                      {c.courses?.title}
                      {c.schedule_note ? ` · ${c.schedule_note}` : ""}
                    </span>
                  </Td>
                  <Td className="text-muted">
                    {c.starts_on ? formatDate(c.starts_on) : "TBA"} → {c.ends_on ? formatDate(c.ends_on) : "TBA"}
                  </Td>
                  <Td className="text-muted">{humanize(c.delivery_mode)}</Td>
                  <Td align="right" className="mono">
                    {active}
                    {c.capacity ? ` / ${c.capacity}` : ""}
                    {pending ? <span className="block text-[11px] text-warn">{pending} pending</span> : null}
                  </Td>
                  <Td align="right" className="mono">{(c.cohort_sessions as unknown as { count: number }[])[0]?.count ?? 0}</Td>
                  <Td>
                    <span className="flex flex-wrap gap-1.5">
                      <StatusBadge status={c.status} />
                      {c.accepting_requests && <StatusBadge status="open" label="Taking requests" />}
                    </span>
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
