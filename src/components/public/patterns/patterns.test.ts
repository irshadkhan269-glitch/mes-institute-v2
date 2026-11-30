import { describe, expect, it } from "vitest";
import { CHART_PATTERNS } from "@/content/chart-patterns";
import { HINGLISH_LESSONS } from "@/content/chart-patterns-hinglish";
import { getHinglishTexts, getNarration, hasVoice, NARRATION_LANGS, type NarrationTrack } from "@/content/pattern-narration";
import { withStepTexts } from "./PatternLesson";
import { buildBars, lineAt, pathThrough } from "./build-bars";
import { STEP_PAD, buildTimeline, estimateStepSeconds, finalFrame, formatClock, frameAt, stepAt, stepDurations } from "./timeline";

describe("chart pattern content", () => {
  it("has unique slugs", () => {
    const slugs = CHART_PATTERNS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  for (const p of CHART_PATTERNS) {
    describe(p.name, () => {
      it("anchors span the whole chart", () => {
        const idx = p.anchors.map((a) => a[0]);
        expect(Math.min(...idx)).toBe(0);
        expect(Math.max(...idx)).toBe(p.bars - 1);
      });

      it("steps reveal candles in order and end on the full chart", () => {
        let prev = 0;
        for (const s of p.steps) {
          expect(s.reveal).toBeGreaterThanOrEqual(prev);
          prev = s.reveal;
        }
        expect(p.steps.at(-1)?.reveal).toBe(p.bars);
      });

      it("every shown annotation exists and every annotation is shown once", () => {
        const ids = p.annotations.map((a) => a.id);
        const shown = p.steps.flatMap((s) => s.show);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of shown) expect(ids).toContain(id);
        expect([...shown].sort()).toEqual([...ids].sort());
      });

      it("annotations sit inside the chart", () => {
        for (const a of p.annotations) {
          const indices =
            a.kind === "line" ? [a.from[0], a.to[0], a.extendTo ?? a.to[0]] : a.kind === "zone" ? a.range : a.kind === "marker" ? [a.at[0]] : [a.at];
          for (const i of indices) {
            expect(i).toBeGreaterThanOrEqual(0);
            expect(i).toBeLessThan(p.bars);
          }
        }
      });

      it("has narration for every chapter and no other per-chapter fields", () => {
        for (const s of p.steps) {
          expect(s.text.length).toBeGreaterThan(20);
          expect(Object.keys(s).sort()).toEqual(["focus", "id", "reveal", "show", "text", "title"].filter((k) => k in s).sort());
        }
      });

      it("stays educational: no promises, no excluded features", () => {
        const text = JSON.stringify(p).toLowerCase();
        for (const banned of ["guaranteed", "sure-shot", "sebi", "whatsapp", "buy now", "tip:"]) expect(text).not.toContain(banned);
      });
    });
  }
});

describe("buildBars", () => {
  const pattern = CHART_PATTERNS[0];

  it("is deterministic", () => {
    expect(buildBars(pattern)).toEqual(buildBars(pattern));
  });

  it("produces well-formed candles", () => {
    for (const p of CHART_PATTERNS) {
      const bars = buildBars(p);
      expect(bars).toHaveLength(p.bars);
      for (const b of bars) {
        expect(b.h).toBeGreaterThanOrEqual(Math.max(b.o, b.c) - 1e-9);
        expect(b.l).toBeLessThanOrEqual(Math.min(b.o, b.c) + 1e-9);
        expect(b.v).toBeGreaterThan(0);
      }
    }
  });

  it("puts peaks and troughs exactly on their anchors", () => {
    for (const p of CHART_PATTERNS) {
      const bars = buildBars(p);
      const sorted = [...p.anchors].sort((a, b) => a[0] - b[0]);
      for (let k = 1; k < sorted.length - 1; k++) {
        const [i, price] = sorted[k];
        const isPeak = price > sorted[k - 1][1] && price > sorted[k + 1][1];
        const isTrough = price < sorted[k - 1][1] && price < sorted[k + 1][1];
        const near = bars.slice(Math.max(0, i - 2), i + 3);
        if (isPeak) {
          expect(bars[i].h).toBeCloseTo(price, 6);
          expect(Math.max(...near.map((b) => b.h))).toBeCloseTo(price, 6);
        }
        if (isTrough) {
          expect(bars[i].l).toBeCloseTo(price, 6);
          expect(Math.min(...near.map((b) => b.l))).toBeCloseTo(price, 6);
        }
      }
    }
  });

  it("interpolates through anchors without overshooting", () => {
    const path = pathThrough([[0, 10], [5, 20], [10, 15]], 11);
    expect(path[0]).toBeCloseTo(10);
    expect(path[5]).toBeCloseTo(20);
    expect(path[10]).toBeCloseTo(15);
    expect(Math.max(...path)).toBeLessThanOrEqual(20 + 1e-9);
  });

  it("extends straight lines", () => {
    expect(lineAt([0, 10], [10, 20], 15)).toBeCloseTo(25);
    expect(lineAt([3, 7], [3, 9], 8)).toBe(7);
  });
});

describe("lesson timeline", () => {
  const p = CHART_PATTERNS[0];

  it("estimates reading time with a floor", () => {
    expect(estimateStepSeconds("Short.")).toBeCloseTo(4 + STEP_PAD);
    expect(estimateStepSeconds(Array(52).fill("word").join(" "))).toBeCloseTo(20 + STEP_PAD);
  });

  it("uses clip lengths when the voice-over exists", () => {
    const durs = stepDurations(p.steps, { s1: 7.25 });
    expect(durs[0]).toBeCloseTo(7.25 + STEP_PAD);
    expect(durs[1]).toBeCloseTo(estimateStepSeconds(p.steps[1].text));
  });

  it("maps time to chapters", () => {
    const tl = buildTimeline([2, 3, 4]);
    expect(tl.starts).toEqual([0, 2, 5]);
    expect(tl.total).toBe(9);
    expect(stepAt(tl, 0)).toBe(0);
    expect(stepAt(tl, 1.99)).toBe(0);
    expect(stepAt(tl, 2)).toBe(1);
    expect(stepAt(tl, 99)).toBe(2);
  });

  it("starts empty and ends on the finished chart", () => {
    const tl = buildTimeline(stepDurations(p.steps));
    const start = frameAt(p, tl, 0);
    expect(start.step).toBe(0);
    expect(start.visibleBars).toBe(0);
    const end = frameAt(p, tl, tl.total);
    expect(end.visibleBars).toBe(p.bars);
    expect(end.annotations).toEqual(finalFrame(p).annotations);
  });

  it("grows candles within a step, or jumps with reduced motion", () => {
    const tl = buildTimeline(stepDurations(p.steps));
    const mid = frameAt(p, tl, tl.durs[0] * 0.2);
    expect(mid.visibleBars).toBeGreaterThan(0);
    expect(mid.visibleBars).toBeLessThan(p.steps[0].reveal);
    expect(frameAt(p, tl, tl.durs[0] * 0.2, true).visibleBars).toBe(p.steps[0].reveal);
  });

  it("formats a clock", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(65.4)).toBe("1:05");
  });
});

describe("narration manifest", () => {
  it("treats a lesson as voiced only when every chapter has a clip", () => {
    const ids = ["s1", "s2"];
    const partial: NarrationTrack = { provider: "x", voice: "v", generatedAt: "", clips: { s1: { src: "/a.mp3" } } };
    expect(hasVoice(partial, ids)).toBe(false);
    const full: NarrationTrack = { provider: "x", voice: "v", generatedAt: "", clips: { s1: { src: "/a.mp3" }, s2: { src: "/b.mp3" } } };
    expect(hasVoice(full, ids)).toBe(true);
    expect(hasVoice(null, ids)).toBe(false);
  });

  it("returns null for patterns without clips", () => {
    expect(getNarration("does-not-exist")).toBeNull();
  });
});

describe("voice-over and music assets", () => {
  it("every chapter has a voice clip on disk with a known length", async () => {
    const { existsSync } = await import("node:fs");
    const path = await import("node:path");
    for (const p of CHART_PATTERNS) {
      const n = getNarration(p.slug);
      expect(hasVoice(n, p.steps.map((s) => s.id))).toBe(true);
      for (const s of p.steps) {
        const clip = n!.clips[s.id];
        expect(clip.duration).toBeGreaterThan(2);
        expect(existsSync(path.join(process.cwd(), "public", clip.src))).toBe(true);
      }
    }
  });

  it("keeps the music under the voice and loops on the bar", async () => {
    const { existsSync } = await import("node:fs");
    const path = await import("node:path");
    const { LESSON_MUSIC } = await import("@/content/lesson-music");
    expect(LESSON_MUSIC.underVoice).toBeLessThan(LESSON_MUSIC.betweenLines);
    expect(LESSON_MUSIC.betweenLines).toBeLessThan(LESSON_MUSIC.noVoice);
    expect(LESSON_MUSIC.noVoice).toBeLessThanOrEqual(0.25);
    expect(LESSON_MUSIC.loopSeconds).toBeCloseTo(62.6087, 3);
    expect(existsSync(path.join(process.cwd(), "public", LESSON_MUSIC.src))).toBe(true);
  });
});

describe("Hinglish narration", () => {
  it("has a line for every chapter of every lesson, and nothing extra", () => {
    expect(Object.keys(HINGLISH_LESSONS).sort()).toEqual(CHART_PATTERNS.map((p) => p.slug).sort());
    for (const p of CHART_PATTERNS) {
      const lines = HINGLISH_LESSONS[p.slug];
      expect(Object.keys(lines).sort()).toEqual(p.steps.map((s) => s.id).sort());
      for (const s of p.steps) {
        const line = lines[s.id];
        expect(line.text.trim().length).toBeGreaterThan(20);
        // Within reach of the English line, so the chart timing still fits the voice.
        expect(line.text.length).toBeLessThan(s.text.length * 1.8);
        expect(getHinglishTexts(p.slug)?.[s.id]).toBe(line.text.trim());
      }
    }
  });

  it("swaps only the narration text, never the chart steps", () => {
    const p = CHART_PATTERNS[0];
    const swapped = withStepTexts(p, getHinglishTexts(p.slug)!);
    expect(swapped.steps.map((s) => [s.id, s.reveal, s.show, s.focus])).toEqual(p.steps.map((s) => [s.id, s.reveal, s.show, s.focus]));
    expect(swapped.steps[0].text).toBe(HINGLISH_LESSONS[p.slug][p.steps[0].id].text);
    expect(p.steps[0].text).not.toBe(swapped.steps[0].text);
  });

  it("offers English and Hinglish, with a lang tag for screen readers", () => {
    expect(NARRATION_LANGS.map((l) => l.id)).toEqual(["en", "hinglish"]);
    expect(NARRATION_LANGS.find((l) => l.id === "hinglish")?.htmlLang).toBe("hi-Latn");
    expect(getHinglishTexts("does-not-exist")).toBeNull();
  });

  it("every Hinglish clip listed in the manifest exists on disk, in its own folder", async () => {
    const { existsSync } = await import("node:fs");
    const path = await import("node:path");
    for (const p of CHART_PATTERNS) {
      const n = getNarration(p.slug, "hinglish");
      if (!n) continue;
      for (const clip of Object.values(n.clips)) {
        expect(clip.src.startsWith(`/media/patterns/${p.slug}/hinglish/`)).toBe(true);
        expect(clip.duration).toBeGreaterThan(2);
        expect(existsSync(path.join(process.cwd(), "public", clip.src))).toBe(true);
      }
    }
  });
});
