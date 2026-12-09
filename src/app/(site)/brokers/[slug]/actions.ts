"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getAccess } from "@/lib/auth";
import { getBroker } from "@/lib/data/brokers";
import { createClient } from "@/lib/supabase/server";

export type ReviewResult = { ok: true } | { ok: false; reason: "login" | "invalid" | "unavailable"; message: string };

/** Saves a visitor's review as "pending". It appears on the site only after the MES team approves it. */
export async function submitBrokerReview(input: { slug: string; rating: number; name: string; body: string }): Promise<ReviewResult> {
  const access = await getAccess();
  if (!access) return { ok: false, reason: "login", message: "Please log in to write a review." };

  const rating = Math.round(Number(input?.rating));
  const name = String(input?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  const body = String(input?.body ?? "").trim().slice(0, 1500);
  if (!(rating >= 1 && rating <= 5)) return { ok: false, reason: "invalid", message: "Choose a rating from 1 to 5." };
  if (name.length < 2) return { ok: false, reason: "invalid", message: "Enter the name to show with your review." };
  if (body.length < 20) return { ok: false, reason: "invalid", message: "Write at least a couple of sentences about your experience." };

  const broker = await getBroker(String(input?.slug ?? ""));
  if (!broker?.id) return { ok: false, reason: "unavailable", message: "Reviews are not open yet. Please try again later." };

  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.from("broker_reviews").insert({ broker_id: broker.id, rating, display_name: name, body });
  if (error) {
    console.warn("[brokers] review not saved:", error.message);
    return { ok: false, reason: "unavailable", message: "We could not save your review. Please try again later." };
  }
  return { ok: true };
}
