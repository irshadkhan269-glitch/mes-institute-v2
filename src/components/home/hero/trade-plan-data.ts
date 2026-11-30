/**
 * ILLUSTRATIVE trade setups for the hero scene: a short price history, a planned entry, a stop-loss
 * one unit below and a target two units above (1:2), then the candles that follow until one of the
 * two exits is reached. Deterministic (seeded) so every visit shows the same sequence.
 * Not market data and never presented as such: the scene labels it as an illustration.
 */
import { mulberry32 } from "./market-data";

export type PlanCandle = { o: number; h: number; l: number; c: number };
export type Outcome = "target" | "stop";
export type TradeSetup = {
  history: PlanCandle[];
  forward: PlanCandle[];
  entry: number;
  stop: number;
  target: number;
  outcome: Outcome;
};

export const ENTRY = 3.4;
export const RISK = 1.1; // one "R" in scene units
export const REWARD_MULTIPLE = 2;
export const HISTORY_COUNT = 12;
export const FORWARD_COUNT = 12;

/** Shape of each path as keypoints relative to the entry, in units of R. */
const HISTORY_SHAPE = [-1.5, -1.0, -1.25, -0.45, 0.25, 0.85, 0.55, 0.95, 0.5, 0.2, -0.05, 0];
const FORWARD_SHAPES: Record<Outcome, number[]> = {
  target: [0, -0.35, 0.3, 0.05, 0.6, 1.0, 0.8, 1.25, 1.55, 1.35, 1.8, 2.1],
  stop: [0, 0.35, 0.1, 0.55, 0.25, -0.05, 0.2, -0.3, -0.15, -0.55, -0.75, -1.1],
};

/** Each setup uses a different seed so wicks and noise vary while the shape stays readable. */
export const SETUP_PLAN: { seed: number; outcome: Outcome }[] = [
  { seed: 11, outcome: "target" },
  { seed: 23, outcome: "stop" },
  { seed: 37, outcome: "target" },
];

function candles(closes: number[], first: number, rand: () => number, lo: number, hi: number): PlanCandle[] {
  const out: PlanCandle[] = [];
  let prev = first;
  for (const c of closes) {
    const o = prev;
    const span = Math.abs(c - o);
    const h = Math.min(hi, Math.max(o, c) + 0.05 + rand() * (0.18 + span * 0.35));
    const l = Math.max(lo, Math.min(o, c) - 0.05 - rand() * (0.18 + span * 0.35));
    out.push({ o, h: Math.max(h, Math.max(o, c)), l: Math.min(l, Math.min(o, c)), c });
    prev = c;
  }
  return out;
}

export function buildSetup(seed: number, outcome: Outcome): TradeSetup {
  const rand = mulberry32(seed);
  const entry = ENTRY;
  const stop = entry - RISK;
  const target = entry + RISK * REWARD_MULTIPLE;
  const jitter = (amp: number) => (rand() - 0.5) * 2 * amp;

  const historyCloses = HISTORY_SHAPE.map((k, i) => (i === HISTORY_SHAPE.length - 1 ? entry : entry + (k + jitter(0.12)) * RISK));
  const history = candles(historyCloses, entry + (HISTORY_SHAPE[0] - 0.3) * RISK, rand, 0.2, target + RISK);

  // Forward path: stays strictly between the stop and the target until the final candle, which reaches its exit.
  const margin = 0.08;
  const shape = FORWARD_SHAPES[outcome];
  const forwardCloses = shape.map((k, i) => {
    if (i === shape.length - 1) return outcome === "target" ? target + 0.12 : stop - 0.12;
    const v = entry + (k + jitter(0.1)) * RISK;
    return Math.min(target - margin - 0.25, Math.max(stop + margin + 0.25, v));
  });
  const body = candles(forwardCloses.slice(0, -1), entry, rand, stop + margin, target - margin);
  const lastOpen = body.length ? body[body.length - 1].c : entry;
  const lastClose = forwardCloses[forwardCloses.length - 1];
  const last: PlanCandle =
    outcome === "target"
      ? { o: lastOpen, c: lastClose, h: lastClose + 0.1, l: Math.max(stop + margin, Math.min(lastOpen, lastClose) - 0.12) }
      : { o: lastOpen, c: lastClose, l: lastClose - 0.1, h: Math.min(target - margin, Math.max(lastOpen, lastClose) + 0.12) };

  return { history, forward: [...body, last], entry, stop, target, outcome };
}

export function buildSetups(): TradeSetup[] {
  return SETUP_PLAN.map((s) => buildSetup(s.seed, s.outcome));
}

/* ─── Timeline (seconds within one cycle) ─────────────────────────────────── */

export const CYCLE = 9.9;
export const T = {
  historyStart: 0,
  historyStagger: 0.075,
  rise: 0.65,
  entryLine: [1.25, 1.75] as const,
  zones: [1.6, 2.45] as const,
  labels: [2.1, 2.7] as const,
  forwardStart: 2.9,
  forwardStagger: 0.36,
  outcome: [7.3, 8.3] as const,
  fadeOut: [8.55, 9.55] as const,
};

/** The three beats of the headline, mapped onto the cycle: plan → protect → repeat. */
export type Phase = 0 | 1 | 2;
export const PHASES: { phase: Phase; from: number; to: number }[] = [
  { phase: 0, from: 0, to: T.forwardStart },
  { phase: 1, from: T.forwardStart, to: T.outcome[1] },
  { phase: 2, from: T.outcome[1], to: CYCLE },
];

export function phaseAt(t: number): { phase: Phase; progress: number } {
  const x = ((t % CYCLE) + CYCLE) % CYCLE;
  const p = PHASES.find((ph) => x >= ph.from && x < ph.to) ?? PHASES[2];
  return { phase: p.phase, progress: (x - p.from) / (p.to - p.from) };
}
