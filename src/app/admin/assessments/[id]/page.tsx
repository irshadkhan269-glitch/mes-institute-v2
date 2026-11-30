import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { AssessmentFields } from "@/components/admin/AssessmentFields";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, EmptyState, Panel, StatusBadge, Table, Td, TextAreaField, TextField, Th, Tr } from "@/components/admin/ui";
import { can, requireStaff } from "@/lib/auth";
import { param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { addQuestion, deleteAssessment, deleteQuestion, updateAssessment, updateQuestion } from "../actions";

export const metadata = { title: "Assessment" };

export default async function AssessmentDetailPage(props: PageProps<"/admin/assessments/[id]">) {
  const access = await requireStaff("assessments.manage");
  const { id } = await props.params;
  const sp = (await props.searchParams) as SP;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: assessment } = await supabase.from("assessments").select("*").eq("id", id).maybeSingle();
  if (!assessment) notFound();
  const [{ data: courses }, { data: modules }, { data: questions }, { data: attempts }] = await Promise.all([
    supabase.from("courses").select("id, title").order("sort_order"),
    supabase.from("course_modules").select("id, course_id, position, title").order("position"),
    supabase.from("questions").select("*").eq("assessment_id", id).order("position"),
    supabase.from("assessment_attempts").select("id, attempt_no, score, max_score, percent, passed, submitted_at, students(id, full_name, email)").eq("assessment_id", id).order("submitted_at", { ascending: false }).limit(100),
  ]);
  const hasAttempts = Boolean(attempts?.length);

  return (
    <>
      <AdminPageHeader title={assessment.title} description={<StatusBadge status={assessment.status} />} back={{ href: "/admin/assessments", label: "Assessments" }} />
      {param(sp, "created") && <Alert tone="success" className="mb-6" title="Assessment created">Add questions below, then set the status to Published.</Alert>}
      {hasAttempts && (
        <Alert tone="warn" className="mb-6" title="Students have already attempted this assessment">
          Editing questions or answers won&apos;t re-score past attempts. Prefer adding a new assessment for major changes.
        </Alert>
      )}

      <Panel title="Settings">
        <ActionForm action={updateAssessment}>
          <input type="hidden" name="id" value={assessment.id} />
          <AssessmentFields courses={courses ?? []} modules={modules ?? []} assessment={assessment} />
          <div className="mt-4">
            <SubmitButton>Save settings</SubmitButton>
          </div>
        </ActionForm>
        {!hasAttempts && (
          <ActionForm action={deleteAssessment} className="mt-4 border-t border-line pt-4">
            <input type="hidden" name="id" value={assessment.id} />
            <SubmitButton variant="danger" size="sm" confirm="Delete this assessment and its questions?">
              Delete assessment
            </SubmitButton>
          </ActionForm>
        )}
      </Panel>

      <Panel title={`Questions (${questions?.length ?? 0})`} description="One option per line. Mark the correct option by its number." className="mt-6">
        {questions?.length ? (
          <ol className="space-y-4">
            {questions.map((q) => {
              const options = (Array.isArray(q.options) ? q.options : []) as string[];
              return (
                <li key={q.id} className="rounded-xl border border-line bg-bg-deep/40 p-4">
                  <p className="mono mb-3 text-[11px] uppercase tracking-[0.14em] text-brand">Question {q.position}</p>
                  <ActionForm action={updateQuestion}>
                    <input type="hidden" name="id" value={q.id} />
                    <input type="hidden" name="assessment_id" value={assessment.id} />
                    <div className="grid gap-3">
                      <TextAreaField id={`qp-${q.id}`} name="prompt" label="Question" required maxLength={2000} defaultValue={q.prompt} className="[&_textarea]:min-h-16" />
                      <div className="grid gap-3 md:grid-cols-[1fr_140px_100px]">
                        <TextAreaField id={`qo-${q.id}`} name="options" label="Options (one per line)" required defaultValue={options.join("\n")} className="[&_textarea]:min-h-28" />
                        <TextField id={`qc-${q.id}`} name="correct" type="number" min={1} max={8} label="Correct option #" required defaultValue={q.correct_index + 1} />
                        <TextField id={`qpt-${q.id}`} name="points" type="number" min={1} max={100} label="Points" required defaultValue={q.points} />
                      </div>
                      <TextField id={`qe-${q.id}`} name="explanation" label="Explanation (shown after passing or using all attempts)" maxLength={2000} defaultValue={q.explanation ?? ""} />
                      <div>
                        <SubmitButton size="sm" variant="secondary">
                          Save question
                        </SubmitButton>
                      </div>
                    </div>
                  </ActionForm>
                  <ActionForm action={deleteQuestion} compact className="mt-2">
                    <input type="hidden" name="id" value={q.id} />
                    <input type="hidden" name="assessment_id" value={assessment.id} />
                    <SubmitButton size="xs" variant="danger" confirm="Delete this question?">
                      Delete
                    </SubmitButton>
                  </ActionForm>
                </li>
              );
            })}
          </ol>
        ) : (
          <EmptyState title="No questions yet" />
        )}
        <ActionForm action={addQuestion} resetOnSuccess className="mt-6 border-t border-line pt-5">
          <input type="hidden" name="assessment_id" value={assessment.id} />
          <p className="mb-3 text-[13px] font-medium text-fg">Add a question</p>
          <div className="grid gap-3">
            <TextAreaField id="nq-prompt" name="prompt" label="Question" required maxLength={2000} className="[&_textarea]:min-h-16" />
            <div className="grid gap-3 md:grid-cols-[1fr_140px_100px]">
              <TextAreaField id="nq-options" name="options" label="Options (one per line, 2–8)" required className="[&_textarea]:min-h-28" />
              <TextField id="nq-correct" name="correct" type="number" min={1} max={8} label="Correct option #" required defaultValue={1} />
              <TextField id="nq-points" name="points" type="number" min={1} max={100} label="Points" required defaultValue={1} />
            </div>
            <TextField id="nq-expl" name="explanation" label="Explanation (optional)" maxLength={2000} />
            <div>
              <SubmitButton size="sm">Add question</SubmitButton>
            </div>
          </div>
        </ActionForm>
      </Panel>

      <Panel title="Attempts" className="mt-6" bodyClassName="p-0">
        {attempts?.length ? (
          <Table caption="Attempts" className="rounded-none border-0">
            <thead>
              <tr>
                <Th>Student</Th>
                <Th align="right">Attempt</Th>
                <Th align="right">Score</Th>
                <Th>Result</Th>
                <Th>Submitted</Th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((t) => (
                <Tr key={t.id}>
                  <Td>
                    {can(access, "students.view") && t.students ? (
                      <Link href={`/admin/students/${t.students.id}`} className="text-fg hover:text-brand">
                        {t.students.full_name || t.students.email}
                      </Link>
                    ) : (
                      t.students?.full_name || "Student"
                    )}
                  </Td>
                  <Td align="right" className="mono">{t.attempt_no}</Td>
                  <Td align="right" className="mono">
                    {t.score}/{t.max_score} · {Number(t.percent).toFixed(0)}%
                  </Td>
                  <Td>
                    <StatusBadge status={t.passed ? "approved" : "failed"} label={t.passed ? "Passed" : "Not passed"} />
                  </Td>
                  <Td className="text-muted">{formatDateTime(t.submitted_at)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="p-5">
            <EmptyState title="No attempts yet" />
          </div>
        )}
      </Panel>
    </>
  );
}
