import type { ChartPattern, LessonStep } from "@/content/chart-patterns";

/** Silence after each narrated clip before the next chapter starts. */
export const STEP_PAD = 0.55;

/** Reading-pace estimate for captions-only playback (≈ 2.6 words per second, never under 4 s). */
export function estimateStepSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(4, words / 2.6) + STEP_PAD;
}

/** Per-step durations: the narrated clip length when known, otherwise a reading-pace estimate. */
export function stepDurations(steps: LessonStep[], clipSeconds?: Partial<Record<string, number>>): number[] {
  return steps.map((s) => {
    const clip = clipSeconds?.[s.id];
    return clip && clip > 0 ? clip + STEP_PAD : estimateStepSeconds(s.text);
  });
}

export type Timeline = { starts: number[]; durs: number[]; total: number };

export function buildTimeline(durs: number[]): Timeline {
  const starts: number[] = [];
  let acc = 0;
  for (const d of durs) {
    starts.push(acc);
    acc += d;
  }
  return { starts, durs, total: acc };
}

/** Index of the step playing at time t (clamped to the lesson). */
export function stepAt(tl: Timeline, t: number): number {
  for (let k = tl.starts.length - 1; k >= 0; k--) if (t >= tl.starts[k]) return k;
  return 0;
}

/** Lesson length: narrated clip lengths when the voice-over exists, otherwise the reading-pace estimate. */
export function lessonSeconds(pattern: ChartPattern, clipSeconds?: Partial<Record<string, number>>): number {
  return buildTimeline(stepDurations(pattern.steps, clipSeconds)).total;
}

export function formatClock(s: number): string {
  const v = Math.max(0, Math.round(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export type Frame = {
  step: number;
  /** Candles visible (fractional: the newest candle fades in). */
  visibleBars: number;
  /** Draw-in progress 0..1 per annotation id (missing = hidden). */
  annotations: Record<string, number>;
  /** Spotlight strength 0..1 for the current step's focus range. */
  focus: number;
};

/**
 * What the chart shows at time t. Within a step, new candles grow in first; the step's annotations draw
 * once the candles they refer to are on screen. With reduced motion, each step jumps to its end state.
 */
export function frameAt(pattern: ChartPattern, tl: Timeline, t: number, reduced = false): Frame {
  const time = Math.min(Math.max(0, t), tl.total);
  const k = stepAt(tl, time);
  const step = pattern.steps[k];
  const dur = tl.durs[k];
  const local = time - tl.starts[k];
  const prevReveal = k > 0 ? pattern.steps[k - 1].reveal : 0;
  const growth = Math.max(0, step.reveal - prevReveal);
  const growSecs = growth > 0 ? Math.min(dur * 0.62, Math.max(0.8, growth / 9)) : 0;
  const atEnd = time >= tl.total;

  const visibleBars =
    reduced || atEnd ? step.reveal : prevReveal + growth * (growSecs > 0 ? easeOut(clamp01(local / growSecs)) : 1);

  const annotations: Record<string, number> = {};
  for (let s = 0; s <= k; s++) {
    for (const id of pattern.steps[s].show) {
      if (s < k || reduced || atEnd) annotations[id] = 1;
      else annotations[id] = easeOut(clamp01((local - (growSecs * 0.85 + 0.25)) / 0.9));
    }
  }

  const focus = step.focus ? (reduced || atEnd ? 1 : clamp01(local / 0.6)) : 0;
  return { step: k, visibleBars, annotations, focus };
}

/** The end state of the lesson — used for posters and thumbnails. */
export function finalFrame(pattern: ChartPattern): Frame {
  const annotations: Record<string, number> = {};
  for (const s of pattern.steps) for (const id of s.show) annotations[id] = 1;
  return { step: pattern.steps.length - 1, visibleBars: pattern.bars, annotations, focus: 0 };
}
