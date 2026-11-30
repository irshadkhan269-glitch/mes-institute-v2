import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, Disclosure, EmptyState, FilterBar, FilterSelect, FormRow, Pagination, SelectField, StatusBadge, Table, Td, TextField, Th, Tr } from "@/components/admin/ui";
import { can, requireStaff } from "@/lib/auth";
import { humanize } from "@/lib/admin/format";
import { oneOf, paging, param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDateTime } from "@/lib/utils";
import { addEnrolment, reviewEligibility, setEnrolmentStatus } from "./actions";

export const metadata = { title: "Enrolments" };
const STATUSES = ["requested", "awaiting_payment", "active", "completed", "cancelled", "rejected"] as const;

const NEXT: Record<string, { status: string; label: string; variant: "primary" | "secondary" | "danger"; confirm?: string }[]> = {
  requested: [
    { status: "active", label: "Confirm", variant: "primary" },
    { status: "awaiting_payment", label: "Awaiting payment", variant: "secondary" },
    { status: "rejected", label: "Reject", variant: "danger", confirm: "Reject this seat request?" },
  ],
  awaiting_payment: [
    { status: "active", label: "Confirm (paid)", variant: "primary" },
    { status: "cancelled", label: "Cancel", variant: "danger", confirm: "Cancel this enrolment?" },
  ],
  active: [
    { status: "completed", label: "Mark completed", variant: "secondary" },
    { status: "cancelled", label: "Cancel", variant: "danger", confirm: "Cancel this active enrolment? The student will lose batch access." },
  ],
};

export default async function EnrolmentsPage(props: PageProps<"/admin/enrolments">) {
  const access = await requireStaff("enrolments.manage");
  const sp = (await props.searchParams) as SP;
  const tab = oneOf(sp, "tab", ["batches", "eligibility"] as const) ?? "batches";
  const status = oneOf(sp, "status", STATUSES);
  const cohort = param(sp, "cohort");
  const { page, pageSize, from, to } = paging(sp, 30);
  const supabase = await createClient();

  const [{ data: cohorts }, { count: pendingEligibility }] = await Promise.all([
    supabase.from("cohorts").select("id, name, status").order("starts_on", { ascending: false }),
    supabase.from("eligibility_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const tabCls = (active: boolean) =>
    cn("inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] transition-colors", active ? "bg-fg text-bg-deep" : "border border-line-strong text-fg/80 hover:text-fg");

  return (
    <>
      <AdminPageHeader title="Enrolments" description="Seat requests for live batches and eligibility reviews. Account creation never grants access by itself." />
      <div className="mb-6 flex gap-2" role="tablist" aria-label="Enrolment views">
        <Link href="/admin/enrolments" role="tab" aria-selected={tab === "batches"} className={tabCls(tab === "batches")}>
          Batch enrolments
        </Link>
        <Link href="/admin/enrolments?tab=eligibility" role="tab" aria-selected={tab === "eligibility"} className={tabCls(tab === "eligibility")}>
          Eligibility reviews
          {pendingEligibility ? <span className="rounded-full bg-warn/20 px-1.5 text-[11px] text-warn">{pendingEligibility}</span> : null}
        </Link>
      </div>

      {tab === "batches" ? <BatchEnrolments /> : <EligibilityReviews />}
    </>
  );

  async function BatchEnrolments() {
    let q = supabase
      .from("enrolments")
      .select("id, status, source, created_at, confirmed_at, students(id, full_name, email, mobile), cohorts(id, name, capacity, courses(title))", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    if (status) q = q.eq("status", status);
    else q = q.in("status", ["requested", "awaiting_payment", "active"]);
    if (cohort) q = q.eq("cohort_id", cohort);
    const { data, count, error } = await q;
    return (
      <>
        <Disclosure summary="Add a student to a batch">
          <ActionForm action={addEnrolment} resetOnSuccess>
            <FormRow className="lg:grid-cols-[1.2fr_1fr_200px_auto] lg:items-end">
              <TextField id="ae-email" name="email" type="email" label="Student email" required />
              <SelectField id="ae-cohort" name="cohort_id" label="Batch" required placeholder="Select batch" options={(cohorts ?? []).filter((c) => !["completed", "cancelled"].includes(c.status)).map((c) => ({ value: c.id, label: c.name }))} />
              <SelectField id="ae-status" name="status" label="Status" defaultValue="requested" options={[{ value: "requested", label: "Requested" }, { value: "active", label: "Active (confirmed)" }]} />
              <SubmitButton>Add</SubmitButton>
            </FormRow>
          </ActionForm>
        </Disclosure>
        <FilterBar action="/admin/enrolments" resetHref="/admin/enrolments">
          <FilterSelect name="status" label="Status (default: open)" value={status} options={STATUSES.map((s) => ({ value: s, label: humanize(s) }))} />
          <FilterSelect name="cohort" label="Batch" value={cohort} options={(cohorts ?? []).map((c) => ({ value: c.id, label: c.name }))} />
        </FilterBar>
        {error ? (
          <EmptyState title="Could not load enrolments" />
        ) : !data?.length ? (
          <EmptyState title="No enrolments match" description="Open requests from students appear here." />
        ) : (
          <>
            <Table caption="Batch enrolments">
              <thead>
                <tr>
                  <Th>Student</Th>
                  <Th>Batch</Th>
                  <Th>Requested</Th>
                  <Th>Status</Th>
                  <Th align="right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {data.map((e) => (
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
                    <Td>
                      <span className="text-fg/90">{e.cohorts?.name}</span>
                      <span className="block text-[12px] text-muted">{e.cohorts?.courses?.title}</span>
                    </Td>
                    <Td className="text-muted">
                      {formatDateTime(e.created_at)}
                      <span className="block text-[11.5px]">{e.source === "self" ? "By student" : "By staff"}</span>
                    </Td>
                    <Td>
                      <StatusBadge status={e.status} />
                    </Td>
                    <Td align="right">
                      {NEXT[e.status] ? (
                        <ActionForm action={setEnrolmentStatus} compact className="inline-block">
                          <input type="hidden" name="id" value={e.id} />
                          <div className="flex flex-wrap justify-end gap-1">
                            {NEXT[e.status].map((n) => (
                              <SubmitButton key={n.status} size="xs" variant={n.variant} name="status" value={n.status} confirm={n.confirm}>
                                {n.label}
                              </SubmitButton>
                            ))}
                          </div>
                        </ActionForm>
                      ) : (
                        <span className="text-[12px] text-muted">—</span>
                      )}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination base="/admin/enrolments" sp={sp} page={page} pageSize={pageSize} total={count} />
          </>
        )}
      </>
    );
  }

  async function EligibilityReviews() {
    const { data, error } = await supabase
      .from("eligibility_requests")
      .select("id, status, note, review_note, created_at, reviewed_at, students(id, full_name, email), courses(id, title, course_eligibility_rules(description, is_active))")
      .order("status")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return <EmptyState title="Could not load eligibility requests" />;
    if (!data?.length) return <EmptyState title="No eligibility requests" description="Students applying for eligibility-based courses appear here." />;
    return (
      <ul className="space-y-3">
        {data.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line bg-card/70 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[15px] text-fg">{r.students?.full_name || r.students?.email}</p>
                <p className="text-[12.5px] text-muted">
                  {r.courses?.title} · applied {formatDateTime(r.created_at)}
                </p>
              </div>
              <StatusBadge status={r.status} />
            </div>
            {r.courses?.course_eligibility_rules?.some((x) => x.is_active) && (
              <ul className="mt-3 list-disc pl-5 text-[13px] text-muted">
                {r.courses.course_eligibility_rules
                  .filter((x) => x.is_active)
                  .map((x, i) => (
                    <li key={i}>{x.description}</li>
                  ))}
              </ul>
            )}
            {r.note && <p className="mt-3 rounded-xl bg-ink/[0.03] p-3 text-[13.5px] text-fg/90">“{r.note}”</p>}
            {r.status === "pending" ? (
              <ActionForm action={reviewEligibility} className="mt-4">
                <input type="hidden" name="id" value={r.id} />
                <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                  <TextField id={`rn-${r.id}`} name="review_note" label="Review note (required to reject)" maxLength={1000} />
                  <div className="flex gap-2">
                    <SubmitButton size="sm" name="decision" value="approved">
                      Approve
                    </SubmitButton>
                    <SubmitButton size="sm" variant="danger" name="decision" value="rejected" confirm="Reject this eligibility request?">
                      Reject
                    </SubmitButton>
                  </div>
                </div>
              </ActionForm>
            ) : (
              r.review_note && <p className="mt-3 text-[13px] text-muted">Review: {r.review_note}</p>
            )}
          </li>
        ))}
      </ul>
    );
  }
}
