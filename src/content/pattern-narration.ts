import englishManifest from "./pattern-narration.json";
import hinglishManifest from "./pattern-narration.hinglish.json";
import { CHART_PATTERNS } from "./chart-patterns";
import { HINGLISH_LESSONS } from "./chart-patterns-hinglish";

/**
 * AI voice-over manifests for the Chart Pattern Library: one narration track per lesson and language, one clip per
 * chapter. Written by `npm run narration:generate [-- --lang hinglish]` (or `npm run narration:index` for clips
 * produced elsewhere). A lesson without a complete track plays with captions only.
 */
export type NarrationClip = { src: string; duration?: number };
export type NarrationTrack = { provider: string; voice: string; generatedAt: string; clips: Record<string, NarrationClip> };
export type NarrationLang = "en" | "hinglish";

export const NARRATION_LANGS: { id: NarrationLang; label: string; short: string; htmlLang: string }[] = [
  { id: "en", label: "English", short: "EN", htmlLang: "en" },
  { id: "hinglish", label: "Hinglish", short: "HI", htmlLang: "hi-Latn" },
];

const MANIFESTS: Record<NarrationLang, Record<string, NarrationTrack>> = {
  en: englishManifest as Record<string, NarrationTrack>,
  hinglish: hinglishManifest as Record<string, NarrationTrack>,
};

export function getNarration(slug: string, lang: NarrationLang = "en"): NarrationTrack | null {
  return MANIFESTS[lang][slug] ?? null;
}

/** A lesson counts as voiced only when every chapter has a clip. */
export function hasVoice(track: NarrationTrack | null, stepIds: string[]): track is NarrationTrack {
  return Boolean(track && stepIds.every((id) => track.clips[id]?.src));
}

/** Hinglish captions for one lesson (step id → line), only when every chapter has one; otherwise null. */
export function getHinglishTexts(slug: string): Record<string, string> | null {
  const pattern = CHART_PATTERNS.find((p) => p.slug === slug);
  const lines = HINGLISH_LESSONS[slug];
  if (!pattern || !lines) return null;
  const out: Record<string, string> = {};
  for (const s of pattern.steps) {
    const text = lines[s.id]?.text?.trim();
    if (!text) return null;
    out[s.id] = text;
  }
  return out;
}

/** Coverage across the whole library — used on the admin integrations panel. */
export function narrationCoverage(lang: NarrationLang = "en"): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const p of CHART_PATTERNS) {
    const track = getNarration(p.slug, lang);
    for (const s of p.steps) {
      total++;
      if (track?.clips[s.id]?.src) done++;
    }
  }
  return { done, total };
}

/** Distinct voices used across the library (e.g. "kokoro-82m · af_heart") — shown on the admin integrations panel. */
export function narrationVoices(lang: NarrationLang = "en"): string[] {
  const voices = new Set<string>();
  for (const p of CHART_PATTERNS) {
    const track = getNarration(p.slug, lang);
    if (track && Object.keys(track.clips).length) voices.add(track.voice);
  }
  return [...voices];
}
