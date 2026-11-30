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
