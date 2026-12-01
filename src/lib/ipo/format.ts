/** Display helpers for IPO data. Pure and shared by the website, the admin page and the alert emails. */
import type { Ipo, IpoBoard, IpoDetail, IpoStatus, IssueType } from "./types";

/** Today's calendar date in India (YYYY-MM-DD). IPO dates from Upstox are IST dates. */
export function istToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function ymdToDate(ymd: string) {
  return new Date(`${ymd}T12:00:00+05:30`);
}

/** "25 May 2026" */
export function ipoDate(ymd: string | null | undefined, withYear = true): string {
  if (!ymd) return "";
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) }).format(ymdToDate(ymd));
}

/** "Mon, 25 May" */
export function ipoWeekday(ymd: string | null | undefined): string {
  if (!ymd) return "";
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" }).format(ymdToDate(ymd));
}

/** Whole days from a to b (both YYYY-MM-DD). */
export function daysBetween(a: string, b: string): number {
  return Math.round((ymdToDate(b).getTime() - ymdToDate(a).getTime()) / 86_400_000);
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });
export function rupees(n: number | null | undefined): string {
  return n === null || n === undefined ? "" : inr.format(n);
}

export function priceBandLabel(ipo: Pick<Ipo, "priceMin" | "priceMax">): string {
  const { priceMin: lo, priceMax: hi } = ipo;
  if (lo === null && hi === null) return "Not announced";
  if (lo === null || hi === null || lo === hi) return rupees(hi ?? lo);
  return `${rupees(lo)} – ${rupees(hi)}`;
}

export function issueSizeLabel(cr: number | null): string {
  if (cr === null) return "Not announced";
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(cr)} Cr`;
}

export function issueTypeLabel(t: IssueType | null): string {
  return t === "sme" ? "SME" : t === "mainboard" ? "Mainboard" : "";
}

export const STATUS_LABEL: Record<IpoStatus, string> = { open: "Open", upcoming: "Upcoming", closed: "Closed", listed: "Listed" };

/** "1.27×" — only meaningful once bidding has started. */
export function subscriptionLabel(ipo: Pick<Ipo, "status" | "subscription">): string | null {
  if (ipo.status === "upcoming" || ipo.subscription === null) return null;
  return `${ipo.subscription.toFixed(2)}×`;
}

/** Smallest application at the upper end of the price band: minimum quantity × upper price. */
export function minimumAmount(d: Pick<IpoDetail, "minQuantity" | "lotSize" | "priceMax">): number | null {
  const qty = d.minQuantity ?? d.lotSize;
  if (!qty || !d.priceMax) return null;
  return Math.round(qty * d.priceMax * 100) / 100;
}

/** Short, factual timing note for a card: "Closes today", "Opens in 3 days", "Listed 2 Dec". */
export function timingNote(ipo: Ipo, today: string): string | null {
  if (ipo.status === "open" && ipo.biddingEnd) {
    const d = daysBetween(today, ipo.biddingEnd);
    if (d < 0) return `Closed ${ipoDate(ipo.biddingEnd, false)}`;
    if (d === 0) return "Closes today";
    if (d === 1) return "Closes tomorrow";
    return `Closes in ${d} days`;
  }
  if (ipo.status === "upcoming") {
    if (!ipo.biddingStart) return "Dates not announced";
    const d = daysBetween(today, ipo.biddingStart);
    if (d <= 0) return "Opens today";
    if (d === 1) return "Opens tomorrow";
    return `Opens in ${d} days`;
  }
  return null;
}

/**
 * Status by the bidding dates. Upstox can mark an IPO "open" before bidding starts (while its own pre-apply window
 * runs) and update statuses with a delay; the website goes by the published dates instead. Closed and listed are
 * kept as Upstox reports them.
 */
export function effectiveStatus(ipo: Pick<Ipo, "status" | "biddingStart" | "biddingEnd">, today: string): IpoStatus {
  if (ipo.status !== "open" && ipo.status !== "upcoming") return ipo.status;
  if (ipo.biddingStart && today < ipo.biddingStart) return "upcoming";
  if (ipo.biddingEnd && today > ipo.biddingEnd) return "closed";
  if (ipo.biddingStart) return "open";
  return ipo.status;
}

/** Reminders only make sense before bidding ends. */
export function canRemind(ipo: Pick<Ipo, "status" | "biddingEnd">, today: string): boolean {
  if (ipo.status !== "open" && ipo.status !== "upcoming") return false;
  return !ipo.biddingEnd || ipo.biddingEnd >= today;
}

const asc = (a: string | null, b: string | null) => (a ?? "9999-12-31").localeCompare(b ?? "9999-12-31");
const desc = (a: string | null, b: string | null) => (b ?? "0000-01-01").localeCompare(a ?? "0000-01-01");

/** Open: closing soonest first. Upcoming: opening soonest first (undated last). Closed/listed: most recent first. */
export function sortBoard(board: IpoBoard): IpoBoard {
  const byName = (a: Ipo, b: Ipo) => a.name.localeCompare(b.name);
  return {
    open: [...board.open].sort((a, b) => asc(a.biddingEnd, b.biddingEnd) || byName(a, b)),
    upcoming: [...board.upcoming].sort((a, b) => asc(a.biddingStart, b.biddingStart) || byName(a, b)),
    closed: [...board.closed].sort((a, b) => desc(a.biddingEnd, b.biddingEnd) || byName(a, b)),
    listed: [...board.listed].sort((a, b) => desc(a.biddingEnd, b.biddingEnd) || byName(a, b)),
  };
}

/** Removes duplicates (an IPO can appear on two pages while Upstox moves it between statuses). */
export function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
}
