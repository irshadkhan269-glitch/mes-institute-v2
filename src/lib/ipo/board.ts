import "server-only";
import { cache } from "react";
import * as upstox from "@/lib/integrations/ipo/upstox";
import { createPublicClient } from "@/lib/supabase/server";
import { effectiveStatus, istToday, sortBoard, uniqueById } from "./format";
import { IPO_STATUSES, type Ipo, type IpoBoard } from "./types";

export type BoardResult = {
  configured: boolean;
  /** At least one list loaded. */
  ok: boolean;
  /** Upstream problems, for staff (never shown to visitors verbatim). */
  errors: string[];
  board: IpoBoard;
  hiddenIds: string[];
  fetchedAt: string;
};

const EMPTY: IpoBoard = { open: [], upcoming: [], closed: [], listed: [] };
/** Recently closed / listed IPOs shown on the website. */
export const RECENT_LIMIT = 12;

/** IPO ids staff have hidden from the website and the alert emails (public read, anon client: keeps pages static). */
export const getHiddenIpoIds = cache(async (): Promise<string[]> => {
  const supabase = createPublicClient();
  const { data, error } = await supabase.from("ipo_overrides").select("id").eq("hidden", true);
  if (error) console.error("[ipo] overrides read failed", error.message);
  return (data ?? []).map((r) => r.id);
});

/**
 * All four IPO lists from Upstox, merged and bucketed by status, then sorted. Open and upcoming are decided by the
 * bidding dates (see effectiveStatus), not only by Upstox's status field.
 */
export function getIpoBoard(opts: { includeHidden?: boolean; limitRecent?: boolean } = {}): Promise<BoardResult> {
  return loadBoard(Boolean(opts.includeHidden), opts.limitRecent !== false);
}

// Cached per request, keyed by primitives (React cache compares object arguments by reference).
const loadBoard = cache(async (includeHidden: boolean, limitRecent: boolean): Promise<BoardResult> => {
  const fetchedAt = new Date().toISOString();
  if (!upstox.isConfigured()) {
    return { configured: false, ok: false, errors: ["The Upstox Analytics Token (UPSTOX_ANALYTICS_TOKEN) is not set"], board: EMPTY, hiddenIds: [], fetchedAt };
  }
  const [results, hiddenIds] = await Promise.all([Promise.all(IPO_STATUSES.map((s) => upstox.listIpos(s))), getHiddenIpoIds()]);
  const errors: string[] = [];
  let all: Ipo[] = [];
  results.forEach((r, i) => {
    if (r.ok) all = all.concat(r.data);
    else errors.push(`${IPO_STATUSES[i]}: ${r.message ?? r.reason}`);
  });
  const hidden = new Set(hiddenIds);
  const today = istToday();
  const items = uniqueById(all)
    .filter((i) => includeHidden || !hidden.has(i.id))
    .map((i) => ({ ...i, status: effectiveStatus(i, today) }));
  const board = sortBoard({
    open: items.filter((i) => i.status === "open"),
    upcoming: items.filter((i) => i.status === "upcoming"),
    closed: items.filter((i) => i.status === "closed"),
    listed: items.filter((i) => i.status === "listed"),
  });
  if (limitRecent) {
    board.closed = board.closed.slice(0, RECENT_LIMIT);
    board.listed = board.listed.slice(0, RECENT_LIMIT);
  }
  return { configured: true, ok: results.some((r) => r.ok), errors: [...new Set(errors.map((e) => e.replace(/^\w+: /, "")))], board, hiddenIds, fetchedAt };
});

/** Finds an IPO on the (cached) board, including hidden ones when asked. */
export async function findIpo(id: string, opts: { includeHidden?: boolean } = {}): Promise<Ipo | null> {
  const { board } = await getIpoBoard({ includeHidden: opts.includeHidden, limitRecent: false });
  return [...board.open, ...board.upcoming, ...board.closed, ...board.listed].find((i) => i.id === id) ?? null;
}
