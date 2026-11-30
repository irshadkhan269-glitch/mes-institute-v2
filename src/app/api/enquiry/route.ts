import { after, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { enquirySchema } from "@/components/public/enquiry-schema";
import { publicEnv } from "@/lib/env";
import * as crm from "@/lib/integrations/crm/webhook";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createPublicClient } from "@/lib/supabase/server";
import { rpcErrorMessage } from "@/lib/utils";

/**
 * Website enquiry → built-in CRM (public.leads via the submit_enquiry RPC).
 * Defences: same-origin check, per-IP rate limit, zod validation, honeypot, consent required,
 * plus a per-contact limit inside the database function.
 * Forwarding to an external CRM, when configured, is handled by the CRM integration adapter.
 */

const bodySchema = z.object({
  source: z.string().max(120).optional(),
  attribution: z.record(z.string(), z.unknown()).optional(),
});

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "referrer"] as const;

function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const o = new URL(origin).host;
    const allowed = new Set([new URL(publicEnv.NEXT_PUBLIC_SITE_URL).host, req.headers.get("host") ?? ""]);
    return allowed.has(o);
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ ok: false, error: "Invalid origin" }, { status: 403 });
  }

  const limit = await rateLimit(`enquiry:${clientIp(req.headers)}`, 5, 10 * 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: "Too many enquiries from this connection. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  if (!raw || typeof raw !== "object") {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  // Honeypot: pretend success, store nothing.
  const honeypot = (raw as Record<string, unknown>).company;
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    return NextResponse.json({ ok: true, reference: null });
  }

  const parsed = enquirySchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { ok: false, error: first?.message ?? "Please check the form", field: first?.path?.[0] ?? null },
      { status: 400 },
    );
  }
  const meta = bodySchema.safeParse(raw);
  const d = parsed.data;

  const attribution: Record<string, string> = {};
  const rawAttr = meta.success ? meta.data.attribution ?? {} : {};
  for (const k of UTM_KEYS) {
    const v = rawAttr[k];
    if (typeof v === "string" && v.trim()) attribution[k] = v.trim().slice(0, 200);
  }
  if (d.course) attribution.course = d.course.slice(0, 60);
  const source = meta.success && meta.data.source?.startsWith("/") ? meta.data.source.slice(0, 120) : "/contact";

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("submit_enquiry", {
    p_full_name: d.fullName,
    p_mobile: d.mobile,
    p_email: d.email,
    p_interest: d.interest,
    p_experience: d.experience,
    p_message: d.message,
    p_consent: d.consent,
    p_source: source,
    p_attribution: attribution,
  });

  if (error) {
    const status = error.code === "P0001" ? (error.hint === "rate_limited" ? 429 : 400) : 500;
    if (status === 500) console.error("[enquiry] submit failed", error.code, error.message);
    return NextResponse.json({ ok: false, error: rpcErrorMessage(error) }, { status });
  }

  // Optional external CRM forwarding (the built-in CRM already has the lead). Runs after the
  // response is sent, so a slow or failing CRM never affects the visitor.
  if (crm.isConfigured()) {
    after(async () => {
      const res = await crm.forwardLead({
        reference: data,
        full_name: d.fullName,
        mobile: d.mobile ?? null,
        email: d.email ?? null,
        interest: d.interest,
        experience: d.experience ?? null,
        message: d.message ?? "",
        source,
        attribution,
        consent: true,
      });
      if (!res.ok) console.error("[enquiry] CRM forwarding failed", res.reason);
    });
  }

  return NextResponse.json({ ok: true, reference: data });
}

export function GET() {
  return NextResponse.json({ ok: false, error: "Method not allowed" }, { status: 405, headers: { Allow: "POST" } });
}
