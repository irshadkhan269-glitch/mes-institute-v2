import { NextResponse } from "next/server";
import { getTickerItems, TICKER_REVALIDATE_SECONDS } from "@/lib/integrations/market-ticker";

/** Latest prices for the strip at the top of the site. Cached for a minute at the edge and in the browser. */
export async function GET() {
  const items = await getTickerItems();
  return NextResponse.json(
    { items },
    { headers: { "Cache-Control": `public, max-age=30, s-maxage=${TICKER_REVALIDATE_SECONDS}, stale-while-revalidate=120` } },
  );
}
