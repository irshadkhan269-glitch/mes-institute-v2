import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, Disclosure, EmptyState, FilterBar, FilterSelect, FormRow, Panel, SelectField, StatusBadge, TextField } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { humanize } from "@/lib/admin/format";
import { param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDuration } from "@/lib/utils";
import { createLesson, moveLesson } from "./actions";

export const metadata = { title: "Lessons" };

export default async function LessonsAdminPage(props: PageProps<"/admin/lessons">) {
  await requireStaff("lessons.manage");
  const sp = (await props.searchParams) as SP;
  const supabase = await createClient();
  const { data: courses } = await supabase.from("courses").select("id, title, status").order("sort_order");
  const courseId = param(sp, "course") ?? courses?.[0]?.id;
  const course = courses?.find((c) => c.id === courseId);

  const [modulesRes, lessonsRes, materialsRes] = course
    ? await Promise.all([
        supabase.from("course_modules").select("id, position, title").eq("course_id", course.id).order("position"),
        supabase.from("lessons").select("id, module_id, position, title, status, video_provider, duration_seconds, is_preview").eq("course_id", course.id).order("position"),
        supabase.from("materials").select("lesson_id").eq("course_id", course.id).not("lesson_id", "is", null),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const modules = modulesRes.data ?? [];
  const lessons = lessonsRes.data ?? [];
  const materialCount = (id: string) => (materialsRes.data ?? []).filter((m) => m.lesson_id === id).length;
  const moduleFilter = param(sp, "module");
  const shownModules = moduleFilter ? modules.filter((m) => m.id === moduleFilter) : modules;

  return (
    <>
      <AdminPageHeader title="Lessons" description="Recorded lesson structure: lesson text, secure video references and downloadable materials. Students only see published lessons in courses they can access." />
      {param(sp, "deleted") && <Alert tone="success" className="mb-4" title="Lesson deleted" />}

      {!courses?.length ? (
        <EmptyState title="Create a course first" action={<Link href="/admin/courses" className="text-brand hover:underline">Go to Courses</Link>} />
      ) : (
        <>
          <FilterBar action="/admin/lessons">
            <FilterSelect name="course" label="Course" value={course?.id} options={courses.map((c) => ({ value: c.id, label: `${c.title}${c.status !== "published" ? ` (${c.status})` : ""}` }))} />
            {modules.length > 0 && <FilterSelect name="module" label="Module" value={moduleFilter} options={modules.map((m) => ({ value: m.id, label: `${m.position}. ${m.title}` }))} />}
          </FilterBar>

          {course && modules.length > 0 && (
            <Disclosure summary="Add a lesson">
              <ActionForm action={createLesson}>
                <div className="grid gap-4">
                  <FormRow className="lg:grid-cols-3">
                    <SelectField id="l-module" name="module_id" label="Module" required defaultValue={moduleFilter ?? ""} placeholder="Select module" options={modules.map((m) => ({ value: m.id, label: `${m.position}. ${m.title}` }))} />
                    <TextField id="l-title" name="title" label="Lesson title" required maxLength={160} />
                    <SelectField id="l-status" name="status" label="Status" defaultValue="draft" options={[{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }]} />
                  </FormRow>
                  <TextField id="l-summary" name="summary" label="Summary (optional)" maxLength={500} />
                  <div>
                    <SubmitButton>Create lesson</SubmitButton>
                  </div>
                </div>
              </ActionForm>
            </Disclosure>
          )}

          {!modules.length ? (
            <EmptyState title="This course has no modules yet" action={course && <Link href={`/admin/courses/${course.id}#modules`} className="text-brand hover:underline">Add modules</Link>} />
          ) : (
            <div className="space-y-5">
              {shownModules.map((m) => {
                const list = lessons.filter((l) => l.module_id === m.id);
                return (
                  <Panel key={m.id} title={`${String(m.position).padStart(2, "0")} · ${m.title}`} description={`${list.length} lessons`} bodyClassName="p-0">
                    {list.length ? (
                      <ul className="divide-y divide-line">
                        {list.map((l, i) => (
                          <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                            <span className="flex min-w-0 items-center gap-3">
                              <span className="mono w-6 text-[12px] text-muted">{l.position}</span>
                              <span className="min-w-0">
                                <Link href={`/admin/lessons/${l.id}`} className="block truncate text-[14px] text-fg hover:text-brand">
                                  {l.title}
                                </Link>
                                <span className="block text-[12px] text-muted">
                                  {l.video_provider ? `Video · ${humanize(l.video_provider)}` : "No video"}
                                  {l.duration_seconds ? ` · ${formatDuration(l.duration_seconds)}` : ""} · {materialCount(l.id)} materials
                                  {l.is_preview ? " · Free preview" : ""}
                                </span>
                              </span>
                            </span>
                            <span className="flex items-center gap-2">
                              <StatusBadge status={l.status} />
                              <ActionForm action={moveLesson} compact>
                                <input type="hidden" name="id" value={l.id} />
                                <div className="flex gap-1">
                                  <SubmitButton size="xs" variant="ghost" name="dir" value="up" disabled={i === 0} title="Move up">
                                    <ArrowUp className="size-3.5" aria-hidden />
                                    <span className="sr-only">Move up</span>
                                  </SubmitButton>
                                  <SubmitButton size="xs" variant="ghost" name="dir" value="down" disabled={i === list.length - 1} title="Move down">
                                    <ArrowDown className="size-3.5" aria-hidden />
                                    <span className="sr-only">Move down</span>
                                  </SubmitButton>
                                </div>
                              </ActionForm>
                              <Link href={`/admin/lessons/${l.id}`} className="inline-flex h-7 items-center rounded-full border border-line-strong px-2.5 text-[12px] text-fg hover:border-ink/30">
                                Edit
                              </Link>
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="px-5 py-4 text-[13px] text-muted">No lessons in this module yet.</p>
                    )}
                  </Panel>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );
}
