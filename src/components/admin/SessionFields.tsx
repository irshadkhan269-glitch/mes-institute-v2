import { FormRow, SelectField, TextAreaField, TextField } from "@/components/admin/ui";
import { toIstLocalInput } from "@/lib/admin/format";

type Session = {
  cohort_id: string;
  module_id: string | null;
  title: string;
  starts_at: string;
  duration_minutes: number;
  join_url: string | null;
  location: string | null;
  notes: string | null;
};

export function SessionFields({
  cohorts,
  modules,
  session,
  defaultCohort,
}: {
  cohorts: { id: string; name: string; courses: { title: string } | null }[];
  modules: { id: string; position: number; title: string; courses: { title: string } | null }[];
  session?: Session;
  defaultCohort?: string;
}) {
  const k = session ? "e" : "n";
  return (
    <div className="grid gap-4">
      <FormRow className="lg:grid-cols-3">
        <SelectField id={`${k}-cohort`} name="cohort_id" label="Batch" required defaultValue={session?.cohort_id ?? defaultCohort ?? ""} placeholder="Select batch" options={cohorts.map((c) => ({ value: c.id, label: `${c.name} — ${c.courses?.title ?? ""}` }))} />
        <TextField id={`${k}-title`} name="title" label="Class title" required maxLength={160} defaultValue={session?.title} />
        <SelectField id={`${k}-module`} name="module_id" label="Module (optional)" defaultValue={session?.module_id ?? ""} placeholder="—" options={modules.map((m) => ({ value: m.id, label: `${m.courses?.title ?? ""} · ${m.position}. ${m.title}` }))} />
      </FormRow>
      <FormRow className="lg:grid-cols-3">
        <TextField id={`${k}-starts`} name="starts_at" type="datetime-local" label="Starts (IST)" required defaultValue={toIstLocalInput(session?.starts_at)} />
        <TextField id={`${k}-duration`} name="duration_minutes" type="number" min={10} max={600} label="Duration (minutes)" required defaultValue={session?.duration_minutes ?? 90} />
        <TextField id={`${k}-location`} name="location" label="Location (in-person)" maxLength={200} defaultValue={session?.location ?? ""} />
      </FormRow>
      <TextField id={`${k}-join`} name="join_url" type="url" label="Join link (https)" maxLength={500} defaultValue={session?.join_url ?? ""} hint="From your live classroom provider. Only enrolled students of this batch can see it." />
      <TextAreaField id={`${k}-notes`} name="notes" label="Notes for students (optional)" maxLength={2000} defaultValue={session?.notes ?? ""} />
    </div>
  );
}
