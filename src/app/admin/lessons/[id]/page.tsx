import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { MaterialUpload } from "@/components/admin/MaterialUpload";
import { AdminPageHeader, CheckboxField, EmptyState, FormRow, Panel, SelectField, StatusBadge, TextAreaField, TextField } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { humanize } from "@/lib/admin/format";
import { param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { addLinkMaterial, deleteLesson, deleteMaterial, registerFileMaterial, setMaterialPublished, updateLesson } from "../actions";

export const metadata = { title: "Edit lesson" };

const PROVIDERS = ["bunny", "vimeo", "mux", "cloudflare", "youtube_unlisted"];

function formatBytes(n: number | null) {
  if (!n) return "";
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function LessonEditPage(props: PageProps<"/admin/lessons/[id]">) {
  await requireStaff("lessons.manage");
  const { id } = await props.params;
  const sp = (await props.searchParams) as SP;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons").select("*, courses(id, title)").eq("id", id).maybeSingle();
  if (!lesson) notFound();
  const [modulesRes, materialsRes, progressRes] = await Promise.all([
    supabase.from("course_modules").select("id, position, title").eq("course_id", lesson.course_id).order("position"),
    supabase.from("materials").select("*").eq("lesson_id", id).order("created_at"),
    supabase.from("lesson_progress").select("completed_at").eq("lesson_id", id),
  ]);
  const progress = progressRes.data ?? [];

  return (
    <>
      <AdminPageHeader
        title={lesson.title}
        description={
          <span className="flex items-center gap-2">
            <StatusBadge status={lesson.status} /> {lesson.courses?.title} · {progress.length} students opened · {progress.filter((p) => p.completed_at).length} completed
          </span>
        }
        back={{ href: `/admin/lessons?course=${lesson.course_id}`, label: "Lessons" }}
      />
      {param(sp, "created") && <Alert tone="success" className="mb-6" title="Lesson created">Add content and a video reference, then publish.</Alert>}

      <Panel title="Lesson">
        <ActionForm action={updateLesson}>
          <input type="hidden" name="id" value={lesson.id} />
          <div className="grid gap-4">
            <FormRow className="lg:grid-cols-3">
              <SelectField id="module_id" name="module_id" label="Module" defaultValue={lesson.module_id} options={(modulesRes.data ?? []).map((m) => ({ value: m.id, label: `${m.position}. ${m.title}` }))} />
              <TextField id="title" name="title" label="Title" defaultValue={lesson.title} required maxLength={160} />
              <SelectField id="status" name="status" label="Status" defaultValue={lesson.status} options={[{ value: "draft", label: "Draft (staff only)" }, { value: "published", label: "Published" }]} />
            </FormRow>
            <TextField id="summary" name="summary" label="Summary" defaultValue={lesson.summary ?? ""} maxLength={500} />
            <TextAreaField id="body" name="body" label="Lesson notes (plain text or Markdown)" defaultValue={lesson.body ?? ""} maxLength={20000} className="[&_textarea]:min-h-64 [&_textarea]:font-mono [&_textarea]:text-[13px]" />
            <FormRow className="lg:grid-cols-3">
              <SelectField id="video_provider" name="video_provider" label="Secure video provider" defaultValue={lesson.video_provider ?? ""} placeholder="No video" options={PROVIDERS.map((p) => ({ value: p, label: humanize(p) }))} />
              <TextField id="video_ref" name="video_ref" label="Provider video ID" defaultValue={lesson.video_ref ?? ""} maxLength={300} hint="The provider's asset ID — never a public share URL." />
              <TextField id="duration_minutes" name="duration_minutes" type="number" min={0} max={600} label="Duration (minutes)" defaultValue={lesson.duration_seconds ? Math.round(lesson.duration_seconds / 60) : ""} />
            </FormRow>
            <CheckboxField id="is_preview" name="is_preview" label="Mark as preview lesson" hint="Preview flag is stored for future public previews; Phase 1 still requires course access to watch." defaultChecked={lesson.is_preview} />
            <div>
              <SubmitButton>Save lesson</SubmitButton>
            </div>
          </div>
        </ActionForm>
        <ActionForm action={deleteLesson} className="mt-4 border-t border-line pt-4">
          <input type="hidden" name="id" value={lesson.id} />
          <input type="hidden" name="course_id" value={lesson.course_id} />
          <SubmitButton variant="danger" size="sm" confirm="Delete this lesson permanently? Lessons with student progress can't be deleted — set them to draft instead.">
            Delete lesson
          </SubmitButton>
        </ActionForm>
      </Panel>

      <Panel title="Materials" description="Authorised downloads: files live in a private bucket and are served to entitled students through short-lived signed links." className="mt-6">
        {materialsRes.data?.length ? (
          <ul className="mb-5 divide-y divide-line rounded-xl border border-line">
            {materialsRes.data.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <span className="min-w-0">
                  <span className="block text-[14px] text-fg">{m.title}</span>
                  <span className="block truncate text-[12px] text-muted">
                    {m.kind === "file" ? `${m.file_name} · ${formatBytes(m.file_size)}` : m.url}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <StatusBadge status={m.is_published ? "published" : "draft"} />
                  <ActionForm action={setMaterialPublished} compact>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="lesson_id" value={lesson.id} />
                    <SubmitButton size="xs" variant="secondary" name="published" value={m.is_published ? "false" : "true"}>
                      {m.is_published ? "Hide" : "Publish"}
                    </SubmitButton>
                  </ActionForm>
                  <ActionForm action={deleteMaterial} compact>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="lesson_id" value={lesson.id} />
                    <SubmitButton size="xs" variant="danger" confirm={`Remove “${m.title}”?`}>
                      Remove
                    </SubmitButton>
                  </ActionForm>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No materials yet" />
        )}
        <div className="mt-5 grid gap-6 border-t border-line pt-5">
          <div>
            <p className="mb-3 text-[13px] font-medium text-fg">Upload a file</p>
            <MaterialUpload courseId={lesson.course_id} lessonId={lesson.id} register={registerFileMaterial} />
          </div>
          <ActionForm action={addLinkMaterial} resetOnSuccess>
            <input type="hidden" name="lesson_id" value={lesson.id} />
            <p className="mb-3 text-[13px] font-medium text-fg">Add a link</p>
            <div className="grid gap-3 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
              <TextField id="link-title" name="title" label="Title" required maxLength={160} />
              <TextField id="link-url" name="url" type="url" label="https:// link" required maxLength={500} pattern="https://.*" />
              <SubmitButton size="sm">Add link</SubmitButton>
            </div>
          </ActionForm>
        </div>
      </Panel>
      <p className="mt-6 text-[12.5px] text-muted">
        Curriculum outline changes appear on the public course page within a few minutes. <Link href={`/admin/courses/${lesson.course_id}#modules`} className="text-brand hover:underline">Edit modules</Link>
      </p>
    </>
  );
}
