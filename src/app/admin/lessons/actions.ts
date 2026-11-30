"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/server";

const optProvider = z
  .preprocess((v) => (v === "" ? undefined : v), z.enum(["bunny", "vimeo", "mux", "cloudflare", "youtube_unlisted"]).optional())
  .transform((v) => v ?? null);

function refresh(lessonId?: string) {
  revalidatePath("/admin/lessons");
  if (lessonId) revalidatePath(`/admin/lessons/${lessonId}`);
}

const createSchema = z.object({
  module_id: f.uuid(),
  title: f.text(160, 2),
  summary: f.optText(500),
  status: z.enum(["draft", "published"]),
});

export async function createLesson(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("lessons.manage");
  const p = parseForm(createSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data: mod } = await supabase.from("course_modules").select("course_id").eq("id", p.data.module_id).maybeSingle();
  if (!mod) return fail("Module not found.");
  const { data: last } = await supabase.from("lessons").select("position").eq("module_id", p.data.module_id).order("position", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabase
    .from("lessons")
    .insert({ ...p.data, course_id: mod.course_id, position: (last?.position ?? 0) + 1, created_by: access.userId })
    .select("id")
    .single();
  if (error) return dbFail(error, "Could not create the lesson.");
  refresh();
  redirect(`/admin/lessons/${data.id}?created=1`);
}

const updateSchema = z.object({
  id: f.uuid(),
  module_id: f.uuid(),
  title: f.text(160, 2),
  summary: f.optText(500),
  body: f.optText(20000),
  status: z.enum(["draft", "published"]),
  video_provider: optProvider,
  video_ref: f.optText(300),
  duration_minutes: f.optInt(0, 600),
  is_preview: f.bool(),
});

export async function updateLesson(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("lessons.manage");
  const p = parseForm(updateSchema, fd);
  if (!p.data) return fail(p.error);
  const { id, duration_minutes, ...rest } = p.data;
  if (rest.video_provider && !rest.video_ref) return fail("Video reference: add the provider's video ID, or clear the provider.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lessons")
    .update({ ...rest, video_ref: rest.video_provider ? rest.video_ref : null, duration_seconds: duration_minutes == null ? null : duration_minutes * 60 })
    .eq("id", id)
    .select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to edit this lesson.");
  refresh(id);
  return ok("Lesson saved.");
}

export async function moveLesson(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("lessons.manage");
  const p = parseForm(z.object({ id: f.uuid(), dir: z.enum(["up", "down"]) }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { error } = await supabase.rpc("move_lesson", { p_lesson_id: p.data.id, p_direction: p.data.dir === "up" ? -1 : 1 });
  if (error) return dbFail(error);
  refresh();
  return ok("Reordered.");
}

export async function deleteLesson(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("lessons.manage");
  const p = parseForm(z.object({ id: f.uuid(), course_id: f.uuid() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("lessons").delete().eq("id", p.data.id).select("id");
  if (error) {
    if (error.code === "23503") return fail("Students have progress on this lesson or it has materials. Unpublish it (set to draft) instead.");
    return dbFail(error);
  }
  if (!data?.length) return fail("You don't have permission to delete this lesson.");
  refresh();
  redirect(`/admin/lessons?course=${p.data.course_id}&deleted=1`);
}

/* ─── Materials ───────────────────────────────────────────────────────────── */

const linkSchema = z.object({
  lesson_id: f.uuid(),
  title: f.text(160, 2),
  url: f.https(),
  description: f.optText(1000),
});

export async function addLinkMaterial(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("lessons.manage");
  const p = parseForm(linkSchema, fd);
  if (!p.data) return fail(p.error);
  if (!p.data.url) return fail("Link: an https:// URL is required.");
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons").select("course_id").eq("id", p.data.lesson_id).maybeSingle();
  if (!lesson) return fail("Lesson not found.");
  const { error } = await supabase.from("materials").insert({
    course_id: lesson.course_id,
    lesson_id: p.data.lesson_id,
    kind: "link",
    title: p.data.title,
    url: p.data.url,
    description: p.data.description,
    created_by: access.userId,
  });
  if (error) return dbFail(error, "Could not add the link.");
  refresh(p.data.lesson_id);
  return ok("Link added.");
}

const fileSchema = z.object({
  lesson_id: f.uuid(),
  title: f.text(160, 2),
  storage_path: z.string().max(500).regex(/^courses\/[0-9a-f-]{36}\/lessons\/[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,200}$/, "is invalid"),
  file_name: f.text(200, 1),
  file_size: f.int(0, 2_000_000_000),
  mime_type: f.optText(120),
});

/** Called after the browser uploaded the file to the private `materials` bucket (storage RLS applies). */
export async function registerFileMaterial(_: ActionState, fd: FormData): Promise<ActionState> {
  const access = await requireStaff("lessons.manage");
  const p = parseForm(fileSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons").select("course_id").eq("id", p.data.lesson_id).maybeSingle();
  if (!lesson) return fail("Lesson not found.");
  if (!p.data.storage_path.startsWith(`courses/${lesson.course_id}/lessons/${p.data.lesson_id}/`)) return fail("Upload path does not match this lesson.");
  const { error } = await supabase.from("materials").insert({
    course_id: lesson.course_id,
    lesson_id: p.data.lesson_id,
    kind: "file",
    title: p.data.title,
    storage_path: p.data.storage_path,
    file_name: p.data.file_name,
    file_size: p.data.file_size,
    mime_type: p.data.mime_type,
    created_by: access.userId,
  });
  if (error) {
    await supabase.storage.from("materials").remove([p.data.storage_path]);
    return dbFail(error, "Could not save the file record.");
  }
  refresh(p.data.lesson_id);
  return ok("File uploaded. Only students with access to this lesson can download it.");
}

export async function setMaterialPublished(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("lessons.manage");
  const p = parseForm(z.object({ id: f.uuid(), lesson_id: f.uuid(), published: z.enum(["true", "false"]) }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("materials").update({ is_published: p.data.published === "true" }).eq("id", p.data.id).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to change this material.");
  refresh(p.data.lesson_id);
  return ok("Saved.");
}

export async function deleteMaterial(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("lessons.manage");
  const p = parseForm(z.object({ id: f.uuid(), lesson_id: f.uuid() }), fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("materials").delete().eq("id", p.data.id).select("storage_path");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to delete this material.");
  const path = data[0].storage_path;
  if (path) await supabase.storage.from("materials").remove([path]);
  refresh(p.data.lesson_id);
  return ok("Material removed.");
}
