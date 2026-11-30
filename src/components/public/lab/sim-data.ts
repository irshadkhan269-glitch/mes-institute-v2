import { mulberry32 } from "@/components/home/hero/market-data";

/**
 * SIMULATED price data for the Trading Practice Lab. Scripted through waypoints so that the
 * textbook structures the lab teaches appear at known bars. Not market data.
 */
export type Bar = { i: number; o: number; h: number; l: number; c: number; v: number };

const WAYPOINTS: [number, number][] = [
  [0, 100], [18, 112], [24, 106.5], [38, 120.5], [46, 113.5], [58, 126.2],
  [70, 114.2], [80, 121.6], [90, 114.4], [100, 125.8], [107, 131.5], [116, 126.6],
  [132, 138.4], [140, 134.2], [159, 145],
];

export const SIM_LENGTH = 160;

export function simulatedBars(seed = 2026): Bar[] {
  const rand = mulberry32(seed);
  const target = (i: number) => {
    for (let k = 0; k < WAYPOINTS.length - 1; k++) {
      const [i0, p0] = WAYPOINTS[k];
      const [i1, p1] = WAYPOINTS[k + 1];
      if (i >= i0 && i <= i1) {
        const t = (i - i0) / (i1 - i0);
        const e = t * t * (3 - 2 * t);
        return p0 + (p1 - p0) * e;
      }
    }
    return WAYPOINTS[WAYPOINTS.length - 1][1];
  };

  const bars: Bar[] = [];
  let prevClose = 100;
  for (let i = 0; i < SIM_LENGTH; i++) {
    const c0 = target(i) + (rand() - 0.5) * 1.1;
    let o = prevClose + (rand() - 0.5) * 0.5;
    let c = c0;
    // Scripted teaching candles
    if (i === 70) {
      o = 114.6;
      c = 114.65; // doji at support
    }
    if (i === 90) {
      o = 115.4;
      c = 114.5; // small bearish candle…
    }
    if (i === 91) {
      o = 114.2;
      c = 116.4; // …engulfed by a bullish candle
    }
    const span = Math.abs(c - o);
    let h = Math.max(o, c) + 0.25 + rand() * (0.6 + span * 0.35);
    let l = Math.min(o, c) - 0.25 - rand() * (0.6 + span * 0.35);
    if (i === 70) {
      h = 115.9;
      l = 113.4;
    }
    const breakout = i >= 102 && i <= 108;
    const bottoms = i === 70 || i === 90 || i === 91;
    const v = 0.35 + rand() * 0.4 + (breakout ? 0.55 : 0) + (bottoms ? 0.35 : 0);
    bars.push({ i, o, h, l, c, v });
    prevClose = c;
  }
  return bars;
}

export type PatternId = "structure" | "levels" | "double-bottom" | "breakout" | "doji" | "engulfing";

export type Pattern = {
  id: PatternId;
  name: string;
  range: [number, number];
  markers: number[];
  levels?: { y: number; label: string; tone: "support" | "resistance" | "neckline" }[];
  summary: string;
  watch: string[];
};

export const PATTERNS: Pattern[] = [
  {
    id: "structure",
    name: "Higher highs & higher lows",
    range: [0, 60],
    markers: [18, 24, 38, 46, 58],
    summary:
      "An uptrend described by structure: each swing high clears the one before, and each pullback stops above the previous low.",
    watch: ["Mark swing highs and lows first", "A lower low puts the uptrend definition in question", "Structure describes — it doesn't predict"],
  },
  {
    id: "levels",
    name: "Support & resistance zones",
    range: [56, 110],
    markers: [58, 70, 90, 100],
    levels: [
      { y: 126.2, label: "Resistance zone", tone: "resistance" },
      { y: 114.3, label: "Support zone", tone: "support" },
    ],
    summary:
      "Price reacted near the same areas several times. Marking them as zones — not thin lines — reflects how reactions actually happen.",
    watch: ["Look for repeated reactions, not a single touch", "Draw zones around bodies and wicks", "A level tells you where to pay attention, not what happens next"],
  },
  {
    id: "double-bottom",
    name: "Double bottom",
    range: [64, 104],
    markers: [70, 90],
    levels: [{ y: 121.6, label: "Neckline", tone: "neckline" }],
    summary:
      "Two declines stopping near the same low, separated by a rally. Analysts usually wait for price to close above the neckline before treating it as confirmed.",
    watch: ["The two lows should be close in price", "Confirmation is the break of the neckline", "Many potential double bottoms never confirm"],
  },
  {
    id: "breakout",
    name: "Breakout & retest",
    range: [96, 122],
    markers: [103, 116],
    levels: [{ y: 126.2, label: "Old resistance", tone: "resistance" }],
    summary:
      "Price closed above a well-watched resistance zone, then pulled back to test it from above — where old resistance sometimes behaves like support.",
    watch: ["Volume often expands on the breakout bars", "The retest may hold or fail — plan for both", "Avoid chasing the first breakout candle"],
  },
  {
    id: "doji",
    name: "Doji",
    range: [66, 74],
    markers: [70],
    summary:
      "Open and close almost equal: neither buyers nor sellers made progress over the session. Context matters — here it appears at a support zone.",
    watch: ["A doji is indecision, not a signal by itself", "Read it with trend and nearby levels", "The next candles carry more information"],
  },
  {
    id: "engulfing",
    name: "Bullish engulfing",
    range: [86, 95],
    markers: [90, 91],
    summary:
      "A bullish candle whose body completely covers the previous bearish body. It shows a shift in control within two sessions.",
    watch: ["Compare bodies, not wicks", "Stronger when it forms at a level", "Still needs follow-through to matter"],
  },
];
