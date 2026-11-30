/** Shared by the narration script's providers. Pure, so it can be unit-tested. */

/** Seconds from a provider's "retry in 45s" / "retry in 23h42m54s" hint, or null. */
export function retryAfterSeconds(message: string): number | null {
  const m = /retry in\s+(?:(\d+)h)?\s*(?:(\d+)m(?!s))?\s*(?:(\d+(?:\.\d+)?)s)?/i.exec(message);
  if (!m || (!m[1] && !m[2] && !m[3])) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}
