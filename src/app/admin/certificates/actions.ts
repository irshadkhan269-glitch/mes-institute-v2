"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ id: f.uuid(), mode: z.enum(["revoke", "reinstate"]), reason: f.optText(300) });

export async function setCertificateStatus(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("certificates.manage");
  const p = parseForm(schema, fd);
  if (!p.data) return fail(p.error);
  if (p.data.mode === "revoke" && !p.data.reason) return fail("A reason is required to revoke a certificate.");
  const supabase = await createClient();
  const update =
    p.data.mode === "revoke"
      ? { status: "revoked" as const, revoked_at: new Date().toISOString(), revoke_reason: p.data.reason }
      : { status: "issued" as const, revoked_at: null, revoke_reason: null };
  const { data, error } = await supabase.from("certificates").update(update).eq("id", p.data.id).select("id");
  if (error) return dbFail(error);
  if (!data?.length) return fail("You don't have permission to change this certificate.");
  revalidatePath("/admin/certificates");
  return ok(p.data.mode === "revoke" ? "Certificate revoked. Public verification now shows it as revoked." : "Certificate reinstated.");
}
