"use client";

import { useMemo, useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { simulatedBars } from "./sim-data";

type Exercise = {
  id: string;
  prompt: string;
  range?: [number, number];
  highlight?: number[];
  options: string[];
  answer: number;
  explanation: string;
};

const EXERCISES: Exercise[] = [
  {
    id: "structure",
    prompt: "Look at the swing points in this section. Which structure does it show?",
    range: [0, 60],
    options: ["Higher highs and higher lows", "Lower highs and lower lows", "A sideways range"],
    answer: 0,
    explanation: "Each peak clears the previous one and each pullback stops above the previous low — the structural definition of an uptrend.",
  },
  {
    id: "doji",
    prompt: "The highlighted candle opened and closed at almost the same price. What is it called?",
    range: [64, 76],
    highlight: [70],
    options: ["Marubozu", "Doji", "Bullish engulfing"],
    answer: 1,
    explanation: "A doji has a tiny body: neither side made progress over the session. On its own it signals indecision, not direction.",
  },
  {
    id: "double-bottom",
    prompt: "Price fell to a similar low twice, with a rally in between. Which pattern is forming?",
    range: [62, 102],
    highlight: [70, 90],
    options: ["Head and shoulders", "Double bottom", "Breakout and retest"],
    answer: 1,
    explanation: "Two lows near the same price separated by a rally form a potential double bottom. It is usually treated as confirmed only after a close above the neckline.",
  },
  {
    id: "retest",
    prompt: "Price broke above an old resistance zone, then returned to it. What do analysts call that return?",
    range: [96, 122],
    highlight: [116],
    options: ["A retest", "A gap", "A divergence"],
    answer: 0,
    explanation: "Returning to a broken level is a retest. Old resistance sometimes acts as support — and sometimes fails, which is why plans include an exit.",
  },
  {
    id: "sizing",
    prompt: "Practice account ₹50,000. You risk 1% per idea. Planned entry ₹250, stop ₹240. How many shares fit the plan?",
    options: ["20 shares", "50 shares", "200 shares"],
    answer: 1,
    explanation: "1% of ₹50,000 is ₹500. Risk per share is ₹250 − ₹240 = ₹10. ₹500 ÷ ₹10 = 50 shares. (A worked example for learning the arithmetic — not a recommendation.)",
  },
];

function MiniChart({ range, highlight = [] }: { range: [number, number]; highlight?: number[] }) {
  const bars = useMemo(() => simulatedBars().slice(range[0], range[1] + 1), [range]);
  const W = 520;
  const H = 150;
  const lo = Math.min(...bars.map((b) => b.l));
  const hi = Math.max(...bars.map((b) => b.h));
  const step = W / bars.length;
  const y = (p: number) => 10 + ((hi - p) / (hi - lo)) * (H - 20);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Simulated chart excerpt for this exercise">
      {bars.map((b, k) => {
        const up = b.c >= b.o;
        const x = step * (k + 0.5);
        const hl = highlight.includes(b.i);
        return (
          <g key={b.i}>
            {hl && <rect x={x - step * 0.7} y="2" width={step * 1.4} height={H - 4} rx="4" fill="color-mix(in srgb, var(--accent) 12%, transparent)" stroke="color-mix(in srgb, var(--accent) 50%, transparent)" strokeDasharray="3 3" />}
            <line x1={x} x2={x} y1={y(b.h)} y2={y(b.l)} stroke={up ? "var(--profit)" : "var(--loss)"} strokeOpacity="0.8" />
            <rect x={x - step * 0.3} y={y(Math.max(b.o, b.c))} width={step * 0.6} height={Math.max(1.5, Math.abs(y(b.o) - y(b.c)))} rx="1.5" fill={up ? "var(--profit)" : "var(--loss)"} stroke="none" strokeOpacity="0.6" />
          </g>
        );
      })}
    </svg>
  );
}

export function PracticeExercises() {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const done = Object.keys(answers).length;
  const score = EXERCISES.filter((e) => answers[e.id] === e.answer).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="mono text-[12px] uppercase tracking-[0.16em] text-muted">
          {done}/{EXERCISES.length} answered · <span className="text-brand">{score} correct</span>
        </p>
        {done > 0 && (
          <button type="button" onClick={() => setAnswers({})} className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg">
            <RotateCcw className="size-3.5" aria-hidden /> Start again
          </button>
        )}
      </div>
      <ol className="mt-6 grid gap-5 lg:grid-cols-2">
        {EXERCISES.map((ex, idx) => {
          const chosen = answers[ex.id];
          const answered = chosen !== undefined;
          return (
            <li key={ex.id} className="panel flex flex-col p-5 md:p-7">
              <fieldset disabled={answered} className="flex flex-1 flex-col">
                <legend className="text-[15.5px] leading-snug text-fg">
                  <span className="mono mr-2 text-[12px] text-brand">Q{idx + 1}</span>
                  {ex.prompt}
                </legend>
                {ex.range && (
                  <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-bg-deep/60 p-2">
                    <MiniChart range={ex.range} highlight={ex.highlight} />
                  </div>
                )}
                <div className="mt-4 grid gap-2" role="radiogroup" aria-label={`Answers for question ${idx + 1}`}>
                  {ex.options.map((opt, k) => {
                    const isRight = k === ex.answer;
                    const isChosen = chosen === k;
                    return (
                      <button
                        key={opt}
                        type="button"
                        role="radio"
                        aria-checked={isChosen}
                        onClick={() => setAnswers((a) => ({ ...a, [ex.id]: k }))}
                        className={cn(
                          "flex min-h-11 items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-[14px] transition-colors",
                          !answered && "border-line-strong hover:border-accent/50 hover:bg-ink/[0.03]",
                          answered && isRight && "border-accent/60 bg-accent/10 text-fg",
                          answered && isChosen && !isRight && "border-danger/60 bg-danger/10 text-fg",
                          answered && !isChosen && !isRight && "border-line text-muted",
                        )}
                      >
                        {opt}
                        {answered && isRight && <Check className="size-4 shrink-0 text-brand" aria-label="Correct answer" />}
                        {answered && isChosen && !isRight && <X className="size-4 shrink-0 text-danger" aria-label="Your answer" />}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div aria-live="polite">
                {answered && (
                  <p className={cn("mt-4 rounded-xl p-3.5 text-[13.5px] leading-relaxed", chosen === ex.answer ? "bg-accent/[0.07] text-fg/90" : "bg-ink/[0.03] text-fg/85")}>
                    <strong className="font-medium">{chosen === ex.answer ? "Correct. " : "Not quite. "}</strong>
                    {ex.explanation}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
