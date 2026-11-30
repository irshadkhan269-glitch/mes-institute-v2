import { CheckboxField, FormRow, SelectField, TextField } from "@/components/admin/ui";
import { humanize } from "@/lib/admin/format";

type Cohort = {
  course_id: string;
  name: string;
  starts_on: string | null;
  ends_on: string | null;
  delivery_mode: string;
  location: string | null;
  schedule_note: string | null;
  capacity: number | null;
  status: string;
  accepting_requests: boolean;
};

export function CohortFields({ courses, cohort }: { courses: { id: string; title: string }[]; cohort?: Cohort }) {
  const k = cohort ? "e" : "n";
  return (
    <div className="grid gap-4">
      <FormRow className="lg:grid-cols-3">
        <SelectField id={`${k}-course`} name="course_id" label="Course" required defaultValue={cohort?.course_id ?? ""} placeholder="Select course" options={courses.map((c) => ({ value: c.id, label: c.title }))} />
        <TextField id={`${k}-name`} name="name" label="Batch name" required maxLength={120} defaultValue={cohort?.name} placeholder="e.g. January weekday evening" />
        <SelectField id={`${k}-mode`} name="delivery_mode" label="Delivery" defaultValue={cohort?.delivery_mode ?? "online"} options={["online", "in_person", "hybrid"].map((v) => ({ value: v, label: humanize(v) }))} />
      </FormRow>
      <FormRow className="lg:grid-cols-4">
        <TextField id={`${k}-start`} name="starts_on" type="date" label="Starts on" defaultValue={cohort?.starts_on ?? ""} />
        <TextField id={`${k}-end`} name="ends_on" type="date" label="Ends on" defaultValue={cohort?.ends_on ?? ""} />
        <TextField id={`${k}-cap`} name="capacity" type="number" min={1} max={1000} label="Capacity" defaultValue={cohort?.capacity ?? ""} hint="Empty = no limit" />
        <SelectField id={`${k}-status`} name="status" label="Status" defaultValue={cohort?.status ?? "planned"} options={["planned", "open", "in_progress", "completed", "cancelled"].map((v) => ({ value: v, label: humanize(v) }))} />
      </FormRow>
      <FormRow>
        <TextField id={`${k}-schedule`} name="schedule_note" label="Schedule note" maxLength={200} defaultValue={cohort?.schedule_note ?? ""} placeholder="e.g. Mon–Fri · 7–9 pm IST" />
        <TextField id={`${k}-loc`} name="location" label="Location (in-person / hybrid)" maxLength={200} defaultValue={cohort?.location ?? ""} />
      </FormRow>
      <CheckboxField id={`${k}-accept`} name="accepting_requests" label="Accepting seat requests" hint="Shows the batch publicly and lets students request a seat (planned or open batches only)." defaultChecked={cohort?.accepting_requests ?? false} />
    </div>
  );
}
