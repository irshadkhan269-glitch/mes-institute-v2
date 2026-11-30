import "server-only";
import { serverEnv } from "@/lib/env.server";
import { invalidInput, notConfigured, providerError, type AdapterResult } from "../types";

/** Transactional SMS notifications via MSG91 Flow API (DLT-approved template required in India). */
export function isConfigured() {
  return Boolean(serverEnv.MSG91_AUTH_KEY && serverEnv.MSG91_TEMPLATE_ID);
}

export function toMsisdn(mobile: string) {
  const digits = mobile.replace(/\D/g, "");
  if (digits.length === 10) return "91" + digits;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return null;
}

export async function sendSms(input: { mobile: string; variables: Record<string, string> }): Promise<AdapterResult<{ requestId: string }>> {
  if (!isConfigured()) return notConfigured("SMS provider is not configured");
  const msisdn = toMsisdn(input.mobile);
  if (!msisdn) return invalidInput("Invalid Indian mobile number");
  try {
    const res = await fetch("https://control.msg91.com/api/v5/flow/", {
      method: "POST",
      headers: { authkey: serverEnv.MSG91_AUTH_KEY!, "Content-Type": "application/json" },
      body: JSON.stringify({ template_id: serverEnv.MSG91_TEMPLATE_ID, short_url: "0", recipients: [{ mobiles: msisdn, ...input.variables }] }),
      cache: "no-store",
    });
    const body = (await res.json().catch(() => ({}))) as { type?: string; message?: string };
    if (!res.ok || body.type === "error") return providerError(body.message ?? `HTTP ${res.status}`);
    return { ok: true, data: { requestId: body.message ?? "" } };
  } catch (e) {
    return providerError(e instanceof Error ? e.message : "Network error");
  }
}
