import "server-only";
import { serverEnv } from "@/lib/env.server";
import { invalidInput, notConfigured, providerError, type AdapterResult } from "../types";

export function isConfigured() {
  return Boolean(serverEnv.RESEND_API_KEY && serverEnv.EMAIL_FROM);
}

export async function sendEmail(input: { to: string; subject: string; text: string; html?: string }): Promise<AdapterResult<{ id: string }>> {
  if (!isConfigured()) return notConfigured("Email provider is not configured");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.to)) return invalidInput("Invalid recipient");
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${serverEnv.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: serverEnv.EMAIL_FROM, to: [input.to], subject: input.subject, text: input.text, html: input.html }),
      cache: "no-store",
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok || !body.id) return providerError(body.message ?? `HTTP ${res.status}`);
    return { ok: true, data: { id: body.id } };
  } catch (e) {
    return providerError(e instanceof Error ? e.message : "Network error");
  }
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Sends up to 100 separate emails in one request (Resend batch API). Each recipient gets their own message;
 * nobody sees anyone else's address. Returns the message ids in input order.
 */
export async function sendEmailBatch(
  inputs: { to: string; subject: string; text: string; html?: string }[],
): Promise<AdapterResult<{ ids: string[] }>> {
  if (!isConfigured()) return notConfigured("Email provider is not configured");
  if (inputs.length === 0) return { ok: true, data: { ids: [] } };
  if (inputs.length > 100) return invalidInput("At most 100 emails per batch");
  if (inputs.some((m) => !EMAIL_RE.test(m.to))) return invalidInput("Invalid recipient");
  try {
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${serverEnv.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(inputs.map((m) => ({ from: serverEnv.EMAIL_FROM, to: [m.to], subject: m.subject, text: m.text, html: m.html }))),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await res.json().catch(() => ({}))) as { data?: { id?: string }[]; message?: string };
    const ids = (body.data ?? []).map((d) => d.id ?? "");
    if (!res.ok || ids.length !== inputs.length) return providerError(body.message ?? `HTTP ${res.status}`);
    return { ok: true, data: { ids } };
  } catch (e) {
    return providerError(e instanceof Error ? e.message : "Network error");
  }
}
