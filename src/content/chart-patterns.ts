/**
 * Chart Pattern Library — lesson content.
 *
 * Every chart is drawn from the `anchors` below on simulated data (see build-bars.ts); nothing here is a real
 * instrument. Each lesson is a list of chapters: how many candles are visible by the end of the chapter, which
 * annotations are shown, and the narration `text` (spoken by the AI voice-over and shown as captions/transcript).
 *
 * This file is imported by the app *and* by scripts/narration.mts under Node's type stripping, so keep it
 * self-contained: no imports, no enums, only erasable TypeScript.
 */

export type PatternFamily = "reversal" | "continuation";
export type Bias = "bullish" | "bearish";
/** [bar index, price] */
export type Anchor = [number, number];
export type Tone = "accent" | "info" | "neutral" | "danger";

export type Annotation =
  | { id: string; kind: "line"; from: Anchor; to: Anchor; extendTo?: number; tone: Tone; label?: string; dashed?: boolean; thick?: boolean }
  | { id: string; kind: "label"; at: number; text: string; place: "above" | "below" }
  | { id: string; kind: "zone"; range: [number, number]; label: string; tone: Tone }
  | { id: string; kind: "measure"; at: number; from: number; to: number; label: string; tone: Tone }
  | { id: string; kind: "marker"; at: Anchor; label: string; tone: Tone };

export type LessonStep = {
  id: string;
  title: string;
  /** Candles visible by the end of this step. */
  reveal: number;
  /** Annotations that appear in this step (they stay for later steps). */
  show: string[];
  /** Optional range of bars to spotlight during this step. */
  focus?: [number, number];
  /** Narration for the chapter — spoken by the voice-over and shown as captions. */
  text: string;
};

export type ChartPattern = {
  slug: string;
  name: string;
  family: PatternFamily;
  bias: Bias;
  summary: string;
  seed: number;
  bars: number;
  anchors: Anchor[];
  volumeSpikes: number[];
  annotations: Annotation[];
  steps: LessonStep[];
  identify: string[];
  confirm: string[];
  target: string;
  invalidation: string;
  mistakes: string[];
};

export const FAMILY_LABEL: Record<PatternFamily, string> = { reversal: "Reversal", continuation: "Continuation" };
export const BIAS_LABEL: Record<Bias, string> = { bullish: "Bullish", bearish: "Bearish" };

export const CHART_PATTERNS: ChartPattern[] = [
  // ─── Reversal ──────────────────────────────────────────────────────────────
  {
    slug: "head-and-shoulders",
    name: "Head and Shoulders",
    family: "reversal",
    bias: "bearish",
    summary: "Three peaks with the middle one highest. When the neckline breaks, an uptrend may be turning.",
    seed: 11,
    bars: 64,
    anchors: [
      [0, 78], [8, 88], [14, 99], [20, 91], [28, 108], [35, 91.5], [42, 99.5], [47, 93], [50, 89], [53, 91], [63, 75.5],
    ],
    volumeSpikes: [49],
    annotations: [
      { id: "trend", kind: "zone", range: [0, 13], label: "Prior uptrend", tone: "neutral" },
      { id: "ls", kind: "label", at: 14, text: "Left shoulder", place: "above" },
      { id: "head", kind: "label", at: 28, text: "Head", place: "above" },
      { id: "rs", kind: "label", at: 42, text: "Right shoulder", place: "above" },
      { id: "neck", kind: "line", from: [20, 91], to: [35, 91.5], extendTo: 57, tone: "info", label: "Neckline" },
      { id: "brk", kind: "marker", at: [49, 91.95], label: "Breakdown", tone: "danger" },
      { id: "retest", kind: "label", at: 53, text: "Retest", place: "above" },
      { id: "height", kind: "measure", at: 28, from: 91.27, to: 108, label: "Height", tone: "neutral" },
      { id: "tgt", kind: "measure", at: 59, from: 91.95, to: 75.2, label: "Measured target", tone: "accent" },
      { id: "invalid", kind: "line", from: [42, 99.5], to: [63, 99.5], tone: "danger", label: "Invalidation", dashed: true },
    ],
    steps: [
      {
        id: "s1", title: "The setup", reveal: 22, show: ["trend", "ls"],
        text: "Head and Shoulders is a reversal pattern that can appear after an uptrend. Price rallies, then pulls back. That first peak is the left shoulder.",
      },
      {
        id: "s2", title: "The head", reveal: 36, show: ["head"],
        text: "Next, buyers push to a higher high, the head. But price falls back to roughly the same level as the first pullback.",
      },
      {
        id: "s3", title: "Right shoulder", reveal: 45, show: ["rs"],
        text: "The next rally fails to reach the head. A lower high here is the first sign that buying pressure is fading.",
      },
      {
        id: "s4", title: "The neckline", reveal: 45, show: ["neck"], focus: [20, 44],
        text: "Join the two pullback lows and you get the neckline. Until price closes below it, this is only a possible pattern.",
      },
      {
        id: "s5", title: "Breakdown and retest", reveal: 55, show: ["brk", "retest"],
        text: "A decisive close below the neckline completes the pattern. Price often returns to test the old neckline, which may now act as resistance.",
      },
      {
        id: "s6", title: "Target and invalidation", reveal: 64, show: ["height", "tgt", "invalid"],
        text: "Traders measure from the head to the neckline and project that distance down from the breakdown. It is a reference, not a promise. A move back above the right shoulder invalidates the idea.",
      },
    ],
    identify: [
      "Appears after a clear uptrend — without a prior trend there is nothing to reverse.",
      "Three peaks: the middle one (the head) is the highest; the two shoulders are lower and roughly similar.",
      "A neckline joins the two pullback lows. It can be flat or gently sloped.",
      "Volume often fades on the right shoulder compared with the head.",
    ],
    confirm: [
      "A decisive close below the neckline — not just an intraday dip.",
      "Expanding volume on the breakdown adds weight to the signal.",
      "A failed retest of the neckline from below is a common second confirmation.",
    ],
    target:
      "Measure the vertical distance from the head to the neckline and project it down from the breakdown point. Treat it as a reference zone for planning, not a forecast.",
    invalidation: "A close back above the right-shoulder high means the pattern has failed.",
    mistakes: [
      "Calling the pattern before the neckline breaks.",
      "Forcing 'shoulders' that are wildly different in height or duration.",
      "Ignoring the bigger trend — in a strong uptrend many shoulders simply become pauses.",
    ],
  },
  {
    slug: "inverse-head-and-shoulders",
    name: "Inverse Head and Shoulders",
    family: "reversal",
    bias: "bullish",
    summary: "The mirror image: three troughs with the middle one lowest. A break above the neckline can end a downtrend.",
    seed: 23,
    bars: 64,
    anchors: [
      [0, 122], [8, 112], [14, 101], [20, 109], [28, 92], [35, 108.5], [42, 100.5], [47, 107], [50, 111], [53, 109], [63, 125],
    ],
    volumeSpikes: [49],
    annotations: [
      { id: "trend", kind: "zone", range: [0, 13], label: "Prior downtrend", tone: "neutral" },
      { id: "ls", kind: "label", at: 14, text: "Left shoulder", place: "below" },
      { id: "head", kind: "label", at: 28, text: "Head", place: "below" },
      { id: "rs", kind: "label", at: 42, text: "Right shoulder", place: "below" },
      { id: "neck", kind: "line", from: [20, 109], to: [35, 108.5], extendTo: 57, tone: "info", label: "Neckline" },
      { id: "brk", kind: "marker", at: [49, 108.03], label: "Breakout", tone: "accent" },
      { id: "retest", kind: "label", at: 53, text: "Retest", place: "below" },
      { id: "height", kind: "measure", at: 28, from: 108.73, to: 92, label: "Height", tone: "neutral" },
      { id: "tgt", kind: "measure", at: 59, from: 108.03, to: 124.8, label: "Measured target", tone: "accent" },
      { id: "invalid", kind: "line", from: [42, 100.5], to: [63, 100.5], tone: "danger", label: "Invalidation", dashed: true },
    ],
    steps: [
      {
        id: "s1", title: "The setup", reveal: 22, show: ["trend", "ls"],
        text: "The inverse Head and Shoulders is the mirror image: a possible bullish reversal after a downtrend. The first dip and bounce form the left shoulder.",
      },
      {
        id: "s2", title: "The head", reveal: 36, show: ["head"],
        text: "Sellers drive price to a lower low, the head, but they can't hold it. Price recovers to the earlier bounce level.",
      },
      {
        id: "s3", title: "Right shoulder", reveal: 45, show: ["rs"],
        text: "The next dip stops above the head. A higher low shows that selling pressure is drying up.",
      },
      {
        id: "s4", title: "The neckline", reveal: 45, show: ["neck"], focus: [20, 44],
        text: "The neckline connects the two bounce highs. It is the line buyers need to clear.",
      },
      {
        id: "s5", title: "Breakout and retest", reveal: 55, show: ["brk", "retest"],
        text: "A strong close above the neckline completes the pattern. A pullback that holds above the old neckline is a common second confirmation.",
      },
      {
        id: "s6", title: "Target and invalidation", reveal: 64, show: ["height", "tgt", "invalid"],
        text: "Project the head-to-neckline height upward from the breakout for a measured target. A close back below the right shoulder low would invalidate the setup.",
      },
    ],
    identify: [
      "Forms after a clear downtrend.",
      "Three troughs: the middle one (the head) is the lowest; the shoulders are higher and roughly similar.",
      "A neckline joins the two bounce highs between the troughs.",
      "Volume often expands as price rallies off the right shoulder.",
    ],
    confirm: [
      "A decisive close above the neckline.",
      "Rising volume on the breakout.",
      "A pullback that holds above the old neckline.",
    ],
    target:
      "Measure from the head up to the neckline and project that height above the breakout point. It marks a reference area, not a promise.",
    invalidation: "A close back below the right-shoulder low means the pattern has failed.",
    mistakes: [
      "Buying the right shoulder before any confirmation and calling it the pattern.",
      "Treating every three-dip range as an inverse Head and Shoulders.",
      "Placing the neckline through candle bodies chosen to fit the idea.",
    ],
  },
  {
    slug: "double-top",
    name: "Double Top",
    family: "reversal",
    bias: "bearish",
    summary: "Two failed attempts at the same high. A close below the valley between them completes the pattern.",
    seed: 37,
    bars: 64,
    anchors: [
      [0, 80], [10, 92], [18, 104], [24, 97], [28, 94], [33, 99], [38, 103.6], [43, 97], [46, 92.5], [49, 94], [63, 83.5],
    ],
    volumeSpikes: [45],
    annotations: [
      { id: "trend", kind: "zone", range: [0, 17], label: "Prior uptrend", tone: "neutral" },
      { id: "t1", kind: "label", at: 18, text: "Top 1", place: "above" },
      { id: "valley", kind: "line", from: [28, 94], to: [44, 94], extendTo: 57, tone: "info", label: "Valley low" },
      { id: "t2", kind: "label", at: 38, text: "Top 2", place: "above" },
      { id: "res", kind: "line", from: [18, 104], to: [38, 104], tone: "neutral", label: "Resistance", dashed: true },
      { id: "brk", kind: "marker", at: [45, 94], label: "Breakdown", tone: "danger" },
      { id: "height", kind: "measure", at: 33, from: 94, to: 104, label: "Height", tone: "neutral" },
      { id: "tgt", kind: "measure", at: 57, from: 94, to: 84, label: "Measured target", tone: "accent" },
      { id: "invalid", kind: "line", from: [38, 104.6], to: [63, 104.6], tone: "danger", label: "Invalidation", dashed: true },
    ],
    steps: [
      {
        id: "s1", title: "First peak", reveal: 24, show: ["trend", "t1"],
        text: "A double top forms after an uptrend, when price is rejected from the same area twice. Here is the first peak.",
      },
      {
        id: "s2", title: "The valley", reveal: 33, show: ["valley"],
        text: "Price pulls back to a valley. That valley low becomes the most important level in the pattern.",
      },
      {
        id: "s3", title: "Second peak", reveal: 43, show: ["t2", "res"],
        text: "Buyers try again but stall near the first peak. Two failures at one level tell you supply is waiting there.",
      },
      {
        id: "s4", title: "Breakdown", reveal: 50, show: ["brk"],
        text: "The pattern is only complete when price closes below the valley low. Before that, it's just a range.",
      },
      {
        id: "s5", title: "Target and invalidation", reveal: 64, show: ["height", "tgt", "invalid"],
        text: "The measured target is the height of the pattern, projected down from the breakdown. A close back above the peaks would cancel the pattern.",
      },
    ],
    identify: [
      "A prior uptrend, then two peaks at roughly the same level.",
      "A clear valley between the peaks — the low of that valley is the confirmation line.",
      "The second peak often shows weaker momentum or lighter volume than the first.",
    ],
    confirm: [
      "A close below the valley low.",
      "Expanding volume on the breakdown.",
      "The old valley low acting as resistance on any retest.",
    ],
    target: "Project the distance from the peaks to the valley low downward from the breakdown point.",
    invalidation: "A close above the higher of the two peaks.",
    mistakes: [
      "Selling the second peak and calling it a double top before the valley breaks.",
      "Expecting both peaks to match to the paisa — 'roughly the same area' is enough.",
      "Ignoring time: peaks a few candles apart are usually just noise.",
    ],
  },
  {
    slug: "double-bottom",
    name: "Double Bottom",
    family: "reversal",
    bias: "bullish",
    summary: "Two tests of the same low that hold. A close above the peak between them completes the pattern.",
    seed: 41,
    bars: 64,
    anchors: [
      [0, 120], [10, 108], [18, 96], [24, 103], [28, 106], [33, 101], [38, 96.4], [43, 103], [46, 107.5], [49, 106], [63, 116.5],
    ],
    volumeSpikes: [45],
    annotations: [
      { id: "trend", kind: "zone", range: [0, 17], label: "Prior downtrend", tone: "neutral" },
      { id: "b1", kind: "label", at: 18, text: "Bottom 1", place: "below" },
      { id: "peak", kind: "line", from: [28, 106], to: [44, 106], extendTo: 57, tone: "info", label: "Middle peak" },
      { id: "b2", kind: "label", at: 38, text: "Bottom 2", place: "below" },
      { id: "sup", kind: "line", from: [18, 96], to: [38, 96], tone: "neutral", label: "Support", dashed: true },
      { id: "brk", kind: "marker", at: [45, 106], label: "Breakout", tone: "accent" },
      { id: "height", kind: "measure", at: 33, from: 106, to: 96, label: "Height", tone: "neutral" },
      { id: "tgt", kind: "measure", at: 57, from: 106, to: 116, label: "Measured target", tone: "accent" },
      { id: "invalid", kind: "line", from: [38, 95.4], to: [63, 95.4], tone: "danger", label: "Invalidation", dashed: true },
    ],
    steps: [
      {
        id: "s1", title: "First bottom", reveal: 24, show: ["trend", "b1"],
        text: "A double bottom can mark the end of a downtrend. Price falls to a low and bounces. That's the first bottom.",
      },
      {
        id: "s2", title: "The middle peak", reveal: 33, show: ["peak"],
        text: "The bounce stalls at a peak between the two lows. Mark it: this is the line that confirms the pattern.",
      },
      {
        id: "s3", title: "Second bottom", reveal: 43, show: ["b2", "sup"],
        text: "Sellers return but can't push below the first low. Demand is holding at the same area.",
      },
      {
        id: "s4", title: "Breakout", reveal: 50, show: ["brk"],
        text: "A close above the middle peak completes the double bottom. Look for volume to expand as it breaks.",
      },
      {
        id: "s5", title: "Target and invalidation", reveal: 64, show: ["height", "tgt", "invalid"],
        text: "Project the pattern's height upward from the breakout for a reference target. A close back below the lows means the idea has failed.",
      },
    ],
    identify: [
      "A prior downtrend, then two lows at roughly the same level.",
      "A clear peak between the lows — its high is the confirmation line.",
      "Selling pressure on the second low is often lighter than on the first.",
    ],
    confirm: [
      "A close above the middle peak.",
      "Expanding volume on the breakout.",
      "The old peak acting as support on a pullback.",
    ],
    target: "Project the distance from the lows up to the middle peak above the breakout point.",
    invalidation: "A close below the lower of the two bottoms.",
    mistakes: [
      "Buying the second low and assuming the pattern is done.",
      "Ignoring a still-falling broader trend.",
      "Treating two lows a handful of candles apart as a meaningful base.",
    ],
  },

  // ─── Continuation ──────────────────────────────────────────────────────────
  {
    slug: "ascending-triangle",
    name: "Ascending Triangle",
    family: "continuation",
    bias: "bullish",
    summary: "A flat ceiling with rising lows. Buyers press harder each time until the ceiling gives way — or doesn't.",
    seed: 53,
    bars: 64,
    anchors: [
      [0, 80], [6, 90], [12, 100], [17, 89], [24, 100], [29, 93.5], [36, 100], [40, 97], [43, 100.4], [45, 103.5], [48, 101], [63, 112],
    ],
    volumeSpikes: [44],
    annotations: [
      { id: "trend", kind: "zone", range: [0, 11], label: "Prior uptrend", tone: "neutral" },
      { id: "res", kind: "line", from: [12, 100], to: [36, 100], extendTo: 47, tone: "info", label: "Flat resistance" },
      { id: "sup", kind: "line", from: [17, 89], to: [40, 97], extendTo: 44, tone: "accent", label: "Rising lows" },
      { id: "brk", kind: "marker", at: [44, 100.6], label: "Breakout", tone: "accent" },
      { id: "height", kind: "measure", at: 17, from: 89, to: 100, label: "Height", tone: "neutral" },
      { id: "tgt", kind: "measure", at: 56, from: 100, to: 111, label: "Measured target", tone: "accent" },
      { id: "invalid", kind: "line", from: [40, 97], to: [63, 97], tone: "danger", label: "Invalidation", dashed: true },
    ],
    steps: [
      {
        id: "s1", title: "A flat ceiling", reveal: 26, show: ["trend", "res"],
        text: "An ascending triangle often forms as a pause inside an uptrend. Price keeps hitting the same ceiling, a flat resistance line.",
      },
      {
        id: "s2", title: "Rising lows", reveal: 41, show: ["sup"],
        text: "Each pullback ends higher than the last. Rising lows show buyers stepping in earlier every time.",
      },
      {
        id: "s3", title: "The squeeze", reveal: 41, show: [], focus: [12, 40],
        text: "Flat top, rising bottom: the range gets tighter. Something has to give, but direction is only confirmed by the breakout.",
      },
      {
        id: "s4", title: "Breakout", reveal: 50, show: ["brk"],
        text: "A close above resistance on expanding volume is the classic breakout. The old ceiling often becomes the new floor.",
      },
      {
        id: "s5", title: "Target and invalidation", reveal: 64, show: ["height", "tgt", "invalid"],
        text: "The measured target uses the widest part of the triangle, projected up from the breakout. If price falls back below the last rising low, the setup has failed.",
      },
    ],
    identify: [
      "At least two touches of a horizontal resistance level.",
      "At least two higher lows forming a rising lower boundary.",
      "Usually appears within an existing uptrend; volume tends to contract as the triangle tightens.",
    ],
    confirm: [
      "A decisive close above the flat resistance.",
      "Volume expanding on the breakout candle.",
      "Former resistance holding as support on a pullback.",
    ],
    target: "Take the height of the triangle at its widest point and project it above the breakout level.",
    invalidation: "A close below the most recent higher low, or back inside the triangle well below resistance.",
    mistakes: [
      "Entering on the third touch of resistance, before any breakout.",
      "Drawing the rising line through only one low.",
      "Trusting a breakout on thin volume late in the session.",
    ],
  },
  {
    slug: "descending-triangle",
    name: "Descending Triangle",
    family: "continuation",
    bias: "bearish",
    summary: "A flat floor with falling highs. Sellers get more aggressive with each bounce until the floor breaks.",
    seed: 67,
    bars: 64,
    anchors: [
      [0, 120], [6, 110], [12, 100], [17, 111], [24, 100], [29, 106.5], [36, 100], [40, 103], [43, 99.6], [45, 96.5], [48, 99], [63, 88],
    ],
    volumeSpikes: [44],
    annotations: [
      { id: "trend", kind: "zone", range: [0, 11], label: "Prior downtrend", tone: "neutral" },
      { id: "sup", kind: "line", from: [12, 100], to: [36, 100], extendTo: 47, tone: "info", label: "Flat support" },
      { id: "res", kind: "line", from: [17, 111], to: [40, 103], extendTo: 44, tone: "neutral", label: "Falling highs" },
      { id: "brk", kind: "marker", at: [44, 99.4], label: "Breakdown", tone: "danger" },
      { id: "height", kind: "measure", at: 17, from: 100, to: 111, label: "Height", tone: "neutral" },
      { id: "tgt", kind: "measure", at: 56, from: 100, to: 89, label: "Measured target", tone: "accent" },
      { id: "invalid", kind: "line", from: [40, 103], to: [63, 103], tone: "danger", label: "Invalidation", dashed: true },
    ],
    steps: [
      {
        id: "s1", title: "A flat floor", reveal: 26, show: ["trend", "sup"],
        text: "A descending triangle is the bearish cousin: a pause in a downtrend where price keeps landing on the same floor.",
      },
      {
        id: "s2", title: "Falling highs", reveal: 41, show: ["res"],
        text: "Each bounce peaks lower than the one before. Falling highs mean sellers are getting more aggressive.",
      },
      {
        id: "s3", title: "Breakdown", reveal: 50, show: ["brk"],
        text: "A decisive close below the floor completes the pattern. Former support can now act as resistance.",
      },
      {
        id: "s4", title: "Target and invalidation", reveal: 64, show: ["height", "tgt", "invalid"],
        text: "Project the triangle's height down from the breakdown for a reference target. A move back above the last lower high invalidates it.",
      },
    ],
    identify: [
      "At least two touches of a horizontal support level.",
      "At least two lower highs forming a falling upper boundary.",
      "Usually appears within an existing downtrend.",
    ],
    confirm: [
      "A decisive close below the flat support.",
      "Volume expanding on the breakdown.",
      "Former support rejecting price on a retest.",
    ],
    target: "Take the height of the triangle at its widest point and project it below the breakdown level.",
    invalidation: "A close above the most recent lower high.",
    mistakes: [
      "Assuming support will always break — floors also hold.",
      "Shorting inside the triangle before confirmation.",
      "Ignoring a strong uptrend on the higher timeframe.",
    ],
  },
  {
    slug: "bull-flag",
    name: "Bull Flag",
    family: "continuation",
    bias: "bullish",
    summary: "A sharp rally, then a tight, gently falling channel. A break of the channel can resume the move.",
    seed: 79,
    bars: 64,
    anchors: [
      [0, 82], [4, 84.5], [8, 83], [18, 101], [22, 97.5], [25, 99.25], [29, 95.5], [32, 97.5], [36, 93.8], [39, 95.2], [41, 97.8], [45, 102], [48, 100.8], [63, 114],
    ],
    volumeSpikes: [10, 13, 40],
    annotations: [
      { id: "pole", kind: "line", from: [8, 83], to: [18, 101], tone: "accent", label: "Flagpole", thick: true },
      { id: "flag", kind: "zone", range: [18, 39], label: "Flag", tone: "neutral" },
      { id: "upper", kind: "line", from: [18, 101], to: [32, 97.5], extendTo: 41, tone: "info" },
      { id: "lower", kind: "line", from: [22, 97.5], to: [36, 93.8], extendTo: 40, tone: "info" },
      { id: "brk", kind: "marker", at: [40, 95.5], label: "Breakout", tone: "accent" },
      { id: "poleM", kind: "measure", at: 13, from: 83, to: 101, label: "Pole", tone: "neutral" },
      { id: "tgt", kind: "measure", at: 53, from: 95.5, to: 113.5, label: "Measured target", tone: "accent" },
      { id: "invalid", kind: "line", from: [36, 93.8], to: [63, 93.8], tone: "danger", label: "Invalidation", dashed: true },
    ],
    steps: [
      {
        id: "s1", title: "The flagpole", reveal: 19, show: ["pole"],
        text: "A bull flag starts with a flagpole: a sharp, fast rally with strong participation.",
      },
      {
        id: "s2", title: "The flag", reveal: 39, show: ["flag", "upper", "lower"],
        text: "Then price drifts lower in a tight, orderly channel. This is the flag: a pause, not a reversal, as long as it stays shallow.",
      },
      {
        id: "s3", title: "What healthy looks like", reveal: 39, show: [], focus: [18, 38],
        text: "Healthy flags retrace only a small part of the pole, and volume usually quietens while the flag forms.",
      },
      {
        id: "s4", title: "Breakout", reveal: 48, show: ["brk"],
        text: "A close above the upper flag line signals the trend may be resuming. Volume picking up here supports the move.",
      },
      {
        id: "s5", title: "Target and invalidation", reveal: 64, show: ["poleM", "tgt", "invalid"],
        text: "The flagpole's length, projected from the breakout, gives a measured target. A break below the flag's low means the setup is no longer valid.",
      },
    ],
    identify: [
      "A steep, near-vertical rally (the pole) on strong volume.",
      "A short, tight channel sloping gently down or sideways (the flag).",
      "The flag usually retraces less than half of the pole.",
    ],
    confirm: [
      "A close above the upper flag line.",
      "Volume returning on the breakout after quiet trading inside the flag.",
    ],
    target: "Project the length of the flagpole upward from the breakout point.",
    invalidation: "A close below the lowest point of the flag.",
    mistakes: [
      "Calling any pullback a flag — without a sharp pole there is no flag.",
      "Accepting deep, sloppy pullbacks that erase most of the pole.",
      "Chasing far above the breakout instead of waiting for structure.",
    ],
  },
  {
    slug: "cup-and-handle",
    name: "Cup and Handle",
    family: "continuation",
    bias: "bullish",
    summary: "A rounded, U-shaped base back to an old high, a short pause, then a break above the rim.",
    seed: 97,
    bars: 64,
    anchors: [
      [0, 86], [6, 100], [12, 91.67], [18, 86.67], [24, 85], [30, 86.67], [36, 91.67], [42, 100], [46, 97.6], [49, 96.5], [51, 98.4], [54, 101.8], [57, 100.9], [63, 114.5],
    ],
    volumeSpikes: [53],
    annotations: [
      { id: "cup", kind: "zone", range: [6, 42], label: "Cup", tone: "neutral" },
      { id: "rim", kind: "line", from: [6, 100], to: [42, 100], extendTo: 58, tone: "info", label: "Rim / resistance" },
      { id: "handle", kind: "zone", range: [42, 52], label: "Handle", tone: "info" },
      { id: "brk", kind: "marker", at: [53, 100.2], label: "Breakout", tone: "accent" },
      { id: "depth", kind: "measure", at: 24, from: 100, to: 85, label: "Depth", tone: "neutral" },
      { id: "tgt", kind: "measure", at: 60, from: 100, to: 115, label: "Measured target", tone: "accent" },
      { id: "invalid", kind: "line", from: [49, 96.5], to: [63, 96.5], tone: "danger", label: "Invalidation", dashed: true },
    ],
    steps: [
      {
        id: "s1", title: "Left side of the cup", reveal: 25, show: [],
        text: "A cup and handle begins with a rounded decline from a prior high. This is the left side of the cup.",
      },
      {
        id: "s2", title: "The cup", reveal: 43, show: ["cup", "rim"],
        text: "Price curves back up to the old high, completing a U-shaped cup. A rounded base suggests a gradual shift from selling to buying.",
      },
      {
        id: "s3", title: "The handle", reveal: 52, show: ["handle"],
        text: "Near the rim, price dips briefly in a small handle. A shallow handle in the upper part of the cup is the cleaner version.",
      },
      {
        id: "s4", title: "Breakout", reveal: 58, show: ["brk"],
        text: "The pattern confirms with a close above the rim, ideally on rising volume.",
      },
      {
        id: "s5", title: "Target and invalidation", reveal: 64, show: ["depth", "tgt", "invalid"],
        text: "Project the cup's depth above the rim for a reference target. A drop below the handle's low invalidates the setup.",
      },
    ],
    identify: [
      "A rounded, U-shaped base rather than a sharp V.",
      "Both sides of the cup reach roughly the same level (the rim).",
      "A short handle that pulls back gently, staying in the upper part of the cup.",
    ],
    confirm: [
      "A close above the rim / handle high.",
      "Volume expanding as price clears the rim.",
    ],
    target: "Project the depth of the cup (rim to bottom) above the rim.",
    invalidation: "A close below the low of the handle.",
    mistakes: [
      "Accepting a deep handle that falls into the lower half of the cup.",
      "Treating a sharp V-shaped bounce as a cup.",
      "Buying inside the handle without any confirmation.",
    ],
  },
];

export function getChartPattern(slug: string): ChartPattern | undefined {
  return CHART_PATTERNS.find((p) => p.slug === slug);
}
