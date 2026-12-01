import "server-only";
/**
 * Upstox IPO API adapter (GET /v2/ipos, GET /v2/ipos/{id}). READ-ONLY: it uses the Upstox Analytics Token, which
 * Upstox limits to GET requests and which cannot place orders or IPO applications. The site never calls Upstox's
 * IPO application endpoints.
 *
 * Responses are cached in the Next.js data cache for 10 minutes (tag "upstox-ipos"), so visitors never reach
 * Upstox directly and a burst of page views costs at most a few upstream calls.
 */
import { serverEnv } from "@/lib/env.server";
import { uniqueById } from "@/lib/ipo/format";
import { IPO_ID_RE, type Ipo, type IpoDetail, type IpoStatus } from "@/lib/ipo/types";
import { parseIpoDetail, parseIpoList, upstoxErrorMessage, type ParsedIpoList } from "@/lib/ipo/upstox-parse";
import { invalidInput, notConfigured, providerError, type AdapterResult } from "../types";

export const IPO_CACHE_TAG = "upstox-ipos";
export const IPO_REVALIDATE_SECONDS = 600;
const RECORDS_PER_PAGE = 30; // Upstox maximum

export function isConfigured() {
  return Boolean(serverEnv.UPSTOX_ANALYTICS_TOKEN);
}

function apiBase() {
  const override = serverEnv.UPSTOX_API_BASE;
  if (override && process.env.NODE_ENV !== "production") return override.replace(/\/+$/, "");
  return "https://api.upstox.com";
}

export type FetchMode = { fresh?: boolean };

async function getJson(path: string, mode: FetchMode): Promise<AdapterResult<unknown>> {
  if (!isConfigured()) return notConfigured("The Upstox Analytics Token (UPSTOX_ANALYTICS_TOKEN) is not set");
  let res: Response;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${serverEnv.UPSTOX_ANALYTICS_TOKEN}` },
      ...(mode.fresh ? { cache: "no-store" as const } : { next: { revalidate: IPO_REVALIDATE_SECONDS, tags: [IPO_CACHE_TAG] } }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (e) {
    return providerError(e instanceof Error && e.name === "TimeoutError" ? "Upstox did not respond within 10 seconds" : "Could not reach Upstox");
  }
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = upstoxErrorMessage(body);
    if (res.status === 401 || res.status === 403) {
      return providerError(`Upstox rejected the token (HTTP ${res.status}${msg ? `, ${msg}` : ""}). It may have expired or been revoked: generate a new Analytics Token.`);
    }
    if (res.status === 404 || msg?.startsWith("UDAPI100500")) return invalidInput("IPO not found");
    if (res.status === 429) return providerError("Upstox rate limit reached; try again in a minute");
    return providerError(`Upstox returned HTTP ${res.status}${msg ? ` (${msg})` : ""}`);
  }
  return { ok: true, data: body };
}

async function getPage(status: IpoStatus, page: number, mode: FetchMode): Promise<AdapterResult<ParsedIpoList>> {
  const qs = new URLSearchParams({ status, page_number: String(page), records: String(RECORDS_PER_PAGE) });
  const r = await getJson(`/v2/ipos?${qs}`, mode);
  if (!r.ok) return r;
  const parsed = parseIpoList(r.data);
  return parsed ? { ok: true, data: parsed } : providerError("Upstox sent an IPO list in an unexpected format");
}

/**
 * IPOs with one status. Open and upcoming lists are short, so up to 4 pages are read. Closed and listed lists
 * can run to hundreds; Upstox does not document their order, so the first and the last page are read and the
 * caller sorts by date.
 */
export async function listIpos(status: IpoStatus, mode: FetchMode = {}): Promise<AdapterResult<Ipo[]>> {
  const first = await getPage(status, 1, mode);
  if (!first.ok) return first;
  let items = first.data.items;
  const total = first.data.totalPages;
  if (total > 1) {
    const more = status === "open" || status === "upcoming" ? Array.from({ length: Math.min(total, 4) - 1 }, (_, i) => i + 2) : [total];
    const pages = await Promise.all(more.map((p) => getPage(status, p, mode)));
    for (const p of pages) if (p.ok) items = items.concat(p.data.items);
  }
  return { ok: true, data: uniqueById(items) };
}

export async function getIpo(id: string, mode: FetchMode = {}): Promise<AdapterResult<IpoDetail>> {
  if (!IPO_ID_RE.test(id)) return invalidInput("Invalid IPO id");
  const r = await getJson(`/v2/ipos/${encodeURIComponent(id)}`, mode);
  if (!r.ok) return r;
  const detail = parseIpoDetail(r.data);
  return detail ? { ok: true, data: detail } : providerError("Upstox sent IPO details in an unexpected format");
}
