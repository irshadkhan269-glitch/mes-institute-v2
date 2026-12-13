import "server-only";
/**
 * Price strip at the top of the public site. READ-ONLY: last traded price and day change for a fixed list of
 * indices and large NSE stocks, read from the Upstox market quote API with the same Analytics Token the IPO
 * pages use (that token can only read data; it cannot place orders).
 *
 * Responses are cached for a minute, so visitors never reach Upstox directly. For information and education
 * only. When the token is missing or Upstox does not answer, the list is empty and the strip is not shown.
 */
import { serverEnv } from "@/lib/env.server";

export type TickerItem = { symbol: string; price: number; changePct: number };

export const TICKER_REVALIDATE_SECONDS = 60;

/** What the strip shows, in order. Key = Upstox instrument key; value = the name shown. */
const INSTRUMENTS: Record<string, string> = {
  "NSE_INDEX|Nifty 50": "NIFTY 50",
  "BSE_INDEX|SENSEX": "SENSEX",
  "NSE_INDEX|Nifty Bank": "BANK NIFTY",
  "NSE_EQ|INE002A01018": "RELIANCE",
  "NSE_EQ|INE040A01034": "HDFCBANK",
  "NSE_EQ|INE467B01029": "TCS",
  "NSE_EQ|INE009A01021": "INFY",
  "NSE_EQ|INE090A01021": "ICICIBANK",
  "NSE_EQ|INE062A01020": "SBIN",
  "NSE_EQ|INE154A01025": "ITC",
  "NSE_EQ|INE397D01024": "BHARTIARTL",
  "NSE_EQ|INE018A01030": "LT",
  "NSE_EQ|INE238A01034": "AXISBANK",
  "NSE_EQ|INE237A01028": "KOTAKBANK",
  "NSE_EQ|INE030A01027": "HINDUNILVR",
  "NSE_EQ|INE585B01010": "MARUTI",
  "NSE_EQ|INE044A01036": "SUNPHARMA",
  "NSE_EQ|INE081A01020": "TATASTEEL",
  "NSE_EQ|INE075A01022": "WIPRO",
  "NSE_EQ|INE860A01027": "HCLTECH",
  "NSE_EQ|INE733E01010": "NTPC",
  "NSE_EQ|INE213A01029": "ONGC",
  "NSE_EQ|INE280A01028": "TITAN",
  "NSE_EQ|INE021A01026": "ASIANPAINT",
  "NSE_EQ|INE101A01026": "M&M",
  "NSE_EQ|INE481G01011": "ULTRACEMCO",
  "NSE_EQ|INE752E01010": "POWERGRID",
  "NSE_EQ|INE522F01014": "COALINDIA",
};

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Turns the Upstox reply into strip items, keeping our order and dropping anything incomplete. */
export function parseQuotes(body: unknown): TickerItem[] {
  const data = (body as { data?: unknown } | null)?.data;
  if (!data || typeof data !== "object") return [];
  const byKey = new Map<string, TickerItem>();
  for (const raw of Object.values(data as Record<string, unknown>)) {
    if (!raw || typeof raw !== "object") continue;
    const q = raw as { instrument_token?: unknown; last_price?: unknown; net_change?: unknown; ohlc?: { close?: unknown } | null };
    const key = typeof q.instrument_token === "string" ? q.instrument_token : "";
    const symbol = INSTRUMENTS[key];
    const price = num(q.last_price);
    if (!symbol || price === null || price <= 0) continue;
    const change = num(q.net_change);
    const close = num(q.ohlc?.close);
    // Previous close: from the day change when given, otherwise the reported close.
    const prev = change !== null ? price - change : close;
    if (prev === null || prev <= 0) continue;
    byKey.set(key, { symbol, price, changePct: ((price - prev) / prev) * 100 });
  }
  return Object.keys(INSTRUMENTS).flatMap((k) => byKey.get(k) ?? []);
}

export async function getTickerItems(): Promise<TickerItem[]> {
  const token = serverEnv.UPSTOX_ANALYTICS_TOKEN;
  if (!token) return [];
  const qs = new URLSearchParams({ instrument_key: Object.keys(INSTRUMENTS).join(",") });
  try {
    const res = await fetch(`https://api.upstox.com/v2/market-quote/quotes?${qs}`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      next: { revalidate: TICKER_REVALIDATE_SECONDS, tags: ["market-ticker"] },
      signal: AbortSignal.timeout(6_000),
    });
    if (!res.ok) {
      console.warn("[ticker] Upstox quotes returned HTTP", res.status);
      return [];
    }
    return parseQuotes(await res.json().catch(() => null));
  } catch (e) {
    console.warn("[ticker] quotes not loaded:", e instanceof Error ? e.name : "error");
    return [];
  }
}
