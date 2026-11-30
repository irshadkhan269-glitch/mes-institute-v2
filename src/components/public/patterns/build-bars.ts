import type { Anchor, ChartPattern } from "@/content/chart-patterns";

export type PatternBar = { i: number; o: number; h: number; l: number; c: number; v: number };

/** Small deterministic PRNG so every visitor (and the server) sees the same simulated candles. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Monotone cubic (Fritsch–Carlson) interpolation through the anchors: smooth, never overshoots, and
 * turning points land exactly on the anchors — so peaks, troughs and touches sit where the lesson says.
 */
export function pathThrough(anchors: Anchor[], length: number): number[] {
  const pts = [...anchors].sort((a, b) => a[0] - b[0]);
  const n = pts.length;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const d: number[] = [];
  for (let k = 0; k < n - 1; k++) d.push((ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]));
  const m: number[] = new Array(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let k = 1; k < n - 1; k++) m[k] = d[k - 1] * d[k] <= 0 ? 0 : (d[k - 1] + d[k]) / 2;
  for (let k = 0; k < n - 1; k++) {
    if (d[k] === 0) {
      m[k] = 0;
      m[k + 1] = 0;
      continue;
    }
    const a = m[k] / d[k];
    const b = m[k + 1] / d[k];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[k] = t * a * d[k];
      m[k + 1] = t * b * d[k];
    }
  }
  const out: number[] = [];
  let seg = 0;
  for (let i = 0; i < length; i++) {
    while (seg < n - 2 && i > xs[seg + 1]) seg++;
    const h = xs[seg + 1] - xs[seg];
    const t = Math.min(1, Math.max(0, (i - xs[seg]) / h));
    const t2 = t * t;
    const t3 = t2 * t;
    out.push(
      (2 * t3 - 3 * t2 + 1) * ys[seg] + (t3 - 2 * t2 + t) * h * m[seg] + (-2 * t3 + 3 * t2) * ys[seg + 1] + (t3 - t2) * h * m[seg + 1],
    );
  }
  return out;
}

/** Anchors that are turning points: +1 for a peak, -1 for a trough, 0 otherwise. */
function turningPoints(anchors: Anchor[]): Map<number, 1 | -1> {
  const pts = [...anchors].sort((a, b) => a[0] - b[0]);
  const map = new Map<number, 1 | -1>();
  for (let k = 1; k < pts.length - 1; k++) {
    const [i, p] = pts[k];
    if (p > pts[k - 1][1] && p > pts[k + 1][1]) map.set(i, 1);
    else if (p < pts[k - 1][1] && p < pts[k + 1][1]) map.set(i, -1);
  }
  return map;
}

/** Build the simulated candles for a pattern from its anchors. Deterministic for a given seed. */
export function buildBars(pattern: Pick<ChartPattern, "anchors" | "bars" | "seed" | "volumeSpikes">): PatternBar[] {
  const rand = mulberry32(pattern.seed);
  const path = pathThrough(pattern.anchors, pattern.bars);
  const prices = pattern.anchors.map((a) => a[1]);
  const span = Math.max(...prices) - Math.min(...prices);
  const amp = span * 0.018;
  const turns = turningPoints(pattern.anchors);
  const anchorAt = new Map(pattern.anchors.map((a) => [a[0], a[1]]));

  const bars: PatternBar[] = [];
  let prevClose = path[0] - amp * 0.6;
  for (let i = 0; i < pattern.bars; i++) {
    const exact = anchorAt.get(i);
    const close = exact ?? path[i] + (rand() - 0.5) * amp * 1.3;
    const open = prevClose + (rand() - 0.5) * amp * 0.35;
    let h = Math.max(open, close) + rand() * amp * 0.75;
    let l = Math.min(open, close) - rand() * amp * 0.75;
    let o = open;
    let c = close;
    const turn = turns.get(i);
    if (turn === 1 && exact !== undefined) {
      // A peak: the wick tip is the anchor; the body sits just under it.
      h = exact;
      c = exact - amp * (0.25 + rand() * 0.25);
      o = Math.min(o, exact - amp * 0.15);
      l = Math.min(l, Math.min(o, c) - amp * 0.2);
    } else if (turn === -1 && exact !== undefined) {
      l = exact;
      c = exact + amp * (0.25 + rand() * 0.25);
      o = Math.max(o, exact + amp * 0.15);
      h = Math.max(h, Math.max(o, c) + amp * 0.2);
    }
    bars.push({ i, o, h, l, c, v: 0.65 + rand() * 0.55 });
    prevClose = c;
  }

  // Keep each turning point the true extreme of its neighbourhood, so lines touch the right candles.
  for (const [i, dir] of turns) {
    const level = dir === 1 ? bars[i].h : bars[i].l;
    for (let j = Math.max(0, i - 2); j <= Math.min(bars.length - 1, i + 2); j++) {
      if (j === i) continue;
      const b = bars[j];
      if (dir === 1 && b.h > level - amp * 0.1) {
        const cap = level - amp * 0.1;
        b.h = cap;
        b.o = Math.min(b.o, cap - amp * 0.05);
        b.c = Math.min(b.c, cap - amp * 0.05);
        b.l = Math.min(b.l, Math.min(b.o, b.c));
      } else if (dir === -1 && b.l < level + amp * 0.1) {
        const floor = level + amp * 0.1;
        b.l = floor;
        b.o = Math.max(b.o, floor + amp * 0.05);
        b.c = Math.max(b.c, floor + amp * 0.05);
        b.h = Math.max(b.h, Math.max(b.o, b.c));
      }
    }
  }

  for (const s of pattern.volumeSpikes) {
    if (bars[s]) bars[s].v *= 2.4;
    if (bars[s + 1]) bars[s + 1].v *= 1.6;
  }
  return bars;
}

/** Price range covering the candles and every annotation, with breathing room. */
export function priceDomain(pattern: ChartPattern, bars: PatternBar[]): [number, number] {
  const values: number[] = [];
  for (const b of bars) values.push(b.h, b.l);
  for (const a of pattern.annotations) {
    if (a.kind === "measure") values.push(a.from, a.to);
    if (a.kind === "line") values.push(a.from[1], a.to[1]);
  }
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = (hi - lo) * 0.12;
  return [lo - pad, hi + pad];
}

/** Price of a line annotation at a bar index (lines are straight in bar/price space). */
export function lineAt(from: Anchor, to: Anchor, i: number): number {
  if (to[0] === from[0]) return from[1];
  return from[1] + ((to[1] - from[1]) / (to[0] - from[0])) * (i - from[0]);
}
