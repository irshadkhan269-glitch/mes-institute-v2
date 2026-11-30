import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, DetailList, EmptyState, FormRow, Panel, SelectField, StatusBadge, Table, Td, TextField, Th, Tr } from "@/components/admin/ui";
import { can, requireStaff } from "@/lib/auth";
import { requestNow } from "@/lib/admin/format";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime, formatPaise } from "@/lib/utils";
import { grantCourseAccess, setCourseAccessState, updateStudentProfile } from "../actions";

export const metadata = { title: "Student" };

export default async function StudentDetailPage(props: PageProps<"/admin/students/[id]">) {
  const access = await requireStaff("students.view");
  const { id } = await props.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const canEdit = can(access, "students.manage");
  const supabase = await createClient();

  const [{ data: student }, accessRes, enrolRes, progressRes, attemptsRes, certRes, ordersRes, coursesRes] = await Promise.all([
    supabase.from("students").select("*").eq("id", id).maybeSingle(),
    supabase.from("course_access").select("id, source, note, starts_at, ends_at, revoked_at, created_at, courses(title)").eq("student_id", id).order("created_at", { ascending: false }),
    supabase.from("enrolments").select("id, status, source, created_at, confirmed_at, cohorts(name, courses(title))").eq("student_id", id).order("created_at", { ascending: false }),
    supabase.from("lesson_progress").select("lesson_id, completed_at, last_activity_at").eq("student_id", id),
    supabase.from("assessment_attempts").select("id, attempt_no, percent, passed, submitted_at, assessments(title)").eq("student_id", id).order("submitted_at", { ascending: false }).limit(20),
    supabase.from("certificates").select("id, certificate_no, status, issued_at, courses(title)").eq("student_id", id),
    can(access, "payments.view")
      ? supabase.from("orders").select("id, order_no, amount_paise, currency, status, created_at, courses(title)").eq("student_id", id).order("created_at", { ascending: false })
      : Promise.resolve({ data: null }),
    supabase.from("courses").select("id, title, status").order("sort_order"),
  ]);

  if (!student) notFound();
  const progress = progressRes.data ?? [];
  const completed = progress.filter((p) => p.completed_at).length;
  const lastActive = progress.reduce<string | null>((acc, p) => (!acc || p.last_activity_at > acc ? p.last_activity_at : acc), null);
  const now = requestNow();

  return (
    <>
      <AdminPageHeader title={student.full_name || "Unnamed student"} description={student.email ?? undefined} back={{ href: "/admin/students", label: "Students" }} />

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Panel title="Profile">
          <DetailList
            items={[
              { label: "Email", value: student.email },
              { label: "Mobile", value: student.mobile },
              { label: "Joined", value: formatDateTime(student.created_at) },
              { label: "Lessons completed", value: `${completed} (of ${progress.length} opened)` },
              { label: "Last learning activity", value: lastActive ? formatDateTime(lastActive) : "No activity yet" },
              { label: "Linked enquiry", value: student.lead_id ? "Yes" : "No" },
            ]}
          />
          {canEdit && (
            <ActionForm action={updateStudentProfile} className="mt-6 border-t border-line pt-5">
              <input type="hidden" name="student_id" value={student.id} />
              <FormRow>
                <TextField id="full_name" name="full_name" label="Full name" defaultValue={student.full_name} required maxLength={120} />
                <TextField id="mobile" name="mobile" label="Mobile" defaultValue={student.mobile ?? ""} inputMode="tel" hint="Email is managed by the student's sign-in and can't be edited here." />
              </FormRow>
              <div className="mt-4">
                <SubmitButton variant="secondary">Save profile</SubmitButton>
              </div>
            </ActionForm>
          )}
        </Panel>

        <Panel title="Grant course access" description="Use for scholarships, offline payments or staff-approved access. Paid online orders grant access automatically after verified payment.">
          {canEdit ? (
            <ActionForm action={grantCourseAccess} resetOnSuccess>
              <input type="hidden" name="student_id" value={student.id} />
              <div className="grid gap-4">
                <SelectField
                  id="course_id"
                  name="course_id"
                  label="Course"
                  required
                  placeholder="Select a course"
                  options={(coursesRes.data ?? []).map((c) => ({ value: c.id, label: `${c.title}${c.status !== "published" ? ` (${c.status})` : ""}` }))}
                />
                <FormRow>
                  <TextField id="ends_on" name="ends_on" type="date" label="Access ends (optional)" hint="Leave empty for no end date." />
                  <TextField id="note" name="note" label="Note (optional)" maxLength={300} placeholder="e.g. Paid at centre, receipt #" />
                </FormRow>
                <div>
                  <SubmitButton>Grant access</SubmitButton>
                </div>
              </div>
            </ActionForm>
          ) : (
            <p className="text-[13.5px] text-muted">Your role can view students but not change their access.</p>
          )}
        </Panel>
      </div>

      <Panel title="Course access" className="mt-6" bodyClassName="p-0">
        {accessRes.data?.length ? (
          <Table caption="Course access" className="rounded-none border-0">
            <thead>
              <tr>
                <Th>Course</Th>
                <Th>Source</Th>
                <Th>Starts</Th>
                <Th>Ends</Th>
                <Th>Status</Th>
                {canEdit && <Th align="right">Action</Th>}
              </tr>
            </thead>
            <tbody>
              {accessRes.data.map((a) => {
                const expired = a.ends_at && new Date(a.ends_at).getTime() <= now;
                const state = a.revoked_at ? "revoked" : expired ? "expired" : "active";
                return (
                  <Tr key={a.id}>
                    <Td>
                      <span className="text-fg">{a.courses?.title}</span>
                      {a.note && <span className="block text-[12px] text-muted">{a.note}</span>}
                    </Td>
                    <Td className="capitalize text-muted">{a.source}</Td>
                    <Td className="text-muted">{formatDate(a.starts_at)}</Td>
                    <Td className="text-muted">{a.ends_at ? formatDate(a.ends_at) : "No end date"}</Td>
                    <Td>
                      <StatusBadge status={state === "expired" ? "completed" : state} label={state === "expired" ? "Expired" : undefined} />
                    </Td>
                    {canEdit && (
                      <Td align="right">
                        <ActionForm action={setCourseAccessState} compact>
                          <input type="hidden" name="access_id" value={a.id} />
                          <input type="hidden" name="student_id" value={student.id} />
                          {a.revoked_at ? (
                            <SubmitButton size="xs" variant="secondary" name="mode" value="restore">
                              Restore
                            </SubmitButton>
                          ) : (
                            <SubmitButton size="xs" variant="danger" name="mode" value="revoke" confirm="Revoke this student's access to the course?">
                              Revoke
                            </SubmitButton>
                          )}
                        </ActionForm>
                      </Td>
                    )}
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        ) : (
          <div className="p-5">
            <EmptyState title="No direct course access" description="Batch enrolments below also unlock course content once active." />
          </div>
        )}
      </Panel>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Batch enrolments" bodyClassName="p-0">
          {enrolRes.data?.length ? (
            <ul className="divide-y divide-line">
              {enrolRes.data.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span>
                    <span className="block text-[14px] text-fg">{e.cohorts?.name}</span>
                    <span className="block text-[12px] text-muted">
                      {e.cohorts?.courses?.title} · {e.source === "self" ? "Requested by student" : "Added by staff"} · {formatDate(e.created_at)}
                    </span>
                  </span>
                  <StatusBadge status={e.status} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <EmptyState title="No batch enrolments" />
            </div>
          )}
        </Panel>

        <Panel title="Assessment attempts" bodyClassName="p-0">
          {attemptsRes.data?.length ? (
            <ul className="divide-y divide-line">
              {attemptsRes.data.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span>
                    <span className="block text-[14px] text-fg">{t.assessments?.title}</span>
                    <span className="block text-[12px] text-muted">
                      Attempt {t.attempt_no} · {formatDateTime(t.submitted_at)}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="mono text-[13px]">{Number(t.percent).toFixed(0)}%</span>
                    <StatusBadge status={t.passed ? "approved" : "failed"} label={t.passed ? "Passed" : "Not passed"} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <EmptyState title="No attempts yet" />
            </div>
          )}
        </Panel>

        <Panel title="Certificates" bodyClassName="p-0">
          {certRes.data?.length ? (
            <ul className="divide-y divide-line">
              {certRes.data.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span>
                    <span className="block text-[14px] text-fg">{c.courses?.title}</span>
                    <span className="mono block text-[12px] text-muted">
                      {c.certificate_no} · {formatDate(c.issued_at)}
                    </span>
                  </span>
                  <StatusBadge status={c.status} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <EmptyState title="No certificates yet" />
            </div>
          )}
        </Panel>

        {ordersRes.data && (
          <Panel title="Orders" bodyClassName="p-0">
            {ordersRes.data.length ? (
              <ul className="divide-y divide-line">
                {ordersRes.data.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <span>
                      <span className="block text-[14px] text-fg">{o.courses?.title}</span>
                      <span className="mono block text-[12px] text-muted">
                        {o.order_no} · {formatDateTime(o.created_at)}
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="mono text-[13px]">{formatPaise(o.amount_paise, o.currency)}</span>
                      <StatusBadge status={o.status} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-5">
                <EmptyState title="No orders" />
              </div>
            )}
          </Panel>
        )}
      </div>
    </>
  );
}
