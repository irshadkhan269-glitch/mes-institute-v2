import "server-only";
import { publicEnv } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

function isSupabaseConfigured(): boolean {
  const url = publicEnv.NEXT_PUBLIC_SUPABASE_URL;
  const key = publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return (
    !url.includes("placeholder-project.supabase.co") &&
    !url.includes("your-project-ref.supabase.co") &&
    !key.startsWith("sb_publishable_placeholder") &&
    key !== "sb_publishable_xxx"
  );
}

type Tables = Database["public"]["Tables"];
export type Course = Tables["courses"]["Row"];
export type Pricing = Tables["course_pricing"]["Row"];
export type EligibilityRule = Tables["course_eligibility_rules"]["Row"];
export type Cohort = Tables["cohorts"]["Row"];

export type CatalogueCourse = Course & {
  course_pricing: Pricing[];
  course_eligibility_rules: EligibilityRule[];
  course_modules: { id: string }[];
};

export type OutlineModule = {
  id: string;
  position: number;
  title: string;
  summary: string | null;
  lessons: { position: number; title: string; duration_seconds: number | null; is_preview: boolean }[];
};

/** Published courses with active pricing and disclosed eligibility (public, anon RLS). */
export async function listCourses(): Promise<CatalogueCourse[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("courses")
    .select("*, course_pricing(*), course_eligibility_rules(*), course_modules(id)")
    .eq("status", "published")
    .order("is_flagship", { ascending: false })
    .order("sort_order", { ascending: true });
  if (error) {
    console.warn("[catalogue] listCourses failed", error.message);
    return [];
  }
  return (data ?? []) as CatalogueCourse[];
}

export async function getCourseBySlug(slug: string): Promise<CatalogueCourse | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("courses")
    .select("*, course_pricing(*), course_eligibility_rules(*), course_modules(id)")
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    console.warn("[catalogue] getCourseBySlug failed", error.message);
    return null;
  }
  return data as CatalogueCourse | null;
}

/** Module + lesson titles only (never lesson bodies or video references). */
export async function getCourseOutline(courseId: string): Promise<OutlineModule[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("course_outline", { p_course: courseId });
  if (error || !data) {
    if (error) console.warn("[catalogue] outline failed", error.message);
    return [];
  }
  const modules = new Map<string, OutlineModule>();
  for (const row of data) {
    if (!modules.has(row.module_id)) {
      modules.set(row.module_id, {
        id: row.module_id,
        position: row.module_position,
        title: row.module_title,
        summary: row.module_summary,
        lessons: [],
      });
    }
    if (row.lesson_title) {
      modules.get(row.module_id)!.lessons.push({
        position: row.lesson_position,
        title: row.lesson_title,
        duration_seconds: row.duration_seconds,
        is_preview: row.is_preview,
      });
    }
  }
  return [...modules.values()].sort((a, b) => a.position - b.position);
}

/** Batches currently taking seat requests (public). */
export async function listOpenCohorts(courseId?: string): Promise<Cohort[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = createPublicClient();
  let q = supabase
    .from("cohorts")
    .select("*")
    .eq("accepting_requests", true)
    .in("status", ["planned", "open"])
    .order("starts_on", { ascending: true });
  if (courseId) q = q.eq("course_id", courseId);
  const { data, error } = await q;
  if (error) {
    console.warn("[catalogue] cohorts failed", error.message);
    return [];
  }
  return data ?? [];
}

export async function getFeatureFlags(): Promise<Record<string, boolean>> {
  if (!isSupabaseConfigured()) return {};
  const supabase = createPublicClient();
  const { data } = await supabase.from("feature_flags").select("key, enabled");
  return Object.fromEntries((data ?? []).map((f) => [f.key, f.enabled]));
}

/** Returns the active price to show for a course, preferring one-time, then free. */
export function primaryPricing(pricing: Pricing[]): Pricing | null {
  const now = Date.now();
  const active = pricing.filter(
    (p) =>
      p.is_active &&
      (!p.valid_from || new Date(p.valid_from).getTime() <= now) &&
      (!p.valid_until || new Date(p.valid_until).getTime() > now),
  );
  return (
    active.find((p) => p.model === "one_time") ??
    active.find((p) => p.model === "free") ??
    active.find((p) => p.model === "eligibility") ??
    active.find((p) => p.model === "subscription") ??
    null
  );
}
