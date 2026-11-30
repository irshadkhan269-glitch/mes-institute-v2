/**
 * Data for the homepage hero ("Know your exit before you enter"): an EXAMPLE trade plan and an illustrative,
 * deterministic price path. Simulated prices only; the hero labels them as an illustration, not a signal.
 */
import { mulberry32 } from "./market-data";

export const EXAMPLE_PLAN = {
  capital: 100_000,
  entry: 412.5,
  stop: 408.3,
  rewardMultiple: 2,
} as const;

/** Risk settings the hero cycles through (and the slider's range). */
export const RISK_STEPS = [0.5, 1, 2, 1] as const;
export const RISK_MIN = 0.5;
export const RISK_MAX = 2;
export const RISK_STEP = 0.25;

const round2 = (n: number) => Math.round(n * 100) / 100;

export type PlanFigures = {
  riskPct: number;
  riskAmount: number;
  stopDistance: number;
  quantity: number;
  lossIfStopped: number;
  target: number;
  gainAtTarget: number;
};

/** Position sizing from a fixed % risk: whole shares only, so the real loss at the stop is never above the budget. */
export function planFigures(
  riskPct: number,
  { capital, entry, stop, rewardMultiple }: { capital: number; entry: number; stop: number; rewardMultiple: number } = EXAMPLE_PLAN,
): PlanFigures {
  const stopDistance = round2(entry - stop);
  const riskAmount = round2((capital * riskPct) / 100);
  const quantity = stopDistance > 0 ? Math.floor(riskAmount / stopDistance + 1e-9) : 0;
  return {
    riskPct,
    riskAmount,
    stopDistance,
    quantity,
    lossIfStopped: round2(quantity * stopDistance),
    target: round2(entry + stopDistance * rewardMultiple),
    gainAtTarget: round2(quantity * stopDistance * rewardMultiple),
  };
}

export const inr = (n: number, decimals = 0) =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/* ─── Chart geometry (SVG viewBox 600 × 420) ───────────────────────────────── */
export const VIEW = { w: 600, h: 420 };
export const R_PX = 58; // one "R" (the stop distance) in chart pixels
const ENTRY_Y = 222;
export const LEVELS = { entry: ENTRY_Y, target: ENTRY_Y - 2 * R_PX, stop: ENTRY_Y + R_PX }; // y of each line
export const PLAN_X0 = 300; // where the plan starts (entry is reached here)
export const CHART_X0 = 30;
export const CHART_X1 = 570;

export type Outcome = "target" | "stop";
export type Point = [number, number];

/**
 * One run of the illustration: a short history that climbs to the entry, then the candles after entry until the
 * price reaches either the target or the stop. Strictly inside the bands until the final point.
 */
export function buildPath(seed: number, outcome: Outcome): Point[] {
  const rand = mulberry32(seed);
  const pts: Point[] = [];
  // history: wanders below the entry, then rises into it
  const hist = 46;
  let y = LEVELS.stop + 50;
  for (let i = 0; i <= hist; i++) {
    const x = CHART_X0 + (i * (PLAN_X0 - CHART_X0)) / hist;
    const k = i / hist;
    const drift = k > 0.65 ? (LEVELS.entry - y) * ((k - 0.65) / 0.35) * 0.55 : 0;
    y += drift + (rand() - 0.52) * 11;
    y = Math.min(LEVELS.stop + 90, Math.max(LEVELS.entry + 6, y));
    if (i === hist) y = LEVELS.entry;
    pts.push([x, y]);
  }
  // after entry: drifts toward the exit, never touching either line before the last step
  const fwd = 34;
  const goal = outcome === "target" ? LEVELS.target : LEVELS.stop;
  for (let i = 1; i <= fwd; i++) {
    const x = PLAN_X0 + (i * (CHART_X1 - PLAN_X0)) / fwd;
    const k = i / fwd;
    y += (goal - y) * (0.04 + 0.22 * k * k) + (rand() - 0.5) * 9 * (R_PX / 35);
    y = Math.min(LEVELS.stop - 5, Math.max(LEVELS.target + 5, y));
    if (i === fwd) y = goal;
    pts.push([x, y]);
  }
  return pts;
}

/** Price shown for a chart y (for the live price tag). */
export function priceAt(y: number) {
  return round2(EXAMPLE_PLAN.entry + ((LEVELS.entry - y) * (EXAMPLE_PLAN.entry - EXAMPLE_PLAN.stop)) / R_PX);
}

export const toPathD = (pts: Point[]) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");
