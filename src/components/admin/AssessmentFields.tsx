import { CheckboxField, FormRow, SelectField, TextAreaField, TextField } from "@/components/admin/ui";

type A = {
  course_id: string;
  module_id: string | null;
  title: string;
  description: string | null;
  pass_percent: number;
  max_attempts: number;
  time_limit_minutes: number | null;
  is_final: boolean;
  status: string;
};

export function AssessmentFields({
  courses,
  modules,
  assessment,
}: {
  courses: { id: string; title: string }[];
  modules: { id: string; course_id: string; position: number; title: string }[];
  assessment?: A;
}) {
  const k = assessment ? "e" : "n";
  const title = (id: string) => courses.find((c) => c.id === id)?.title ?? "";
  return (
    <div className="grid gap-4">
      <FormRow className="lg:grid-cols-3">
        <SelectField id={`${k}-course`} name="course_id" label="Course" required defaultValue={assessment?.course_id ?? ""} placeholder="Select course" options={courses.map((c) => ({ value: c.id, label: c.title }))} />
        <SelectField id={`${k}-module`} name="module_id" label="Module (optional)" defaultValue={assessment?.module_id ?? ""} placeholder="Whole course" options={modules.map((m) => ({ value: m.id, label: `${title(m.course_id)} · ${m.position}. ${m.title}` }))} />
        <TextField id={`${k}-title`} name="title" label="Title" required maxLength={160} defaultValue={assessment?.title} />
      </FormRow>
      <TextAreaField id={`${k}-desc`} name="description" label="Instructions (optional)" maxLength={2000} defaultValue={assessment?.description ?? ""} />
      <FormRow className="lg:grid-cols-4">
        <TextField id={`${k}-pass`} name="pass_percent" type="number" min={1} max={100} label="Pass mark (%)" required defaultValue={assessment?.pass_percent ?? 60} />
        <TextField id={`${k}-attempts`} name="max_attempts" type="number" min={1} max={20} label="Attempts allowed" required defaultValue={assessment?.max_attempts ?? 3} />
        <TextField id={`${k}-time`} name="time_limit_minutes" type="number" min={1} max={300} label="Time limit (min, optional)" defaultValue={assessment?.time_limit_minutes ?? ""} />
        <SelectField id={`${k}-status`} name="status" label="Status" defaultValue={assessment?.status ?? "draft"} options={[{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }]} />
      </FormRow>
      <CheckboxField id={`${k}-final`} name="is_final" label="Final assessment" hint="Counts toward course completion and certificate eligibility." defaultChecked={assessment?.is_final ?? false} />
    </div>
  );
}
