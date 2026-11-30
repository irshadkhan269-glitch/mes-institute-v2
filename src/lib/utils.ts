import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** Formats paise as INR, e.g. 499900 → ₹4,999 */
export function formatPaise(paise: number | null | undefined, currency = "INR") {
  if (paise == null) return "";
  if (currency !== "INR") {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(paise / 100);
  }
  return inr.format(paise / 100);
}

export function formatDate(value: string | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...opts }).format(d);
}

export function formatDateTime(value: string | Date | null | undefined) {
  return formatDate(value, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
}

export function formatDuration(seconds: number | null | undefined) {
  if (!seconds) return "";
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ""}`.trim();
}

export const DELIVERY_LABEL: Record<string, string> = { live: "Live", recorded: "Recorded", hybrid: "Hybrid" };
export const LEVEL_LABEL: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  all_levels: "All levels",
};

/** Maps a Postgres error raised by our RPCs (errcode P0001 + hint) to a user-safe message. */
export function rpcErrorMessage(error: { message?: string; hint?: string | null; code?: string } | null, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;
  if (error.code === "P0001" && error.message) return error.message;
  if (error.code === "42501") return "You don't have access to do that.";
  return fallback;
}

/** Safe internal redirect target: only same-origin relative paths. */
export function safeNext(next: string | null | undefined, fallback = "/academy") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
