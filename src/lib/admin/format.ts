/** Formatting helpers shared by admin server and client components (no server-only imports). */

/** ISO timestamp → value for <input type="datetime-local"> in IST. */
export function toIstLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
}

/** ISO date key (YYYY-MM-DD) in IST, for grouping agenda views. */
export function istDayKey(iso: string) {
  return toIstLocalInput(iso).slice(0, 10);
}

export function humanize(value: string | null | undefined) {
  if (!value) return "—";
  return value.replace(/[_.]/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export function paiseToRupeesInput(paise: number | null | undefined) {
  if (paise == null) return "";
  return String(paise / 100);
}

/** Strips characters that would break a PostgREST `or()` filter. */
export function cleanSearch(q: string | undefined) {
  if (!q) return "";
  return q.replace(/[,()*%\\:"'`]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export function initials(name: string | null | undefined) {
  const n = (name ?? "").trim();
  if (!n) return "?";
  return n
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** Request-time clock for server components (one call per render, never cached). */
export function requestNow() {
  return Date.now();
}
