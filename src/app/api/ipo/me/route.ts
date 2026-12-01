import { getAccess } from "@/lib/auth";
import { getFlags } from "@/lib/admin/context";
import type { IpoMe } from "@/lib/ipo/me";
import { createClient } from "@/lib/supabase/server";

/**
 * The signed-in visitor's IPO alert settings. Kept out of the IPO pages themselves so those pages stay static
 * (cached for everyone) while this small per-person request fills in the alert controls.
 */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const [access, flags] = await Promise.all([getAccess(), getFlags()]);
  const alertsEnabled = flags["ipo.email_alerts"] !== false;
  if (!access) return Response.json({ signedIn: false, alertsEnabled } satisfies IpoMe, { headers });

  const supabase = await createClient();
  const [{ data: sub }, { data: watched }] = await Promise.all([
    supabase.from("ipo_alert_subscriptions").select("enabled, include_sme").eq("user_id", access.userId).maybeSingle(),
    supabase.from("ipo_watchlist").select("ipo_id, ipo_name").eq("user_id", access.userId).order("created_at", { ascending: false }),
  ]);
  const body: IpoMe = {
    signedIn: true,
    alertsEnabled,
    email: access.email,
    emailConfirmed: access.emailConfirmed,
    daily: sub ? { enabled: sub.enabled, includeSme: sub.include_sme } : null,
    watched: (watched ?? []).map((w) => ({ ipoId: w.ipo_id, ipoName: w.ipo_name })),
  };
  return Response.json(body, { headers });
}
