import type { Bar } from "../sim-data";

/**
 * Practice scenarios for the Trading Simulator. Every price here is generated from a seed — no real
 * instrument, no real dates. Each scenario is a sequence of market "regimes" so students meet trends,
 * ranges, breakdowns and reversals on purpose.
 */

type Regime =
  | { kind: "trend"; bars: number; drift: number; vol: number }
  /** Mean-reverting range around `mid`: `pull` is how strongly price returns to it. */
  | { kind: "range"; bars: number; mid: number; pull: number; vol: number };

export type Scenario = {
  id: string;
  name: string;
  /** Neutral asset name — never a real ticker. */
  asset: string;
  blurb: string;
  lesson: string;
  seed: number;
  start: number;
  /** Bars already on the chart when the session starts. */
  history: number;
  regimes: Regime[];
};

export const SCENARIOS: Scenario[] = [
  {
    id: "trend",
    name: "Trending market",
    asset: "Practice Asset A",
    blurb: "A steady advance with pullbacks along the way.",
    lesson: "Trends reward patience: buying pullbacks with a stop below the last swing low, then letting the trade run.",
    seed: 11,
    start: 480,
    history: 50,
    regimes: [
      { kind: "trend", bars: 60, drift: 0.0035, vol: 0.01 },
      { kind: "trend", bars: 18, drift: -0.003, vol: 0.012 },
      { kind: "trend", bars: 55, drift: 0.0036, vol: 0.01 },
      { kind: "trend", bars: 20, drift: -0.0028, vol: 0.013 },
      { kind: "trend", bars: 47, drift: 0.003, vol: 0.0095 },
    ],
  },
  {
    id: "range",
    name: "Sideways range",
    asset: "Practice Asset B",
    blurb: "Price swings between support and resistance without a clear trend.",
    lesson: "Ranges punish chasing. Buying near support and selling near resistance — with tight stops — works until the range breaks.",
    seed: 23,
    start: 1250,
    history: 50,
    regimes: [
      { kind: "trend", bars: 30, drift: 0.001, vol: 0.011 },
      { kind: "range", bars: 170, mid: 1300, pull: 0.1, vol: 0.011 },
    ],
  },
  {
    id: "breakdown",
    name: "Range, then breakdown",
    asset: "Practice Asset C",
    blurb: "A quiet range that gives way to a sharp fall.",
    lesson: "Stops exist for days like this. Breakdowns move fast — a planned exit beats hoping.",
    seed: 37,
    start: 760,
    history: 60,
    regimes: [
      { kind: "trend", bars: 40, drift: 0.0012, vol: 0.01 },
      { kind: "range", bars: 80, mid: 795, pull: 0.08, vol: 0.011 },
      { kind: "trend", bars: 30, drift: -0.0065, vol: 0.02 },
      { kind: "range", bars: 50, mid: 640, pull: 0.05, vol: 0.016 },
    ],
  },
  {
    id: "reversal",
    name: "Downtrend to reversal",
    asset: "Practice Asset D",
    blurb: "A long decline that bases out and turns higher.",
    lesson: "Catching the exact bottom is luck. Waiting for higher highs and higher lows is a process.",
    seed: 53,
    start: 920,
    history: 50,
    regimes: [
      { kind: "trend", bars: 70, drift: -0.0042, vol: 0.011 },
      { kind: "range", bars: 45, mid: 700, pull: 0.07, vol: 0.012 },
      { kind: "trend", bars: 85, drift: 0.0026, vol: 0.012 },
    ],
  },
  {
    id: "volatile",
    name: "Volatile and choppy",
    asset: "Practice Asset E",
    blurb: "Big daily swings with no follow-through.",
    lesson: "When volatility is high, the same stop distance means more rupees at risk. Size down — or sit out.",
    seed: 71,
    start: 310,
    history: 50,
    regimes: [
      { kind: "range", bars: 100, mid: 315, pull: 0.04, vol: 0.026 },
      { kind: "trend", bars: 25, drift: 0.004, vol: 0.028 },
      { kind: "range", bars: 75, mid: 345, pull: 0.05, vol: 0.024 },
    ],
  },
];

export function getScenario(id: string): Scenario {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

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

/** Prices move in 5-paisa ticks, like Indian equities. */
export const tick = (p: number) => Math.max(0.05, Math.round(p * 20) / 20);

/** Deterministic OHLCV bars for a scenario. */
export function scenarioBars(s: Scenario): Bar[] {
  const rand = mulberry32(s.seed);
  const normal = () => {
    const u = Math.max(rand(), 1e-9);
    const v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const bars: Bar[] = [];
  let close = s.start;
  let i = 0;
  for (const r of s.regimes) {
    for (let k = 0; k < r.bars; k++) {
      const drift = r.kind === "trend" ? r.drift : (r.pull * (r.mid - close)) / close;
      const open = tick(close * (1 + normal() * r.vol * 0.25));
      const next = tick(open * Math.exp(drift + normal() * r.vol));
      const span = Math.abs(normal()) * r.vol * 0.6;
      const high = tick(Math.max(open, next) * (1 + span * rand()));
      const low = tick(Math.min(open, next) * (1 - span * rand()));
      const surge = k < 3 ? 1.8 : 1; // participation picks up when the regime changes
      bars.push({ i, o: open, h: Math.max(high, open, next), l: Math.min(low, open, next), c: next, v: Math.round((60_000 + rand() * 80_000) * surge * (1 + Math.abs(next - open) / open * 25)) });
      close = next;
      i++;
    }
  }
  return bars;
}
