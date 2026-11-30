/**
 * Analytics adapters (Google Analytics 4 + Meta Pixel) are loaded client-side by
 * src/components/site/Analytics.tsx, only after cookie consent and only when the IDs are set.
 * Server-side helpers here are intentionally no-ops: no server-side tracking in Phase 1.
 */
export function isGaConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
}
export function isMetaPixelConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID);
}
export function trackServerEvent(): { ok: false; reason: "not_configured" } {
  return { ok: false as const, reason: "not_configured" as const };
}
