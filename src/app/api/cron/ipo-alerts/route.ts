import { timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/env.server";
import { runIpoAlerts } from "@/lib/ipo/run-alerts";

/**
 * Daily IPO alert emails. Called by Vercel Cron (see vercel.json), which sends
 * "Authorization: Bearer <CRON_SECRET>". Fails closed when CRON_SECRET is not set.
 */
export const maxDuration = 300;

function authorized(header: string | null, secret: string) {
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  const secret = serverEnv.CRON_SECRET;
  if (!secret) return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  if (!authorized(request.headers.get("authorization"), secret)) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const summary = await runIpoAlerts({ trigger: "cron" });
  console.info("[ipo-alerts]", JSON.stringify(summary));
  return Response.json(summary, { status: summary.ok ? 200 : 500, headers: { "Cache-Control": "no-store" } });
}
