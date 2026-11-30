import "server-only";
import { z } from "zod";
import { rpcErrorMessage } from "@/lib/utils";

import type { ActionState } from "./types";
export type { ActionState } from "./types";

export const ok = (message: string): ActionState => ({ ok: true, message, at: Date.now() });
export const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });

/** Maps a Supabase/PostgREST error to a safe admin-facing message. */
export function dbFail(error: { message?: string; hint?: string | null; code?: string } | null, fallback = "Could not save. Please try again.") {
  if (error?.code === "23505") return fail("That value is already in use (must be unique).");
  if (error?.code === "23514") return fail("A value is outside the allowed range.");
  if (error?.code === "23503") return fail("This record is referenced elsewhere or points to a missing record.");
  if (error?.code === "42501" || error?.message?.includes("row-level security")) return fail("You don't have permission to do that.");
  return fail(rpcErrorMessage(error, fallback));
}

/** Converts FormData to a plain object (first value per key; files kept as File). */
export function formObject(fd: FormData) {
  const out: Record<string, FormDataEntryValue> = {};
  for (const [k, v] of fd.entries()) {
    if (k.startsWith("$ACTION")) continue;
    if (!(k in out)) out[k] = v;
  }
  return out;
}

export function parseForm<T extends z.ZodType>(schema: T, fd: FormData): { data: z.infer<T>; error?: undefined } | { data?: undefined; error: string } {
  const res = schema.safeParse(formObject(fd));
  if (res.success) return { data: res.data };
  const issue = res.error.issues[0];
  const field = issue?.path?.join(".");
  return { error: field ? `${humanize(field)}: ${issue.message}` : issue?.message ?? "Invalid input" };
}

function humanize(s: string) {
  return s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

const blankToUndef = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

/** Field helpers (FormData values are strings). */
export const f = {
  text: (max: number, min = 1) => z.string().trim().min(min, `must be at least ${min} characters`).max(max, `must be at most ${max} characters`),
  optText: (max: number) =>
    z.preprocess(blankToUndef, z.string().trim().max(max, `must be at most ${max} characters`).optional()).transform((v) => v ?? null),
  int: (min: number, max: number) => z.coerce.number().int("must be a whole number").min(min, `must be ≥ ${min}`).max(max, `must be ≤ ${max}`),
  optInt: (min: number, max: number) =>
    z.preprocess(blankToUndef, z.coerce.number().int("must be a whole number").min(min, `must be ≥ ${min}`).max(max, `must be ≤ ${max}`).optional()).transform((v) => v ?? null),
  /** Rupees in the form → paise in the DB. */
  optRupees: () =>
    z
      .preprocess(blankToUndef, z.coerce.number().min(0, "must be ≥ 0").max(10_000_000, "is too large").optional())
      .transform((v) => (v == null ? null : Math.round(v * 100))),
  bool: () => z.preprocess((v) => v === "on" || v === "true" || v === "1", z.boolean()),
  uuid: () => z.uuid("is invalid"),
  optUuid: () => z.preprocess(blankToUndef, z.uuid("is invalid").optional()).transform((v) => v ?? null),
  https: () =>
    z
      .preprocess(
        blankToUndef,
        z
          .string()
          .trim()
          .max(500, "is too long")
          .regex(/^https:\/\/\S+$/, "must be a full https:// link")
          .refine((v) => {
            try {
              return new URL(v).protocol === "https:";
            } catch {
              return false;
            }
          }, "must be a valid https:// link")
          .optional(),
      )
      .transform((v) => v ?? null),
  /** IST datetime-local ("2026-12-02T19:00") → ISO timestamptz */
  istDateTime: () =>
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "must be a date and time")
      .transform((v) => new Date(`${v}:00+05:30`).toISOString()),
  optIstDateTime: () =>
    z
      .preprocess(blankToUndef, z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "must be a date and time").optional())
      .transform((v) => (v ? new Date(`${v}:00+05:30`).toISOString() : null)),
  optDate: () => z.preprocess(blankToUndef, z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be a date").optional()).transform((v) => v ?? null),
};
