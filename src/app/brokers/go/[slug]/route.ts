import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getBroker } from "@/lib/data/brokers";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * "Open Demat": requires a signed-in account, records the tap for the MES team to follow up, then forwards
 * to the broker's own site or app. A tap is not proof that an account was opened.
 */
export async function GET(_request: Request, { params }: RouteContext<"/brokers/go/[slug]">) {
  const { slug } = await params;
  const site = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const broker = await getBroker(slug);
  if (!broker) return NextResponse.redirect(`${site}/brokers`, 302);

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    const next = encodeURIComponent(`/brokers/go/${broker.slug}`);
    return NextResponse.redirect(`${site}/login?next=${next}`, 302);
  }

  // broker.id is null only while the broker tables have not been created yet (draft list): nothing to record then.
  if (broker.id) {
    const { error } = await (supabase as unknown as SupabaseClient).from("broker_taps").insert({ broker_id: broker.id });
    if (error) console.warn("[brokers] tap not recorded:", error.message);
  } else {
    console.warn("[brokers] tap not recorded: broker tables are not set up yet");
  }

  const response = NextResponse.redirect(broker.demat_url, 302);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
