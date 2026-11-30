import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { AssessmentFields } from "@/components/admin/AssessmentFields";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, Disclosure, EmptyState, FilterBar, FilterSelect, StatusBadge, Table, Td, Th, Tr } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { getFlags } from "@/lib/admin/context";
import { param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { createAssessment } from "./actions";

export const metadata = { title: "Assessments" };

export default async function AssessmentsPage(props: PageProps<"/admin/assessments">) {
  await requireStaff("assessments.manage");
  const sp = (await props.searchParams) as SP;
  const course = param(sp, "course");
  const supabase = await createClient();
  let q = supabase
    .from("assessments")
    .select("id, title, status, is_final, pass_percent, max_attempts, courses(title), course_modules(title), questions(count), assessment_attempts(passed)")
    .order("created_at", { ascending: false });
  if (course) q = q.eq("course_id", course);
  const [{ data, error }, { data: courses }, { data: modules }, flags] = await Promise.all([
    q,
    supabase.from("courses").select("id, title").order("sort_order"),
    supabase.from("course_modules").select("id, course_id, position, title").order("position"),
    getFlags(),
  ]);

  return (
    <>
      <AdminPageHeader title="Assessments" description="Multiple-choice quizzes with pass marks and attempt limits. Answers are scored on the server; students never receive the answer key before submitting." />
      {flags["module.assessments"] === false && <Alert tone="warn" className="mb-4" title="Assessments module is switched off">Students can&apos;t take assessments until it is re-enabled in Settings.</Alert>}
      {param(sp, "deleted") && <Alert tone="success" className="mb-4" title="Assessment deleted" />}
      <Disclosure summary="Create an assessment">
        <ActionForm action={createAssessment}>
          <AssessmentFields courses={courses ?? []} modules={modules ?? []} />
          <p className="mt-3 text-[12.5px] text-muted">New assessments start as drafts; add questions, then publish.</p>
          <div className="mt-4">
            <SubmitButton>Create assessment</SubmitButton>
          </div>
        </ActionForm>
      </Disclosure>
      <FilterBar action="/admin/assessments" resetHref="/admin/assessments">
        <FilterSelect name="course" label="Course" value={course} options={(courses ?? []).map((c) => ({ value: c.id, label: c.title }))} />
      </FilterBar>
      {error ? (
        <EmptyState title="Could not load assessments" />
      ) : !data?.length ? (
        <EmptyState title="No assessments yet" description="Create one to add quizzes to a course." />
      ) : (
        <Table caption="Assessments">
          <thead>
            <tr>
              <Th>Assessment</Th>
              <Th align="right">Questions</Th>
              <Th align="right">Pass mark</Th>
              <Th align="right">Attempts (passed)</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((a) => (
              <Tr key={a.id}>
                <Td>
                  <Link href={`/admin/assessments/${a.id}`} className="font-medium text-fg hover:text-brand">
                    {a.title}
                  </Link>
                  <span className="block text-[12px] text-muted">
                    {a.courses?.title}
                    {a.course_modules?.title ? ` · ${a.course_modules.title}` : ""}
                    {a.is_final ? " · Final" : ""}
                  </span>
                </Td>
                <Td align="right" className="mono">{(a.questions as unknown as { count: number }[])[0]?.count ?? 0}</Td>
                <Td align="right" className="mono">{a.pass_percent}%</Td>
                <Td align="right" className="mono">
                  {a.assessment_attempts.length} ({a.assessment_attempts.filter((t) => t.passed).length})
                </Td>
                <Td>
                  <StatusBadge status={a.status} />
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
