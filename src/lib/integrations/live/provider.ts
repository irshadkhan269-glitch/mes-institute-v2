/** Live classroom provider helpers (no API calls: join links are stored per session by staff). */
export type LiveProvider = "zoom" | "google_meet" | "custom";

export function detectProvider(url: string): LiveProvider | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase();
    if (host === "zoom.us" || host.endsWith(".zoom.us")) return "zoom";
    if (host === "meet.google.com") return "google_meet";
    return "custom";
  } catch {
    return null;
  }
}

/** Only https links are ever shown to students. */
export function normaliseJoinUrl(url: string | null | undefined): { url: string; provider: LiveProvider } | null {
  if (!url) return null;
  const trimmed = url.trim();
  const provider = detectProvider(trimmed);
  if (!provider) return null;
  return { url: new URL(trimmed).toString(), provider };
}

export const PROVIDER_LABEL: Record<LiveProvider, string> = { zoom: "Zoom", google_meet: "Google Meet", custom: "Live classroom" };

/** Join window: opens 15 minutes before start, closes 15 minutes after the scheduled end. */
export function joinWindow(startsAt: string | Date, durationMinutes: number, now: Date = new Date()) {
  const start = new Date(startsAt).getTime();
  const opens = start - 15 * 60_000;
  const closes = start + (durationMinutes + 15) * 60_000;
  const t = now.getTime();
  return {
    opensAt: new Date(opens),
    closesAt: new Date(closes),
    state: t < opens ? ("upcoming" as const) : t > closes ? ("ended" as const) : ("open" as const),
  };
}
