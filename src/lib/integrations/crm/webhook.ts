import "server-only";
import { createHmac } from "node:crypto";
import { serverEnv } from "@/lib/env.server";
import { notConfigured, providerError, type AdapterResult } from "../types";

/** Optional: forward a lead/enquiry to an external CRM in addition to the built-in CRM tables. */
export function isConfigured() {
  return Boolean(serverEnv.CRM_WEBHOOK_URL);
}

export async function forwardLead(lead: Record<string, unknown>): Promise<AdapterResult<{ status: number }>> {
  if (!isConfigured()) return notConfigured();
  const body = JSON.stringify({ type: "lead.created", source: "mesinstitute.com", data: lead, sent_at: new Date().toISOString() });
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (serverEnv.CRM_WEBHOOK_SECRET) {
    headers["X-MES-Signature"] = "sha256=" + createHmac("sha256", serverEnv.CRM_WEBHOOK_SECRET).update(body).digest("hex");
  }
  try {
    const res = await fetch(serverEnv.CRM_WEBHOOK_URL!, { method: "POST", headers, body, cache: "no-store" });
    if (!res.ok) return providerError(`CRM responded ${res.status}`);
    return { ok: true, data: { status: res.status } };
  } catch (e) {
    return providerError(e instanceof Error ? e.message : "Network error");
  }
}
