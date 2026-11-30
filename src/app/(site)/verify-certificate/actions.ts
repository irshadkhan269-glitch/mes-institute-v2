"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createPublicClient } from "@/lib/supabase/server";

export type VerifyResult =
  | { state: "idle" }
  | { state: "error"; message: string }
  | { state: "not_found"; number: string }
  | { state: "found"; valid: boolean; status: string; number: string; studentName: string; courseTitle: string; issuedAt: string };

const schema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^MES-C-[A-Z0-9]{6,20}$/, "Certificate numbers look like MES-C-XXXXXXXXXX");

export async function verifyCertificate(_prev: VerifyResult, formData: FormData): Promise<VerifyResult> {
  const h = await headers();
  const limit = await rateLimit(`verify:${clientIp(h)}`, 20, 10 * 60_000);
  if (!limit.ok) return { state: "error", message: "Too many checks. Please try again in a few minutes." };

  const parsed = schema.safeParse(formData.get("number") ?? "");
  if (!parsed.success) return { state: "error", message: parsed.error.issues[0]?.message ?? "Enter a certificate number" };

  const { data, error } = await createPublicClient().rpc("verify_certificate", { p_no: parsed.data });
  if (error || !data) return { state: "error", message: "We couldn't check that right now. Please try again." };

  const r = data as { valid?: boolean; status?: string; certificate_no?: string; student_name?: string; course_title?: string; issued_at?: string };
  if (r.status === "not_found") return { state: "not_found", number: parsed.data };
  return {
    state: "found",
    valid: Boolean(r.valid),
    status: r.status ?? "unknown",
    number: r.certificate_no ?? parsed.data,
    studentName: r.student_name ?? "",
    courseTitle: r.course_title ?? "",
    issuedAt: r.issued_at ?? "",
  };
}
