import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

export type Supa = Awaited<ReturnType<typeof createClient>>;
export type CourseRow = Database["public"]["Tables"]["courses"]["Row"];

export type CourseProgress = {
  total_lessons: number;
  completed_lessons: number;
  percent: number;
  final_assessments: number;
  final_assessments_passed: number;
  min_progress: number;
  requires_assessment: boolean;
  requires_challenge?: boolean;
  challenge_days?: number | null;
  challenge_days_logged?: number;
  eligible: boolean;
  certificate_no: string | null;
};

export type MyEnrolment = {
  id: string;
  status: Database["public"]["Enums"]["enrolment_status"];
  cohort_id: string;
  created_at: string;
  cohorts: {
    id: string;
    name: string;
    course_id: string;
    starts_on: string | null;
    ends_on: string | null;
    schedule_note: string | null;
    delivery_mode: Database["public"]["Enums"]["delivery_mode"];
    status: Database["public"]["Enums"]["cohort_status"];
    location: string | null;
  } | null;
};

/** Courses the student can learn: active access grants + active/completed batch enrolments. */
export async function getMyCourseIds(supabase: Supa, uid: string) {
  const now = Date.now();
  const [{ data: access }, { data: enrols }] = await Promise.all([
    supabase.from("course_access").select("course_id, starts_at, ends_at, revoked_at, source").eq("student_id", uid),
    supabase
      .from("enrolments")
      .select("id, status, cohort_id, created_at, cohorts(id, name, course_id, starts_on, ends_on, schedule_note, delivery_mode, status, location)")
      .eq("student_id", uid),
  ]);
  const ids = new Set<string>();
  for (const a of access ?? []) {
    if (!a.revoked_at && new Date(a.starts_at).getTime() <= now && (!a.ends_at || new Date(a.ends_at).getTime() > now)) ids.add(a.course_id);
  }
  const enrolments = (enrols ?? []) as unknown as MyEnrolment[];
  for (const e of enrolments) {
    if ((e.status === "active" || e.status === "completed") && e.cohorts?.course_id) ids.add(e.cohorts.course_id);
  }
  return { ids: [...ids], enrolments, access: access ?? [] };
}

export async function getProgress(supabase: Supa, courseId: string): Promise<CourseProgress | null> {
  const { data, error } = await supabase.rpc("course_progress", { p_course: courseId });
  if (error || !data) return null;
  return data as unknown as CourseProgress;
}

export async function getMyCourses(supabase: Supa, uid: string) {
  const { ids, enrolments, access } = await getMyCourseIds(supabase, uid);
  if (ids.length === 0) return { courses: [] as (CourseRow & { progress: CourseProgress | null })[], enrolments, access };
  const { data } = await supabase.from("courses").select("*").in("id", ids).order("is_flagship", { ascending: false }).order("sort_order");
  const courses = await Promise.all((data ?? []).map(async (c) => ({ ...c, progress: await getProgress(supabase, c.id) })));
  return { courses, enrolments, access };
}

export async function getStudentProfile(supabase: Supa, uid: string) {
  const { data } = await supabase.from("students").select("id, full_name, mobile, email, created_at").eq("id", uid).maybeSingle();
  return data;
}

/** ISO timestamp offset from now (kept out of component bodies so renders stay pure). */
export function isoFromNow(ms = 0) {
  return new Date(Date.now() + ms).toISOString();
}

export function firstName(full: string | null | undefined) {
  return (full ?? "").trim().split(/\s+/)[0] || "there";
}

export function greeting(now = new Date()) {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(now));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
