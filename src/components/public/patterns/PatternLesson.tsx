"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { ChartPattern } from "@/content/chart-patterns";
import { NARRATION_LANGS, type NarrationLang, type NarrationTrack } from "@/content/pattern-narration";
import { PatternLessonPlayer } from "./PatternLessonPlayer";

// The visitor's narration language, remembered across lessons (a per-browser convenience only).
const LANG_KEY = "mes.patterns.lang";
const langListeners = new Set<() => void>();
function subscribeLang(cb: () => void) {
  langListeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === LANG_KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    langListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}
function readLang(): NarrationLang {
  try {
    return localStorage.getItem(LANG_KEY) === "hinglish" ? "hinglish" : "en";
  } catch {
    return "en";
  }
}
function saveLang(id: string) {
  try {
    localStorage.setItem(LANG_KEY, id === "hinglish" ? "hinglish" : "en");
  } catch {
    /* private mode — the choice still applies until the page reloads */
  }
  langListeners.forEach((f) => f());
}

/** Swap in Hinglish captions (step id → line) without touching the chart steps. */
export function withStepTexts(pattern: ChartPattern, texts: Record<string, string>): ChartPattern {
  return { ...pattern, steps: pattern.steps.map((s) => ({ ...s, text: texts[s.id] ?? s.text })) };
}

/**
 * A chart lesson with an English / Hinglish narration switch. The switch appears only when every chapter of this
 * lesson has a Hinglish line; Hinglish plays with captions only until its voice-over clips exist.
 */
export function PatternLesson({
  pattern,
  narration,
  hinglishTexts,
  hinglishNarration,
  next,
}: {
  pattern: ChartPattern;
  narration: NarrationTrack | null;
  hinglishTexts: Record<string, string> | null;
  hinglishNarration: NarrationTrack | null;
  next?: { href: string; name: string };
}) {
  const stored = useSyncExternalStore(subscribeLang, readLang, () => "en" as NarrationLang);
  const lang: NarrationLang = stored === "hinglish" && hinglishTexts ? "hinglish" : "en";
  const lessonPattern = useMemo(
    () => (lang === "hinglish" && hinglishTexts ? withStepTexts(pattern, hinglishTexts) : pattern),
    [lang, pattern, hinglishTexts],
  );
  const option = NARRATION_LANGS.find((l) => l.id === lang);

  return (
    <PatternLessonPlayer
      // A new player per language: switching stops the current voice and starts the lesson over.
      key={lang}
      pattern={lessonPattern}
      narration={lang === "hinglish" ? hinglishNarration : narration}
      next={next}
      languages={hinglishTexts ? NARRATION_LANGS : undefined}
      lang={lang}
      onLangChange={saveLang}
      textLang={option?.htmlLang}
    />
  );
}
