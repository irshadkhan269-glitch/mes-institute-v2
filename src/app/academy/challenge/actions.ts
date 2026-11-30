"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { rpcErrorMessage } from "@/lib/utils";
import { planError } from "@/lib/challenge";

export type ChallengeResult = { ok: true; message?: string } | { ok: false; error: string };

async function studentClient() {
  const access = await getAccess();
  if (!access || !access.isStudent) return null;
  return { access, supabase: await createClient() };
}

function refresh() {
  revalidatePath("/academy/challenge");
  revalidatePath("/academy");
}

const price = z.number().positive().max(10_000_000_000);
const note = z.string().trim().max(1000, "Keep notes under 1,000 characters.");

const startSchema = z.object({
  courseId: z.uuid(),
  capital: z.number().positive("Capital must be more than zero.").max(1_000_000_000).nullable(),
});

export async function startChallengeAction(input: z.input<typeof startSchema>): Promise<ChallengeResult> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  const p = startSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the capital amount." };
  const { error } = await ctx.supabase.rpc("start_challenge", { p_course: p.data.courseId, p_capital: p.data.capital });
  if (error) return { ok: false, error: rpcErrorMessage(error) };
  refresh();
  return { ok: true, message: "Saved." };
}

const logSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("no_trade"), courseId: z.uuid(), note: note.min(3, "Add a short reason for not trading today.") }),
  z.object({
    kind: z.literal("trade"),
    courseId: z.uuid(),
    instrument: z.string().trim().min(1, "Enter the instrument.").max(40, "Use up to 40 characters for the instrument."),
    side: z.enum(["long", "short"]),
    entry: price,
    stop: price,
    target: price,
    quantity: z.number().int().min(1).max(10_000_000),
    note: note.optional(),
  }),
]);

export async function logChallengeDayAction(input: z.input<typeof logSchema>): Promise<ChallengeResult> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  const p = logSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the highlighted fields." };
  const d = p.data;
  if (d.kind === "trade") {
    const err = planError({ side: d.side, entry: d.entry, stop: d.stop, target: d.target, quantity: d.quantity });
    if (err) return { ok: false, error: err };
  }
  const { data, error } = await ctx.supabase.rpc("log_challenge_day", {
    p_course: d.courseId,
    p_kind: d.kind,
    p_instrument: d.kind === "trade" ? d.instrument : null,
    p_side: d.kind === "trade" ? d.side : null,
    p_entry: d.kind === "trade" ? d.entry : null,
    p_stop: d.kind === "trade" ? d.stop : null,
    p_target: d.kind === "trade" ? d.target : null,
    p_quantity: d.kind === "trade" ? d.quantity : null,
    p_note: d.note?.trim() || null,
  });
  if (error) return { ok: false, error: rpcErrorMessage(error) };
  refresh();
  const res = data as { day_no?: number; completed?: boolean } | null;
  return { ok: true, message: res?.completed ? "Final day logged. Review it to finish your challenge." : `Day ${res?.day_no ?? ""} logged.` };
}

const reviewSchema = z.object({
  entryId: z.uuid(),
  outcome: z.enum(["target_hit", "stop_hit", "manual_exit", "not_triggered"]).nullable(),
  exit: price.nullable(),
  followed: z.boolean(),
  review: note.optional(),
});

export async function recordChallengeReviewAction(input: z.input<typeof reviewSchema>): Promise<ChallengeResult> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  const p = reviewSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the review fields." };
  const { error } = await ctx.supabase.rpc("record_challenge_review", {
    p_entry: p.data.entryId,
    p_outcome: p.data.outcome,
    p_exit: p.data.outcome === "not_triggered" ? null : p.data.exit,
    p_followed: p.data.followed,
    p_review: p.data.review?.trim() || null,
  });
  if (error) return { ok: false, error: rpcErrorMessage(error) };
  refresh();
  return { ok: true, message: "Review saved." };
}

export async function deleteChallengeEntryAction(entryId: string): Promise<ChallengeResult> {
  const ctx = await studentClient();
  if (!ctx) return { ok: false, error: "Please sign in again." };
  if (!z.uuid().safeParse(entryId).success) return { ok: false, error: "Invalid entry." };
  const { error } = await ctx.supabase.rpc("delete_challenge_entry", { p_entry: entryId });
  if (error) return { ok: false, error: rpcErrorMessage(error) };
  refresh();
  return { ok: true, message: "Entry removed. You can log today again." };
}
