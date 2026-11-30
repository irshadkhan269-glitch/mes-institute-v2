/**
 * Deterministic, ILLUSTRATIVE price series for the hero scene and demos.
 * Seeded so server and client agree and the composition never changes between visits.
 * Not market data and never presented as such.
 */
export type Candle = { o: number; h: number; l: number; c: number; v: number };

export function mulberry32(seed: number) {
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
 * An uptrend with a mid-series pullback that respects a "support" zone — a textbook shape the
 * curriculum talks about (higher highs, higher lows, support, breakout).
 */
export function generateSeries(count = 48, seed = 7, start = 100): Candle[] {
  const rand = mulberry32(seed);
  const out: Candle[] = [];
  let prev = start;
  for (let i = 0; i < count; i++) {
    const phase = i / count;
    // trend: rise, pull back between 38%–55%, then break out
    const drift = phase < 0.38 ? 0.9 : phase < 0.55 ? -0.75 : 1.25;
    const noise = (rand() - 0.5) * 2.6;
    const o = prev;
    const c = Math.max(start * 0.7, o + drift + noise);
    const span = Math.abs(c - o);
    const h = Math.max(o, c) + rand() * (0.6 + span * 0.5);
    const l = Math.min(o, c) - rand() * (0.6 + span * 0.5);
    const v = 0.35 + rand() * 0.65 + (Math.abs(drift) > 1 ? 0.25 : 0);
    out.push({ o, h, l, c, v });
    prev = c;
  }
  return out;
}

export function movingAverage(series: Candle[], period = 8) {
  return series.map((_, i) => {
    const from = Math.max(0, i - period + 1);
    const slice = series.slice(from, i + 1);
    return slice.reduce((s, k) => s + k.c, 0) / slice.length;
  });
}
