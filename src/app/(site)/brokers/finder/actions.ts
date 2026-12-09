"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getAccess } from "@/lib/auth";
import { FINDER_QUESTIONS, type FinderAnswers } from "@/lib/brokers/finder";
import { createClient } from "@/lib/supabase/server";

/**
 * Stores a finished Broker Finder run so the MES team can follow up.
 * Only known question and option ids are kept; anything else in the input is dropped.
 */
export async function saveFinderRun(input: { answers: FinderAnswers; shortlist: { slug: string; score: number | null }[] }): Promise<{ saved: boolean }> {
  const access = await getAccess();
  if (!access) return { saved: false };

  const answers: FinderAnswers = {};
  for (const q of FINDER_QUESTIONS) {
    const allowed = new Set(q.options.map((o) => o.id));
    const picked = Array.isArray(input?.answers?.[q.id]) ? input.answers[q.id].filter((id) => typeof id === "string" && allowed.has(id)) : [];
    if (picked.length === 0) return { saved: false };
    answers[q.id] = q.multi ? picked : picked.slice(0, 1);
  }
  const shortlist = (Array.isArray(input?.shortlist) ? input.shortlist : [])
    .filter((r) => r && typeof r.slug === "string" && /^[a-z0-9][a-z0-9-]{1,59}$/.test(r.slug))
    .slice(0, 20)
    .map((r) => ({ slug: r.slug, score: typeof r.score === "number" ? Math.max(0, Math.min(100, Math.round(r.score))) : null }));

  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.from("broker_finder_runs").insert({ answers, shortlist });
  if (error) {
    console.warn("[brokers] finder run not saved:", error.message);
    return { saved: false };
  }
  return { saved: true };
}
