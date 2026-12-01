"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { dbFail, f, fail, ok, parseForm } from "@/lib/admin/action";
import type { ActionState } from "@/lib/admin/types";
import { IPO_CACHE_TAG } from "@/lib/integrations/ipo/upstox";
import { runIpoAlerts } from "@/lib/ipo/run-alerts";
import { IPO_ID_RE } from "@/lib/ipo/types";
import { createClient } from "@/lib/supabase/server";

function refreshPages(id?: string) {
  revalidatePath("/ipo");
  if (id) revalidatePath(`/ipo/${id}`);
  else revalidatePath("/ipo/[id]", "page");
  revalidatePath("/admin/ipos");
}

/** Drops the 10-minute Upstox cache so the website and this page show fresh data on the next view. */
export async function refreshIpoData(): Promise<ActionState> {
  await requireStaff("ipo.manage");
  updateTag(IPO_CACHE_TAG);
  refreshPages();
  return ok("Fresh data requested from Upstox. The website updates on its next view.");
}

const hideSchema = z.object({
  id: z.string().regex(IPO_ID_RE, "is not a valid IPO id"),
  ipo_name: f.optText(200),
  hidden: f.bool(),
});

export async function setIpoHidden(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff("ipo.manage");
  const p = parseForm(hideSchema, fd);
  if (!p.data) return fail(p.error);
  const supabase = await createClient();
  const { error } = await supabase.from("ipo_overrides").upsert({ id: p.data.id, ipo_name: p.data.ipo_name, hidden: p.data.hidden }, { onConflict: "id" });
  if (error) return dbFail(error);
  refreshPages(p.data.id);
  const name = p.data.ipo_name ?? p.data.id;
  return ok(p.data.hidden ? `${name} is hidden from the website and the alert emails.` : `${name} is shown again.`);
}

/** Runs today's alert job now. Safe to repeat: anyone already emailed today is skipped. */
export async function sendIpoAlertsNow(): Promise<ActionState> {
  const access = await requireStaff("ipo.manage");
  const summary = await runIpoAlerts({ trigger: "manual", startedBy: access.userId });
  revalidatePath("/admin/ipos");
  return summary.ok ? ok(summary.message) : fail(summary.message);
}
