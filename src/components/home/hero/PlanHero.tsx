"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight } from "lucide-react";
import {
  buildPath,
  CHART_X1,
  EXAMPLE_PLAN,
  inr,
  LEVELS,
  planFigures,
  PLAN_X0,
  priceAt,
  RISK_MAX,
  RISK_MIN,
  RISK_STEP,
  RISK_STEPS,
  toPathD,
  VIEW,
  type Outcome,
  type Point,
} from "./plan-hero-data";

/**
 * Homepage hero, "Build Skills. Develop Discipline. Master Trading.", beside an example trade plan.
 * The chart walks an illustrative price from its history into the plan and on to either the target (+2R) or the
 * stop (−1R); runs alternate, because planned losses are part of the method. The trade-plan card is a working
 * position-size calculator: it cycles through 0.5%, 1% and 2% risk until the visitor takes the slider.
 * Everything here is simulated and labelled as such.
 */

const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const readReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const RUNS: { seed: number; outcome: Outcome }[] = [
  { seed: 7, outcome: "target" },
  { seed: 12, outcome: "stop" },
  { seed: 21, outcome: "target" },
];
const RUN_MS = 9000;
const fmtPct = (r: number) => String(Number(r.toFixed(2)));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export function PlanHero() {
  const reduced = useSyncExternalStore(subscribeReduced, readReduced, () => false);
  const sectionRef = useRef<HTMLElement>(null);
  const visible = useRef(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={sectionRef} aria-labelledby="hero-title" className="relative overflow-hidden bg-bg-deep">
      <div
        aria-hidden
        className="grid-lines pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(70%_65%_at_72%_42%,black,transparent)]"
      />
      <div className="container-x relative grid min-h-[100svh] content-center gap-10 pb-12 pt-[calc(var(--nav-h)+28px)] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-center lg:gap-14 lg:pb-16">
        {/* copy */}
        <div>
          <p className="hero-rise eyebrow flex items-center gap-2.5 text-fg/70" style={{ animationDelay: "0ms" }}>
            <span className="size-1.5 rounded-full bg-accent" aria-hidden />
            MES Institute
            <span className="hidden text-muted sm:inline">/&nbsp;&nbsp;Stock market education</span>
          </p>

          <h1 id="hero-title" className="plan-hero-title mt-5 lg:mt-6">
            <span className="hero-line" style={{ animationDelay: "120ms" }}>
              Build Skills.
            </span>
            <span className="hero-line" style={{ animationDelay: "220ms" }}>
              Develop Discipline.
            </span>
            <span className="hero-line text-brand" style={{ animationDelay: "320ms" }}>
              Master Trading.
            </span>
          </h1>

          <p className="hero-rise mt-6 max-w-[31rem] text-[16px] leading-relaxed text-muted md:text-[17.5px]" style={{ animationDelay: "440ms" }}>
            <span className="font-medium text-fg">Know your exit before you enter.</span> Learn to read price, size
            every position and set your stop-loss first, with practical lessons from beginner to advanced.
          </p>

          <div className="hero-rise mt-8 flex flex-col gap-3 sm:flex-row sm:items-center" style={{ animationDelay: "540ms" }}>
            <Link
              href="/courses"
              className="group inline-flex h-[52px] items-center justify-center gap-3 rounded-[14px] bg-accent px-6 text-[15px] font-medium text-accent-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--accent)_50%,transparent),0_18px_44px_-14px_color-mix(in_srgb,var(--accent)_70%,transparent)] transition-[background-color,box-shadow] duration-300 hover:bg-[#5CE994]"
            >
              Explore Courses
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link
              href="/about"
              className="group inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] border border-line-strong bg-card px-6 text-[15px] text-fg transition-colors duration-300 hover:border-accent/60"
            >
              Discover MES Institute
              <ArrowRight className="size-4 -rotate-45 text-muted transition-colors duration-300 group-hover:text-brand" aria-hidden />
            </Link>
          </div>

          <ul className="hero-rise mono mt-9 flex flex-wrap gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.16em] text-muted" style={{ animationDelay: "660ms" }}>
            {["Exit planned first", "Fixed % risk", "Every trade reviewed"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="size-1 rounded-full bg-brand" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* example plan */}
        <div>
          <PlanVisual reduced={reduced} visible={visible} />
          <p className="mono mt-4 text-[10px] uppercase tracking-[0.14em] text-muted sm:text-right lg:mt-10">
            Illustration · simulated prices · not a trade signal
          </p>
        </div>
      </div>
    </section>
  );
}

function PlanVisual({ reduced, visible }: { reduced: boolean; visible: React.RefObject<boolean> }) {
  const [riskPct, setRiskPct] = useState(1);
  const [touched, setTouched] = useState(false);
  const fig = planFigures(riskPct);
  const qty = useTweened(fig.quantity, reduced);

  // Cycle the risk setting until the visitor takes the slider.
  useEffect(() => {
    if (touched || reduced) return;
    let i = 1;
    const id = window.setInterval(() => {
      if (!visible.current || document.hidden) return;
      i = (i + 1) % RISK_STEPS.length;
      setRiskPct(RISK_STEPS[i]);
    }, 2800);
    return () => window.clearInterval(id);
  }, [touched, reduced, visible]);

  const fillPct = ((riskPct - RISK_MIN) / (RISK_MAX - RISK_MIN)) * 100;

  return (
    <div className="relative">
      <PlanChart reduced={reduced} visible={visible} />

      <div className="hero-rise relative z-10 mx-auto -mt-[14%] w-[94%] sm:absolute sm:bottom-[-10%] sm:left-0 sm:mt-0 sm:w-[min(320px,48%)]" style={{ animationDelay: "700ms" }}>
        <div className="rounded-2xl border border-line bg-card p-4 shadow-[0_24px_60px_-24px_hsl(var(--shadow-color)/calc(0.7*var(--shadow-k)))] sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow !text-[10.5px]">Trade plan</p>
            <span className="mono rounded-full border border-profit/25 bg-profit-soft px-2.5 py-0.5 text-[10px] uppercase tracking-[0.14em] text-brand">
              Example
            </span>
          </div>

          <div className="mt-4 grid gap-2.5 text-[13px]">
            <Row label="Capital" value={inr(EXAMPLE_PLAN.capital)} />
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="hero-risk" className="text-muted">
                  Risk per trade
                </label>
                <span className="mono tabular-nums text-fg">
                  {fmtPct(riskPct)}% · {inr(fig.riskAmount)}
                </span>
              </div>
              <input
                id="hero-risk"
                type="range"
                min={RISK_MIN}
                max={RISK_MAX}
                step={RISK_STEP}
                value={riskPct}
                onPointerDown={() => setTouched(true)}
                onFocus={() => setTouched(true)}
                onChange={(e) => {
                  setTouched(true);
                  setRiskPct(Number(e.target.value));
                }}
                aria-valuetext={`${riskPct}% of capital, ${inr(fig.riskAmount)}`}
                className="hero-range mt-2 w-full"
                style={{ ["--fill" as string]: `${fillPct}%` }}
              />
            </div>
            <Row label="Entry / stop" value={`${inr(EXAMPLE_PLAN.entry, 2)} / ${inr(EXAMPLE_PLAN.stop, 2)}`} />
            <div className="mt-1 flex items-end justify-between gap-3 border-t border-line pt-3">
              <span className="text-muted">Quantity</span>
              <p className="font-display text-[30px] leading-none tracking-[-0.04em] text-fg tabular-nums" aria-live={touched ? "polite" : "off"}>
                {qty}
                <span className="ml-1.5 font-sans text-[12px] tracking-normal text-muted">shares</span>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[12px]">
              <div className="rounded-xl bg-loss-soft px-3 py-2">
                <span className="text-fg/70">If stopped (−1R)</span>
                <p className="mono mt-0.5 tabular-nums" style={{ color: LOSS_TEXT }}>−{inr(fig.lossIfStopped, 2)}</p>
              </div>
              <div className="rounded-xl bg-profit-soft px-3 py-2">
                <span className="text-fg/70">At target (2R)</span>
                <p className="mono mt-0.5 tabular-nums text-brand">+{inr(fig.gainAtTarget, 2)}</p>
              </div>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-muted">Example figures to show the method. Not a recommendation.</p>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-muted">{label}</span>
      <p className="mono tabular-nums text-fg">{value}</p>
    </div>
  );
}

/** Eases a displayed whole number toward its new value (instantly with reduced motion). */
function useTweened(value: number, reduced: boolean) {
  const [shown, setShown] = useState(value);
  const fromRef = useRef(value);
  useEffect(() => {
    if (reduced) {
      fromRef.current = value;
      return;
    }
    const from = fromRef.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 700);
      const v = Math.round(from + (value - from) * ease(k));
      fromRef.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);
  return reduced ? value : shown;
}

/** Loss red nudged toward the text colour: readable on the pale loss-soft fill in both themes. */
const LOSS_TEXT = "color-mix(in srgb, var(--loss) 80%, var(--fg))";

function PlanChart({ reduced, visible }: { reduced: boolean; visible: React.RefObject<boolean> }) {
  const pathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGGElement>(null);
  const priceRef = useRef<SVGTextElement>(null);
  const hitRef = useRef<SVGGElement>(null);
  const stopHitRef = useRef<SVGGElement>(null);
  const runs = useRef<Point[][]>(RUNS.map((r) => buildPath(r.seed, r.outcome)));

  useEffect(() => {
    const path = pathRef.current;
    const dot = dotRef.current;
    const price = priceRef.current;
    const hit = hitRef.current;
    const stopHit = stopHitRef.current;
    if (!path || !dot || !price || !hit || !stopHit) return;

    const show = (pts: Point[], f: number, outcome: Outcome, done: boolean, fade: number) => {
      const i = Math.floor(f);
      const frac = f - i;
      const head: Point =
        i < pts.length - 1 ? [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * frac, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * frac] : pts[pts.length - 1];
      path.setAttribute("d", toPathD([...pts.slice(0, i + 1), head]));
      dot.setAttribute("transform", `translate(${head[0].toFixed(1)} ${head[1].toFixed(1)})`);
      price.textContent = inr(priceAt(head[1]), 2);
      path.style.opacity = dot.style.opacity = String(fade);
      hit.style.opacity = String(done && outcome === "target" ? fade : 0);
      stopHit.style.opacity = String(done && outcome === "stop" ? fade : 0);
    };

    if (reduced) {
      const pts = runs.current[0];
      show(pts, pts.length - 1, "target", true, 1);
      return;
    }

    let raf = 0;
    let elapsed = 0;
    let last = performance.now();
    const loop = (now: number) => {
      // rAF timestamps are frame start times and can be earlier than the performance.now() taken above
      const dt = Math.max(0, Math.min(100, now - last));
      last = now;
      if (visible.current && !document.hidden) {
        elapsed += dt;
        const runIdx = Math.floor(elapsed / RUN_MS) % RUNS.length;
        const t = (elapsed % RUN_MS) / RUN_MS;
        const pts = runs.current[runIdx];
        const draw = ease(Math.min(1, t / 0.78));
        const fade = t > 0.94 ? 1 - (t - 0.94) / 0.06 : Math.min(1, t / 0.04);
        show(pts, draw * (pts.length - 1), RUNS[runIdx].outcome, t >= 0.78, fade);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduced, visible]);

  const z0 = PLAN_X0;
  const zw = CHART_X1 - PLAN_X0;
  const labelX = CHART_X1;
  // phones crop the left of the history (slice) so the plan and its labels render larger
  return (
    <div className="relative aspect-[460/420] w-full sm:aspect-[600/420]">
      <svg
        viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-0 size-full overflow-visible"
        aria-hidden
      >
        {/* faint price grid */}
        {[48, 106, 164, 222, 280, 338, 396].map((gy) => (
          <line key={gy} x1={20} x2={580} y1={gy} y2={gy} stroke="var(--line)" strokeWidth="1" />
        ))}
        {/* plan zones grow out of the entry line */}
        <rect className="plan-zone plan-zone-up" x={z0} y={LEVELS.target} width={zw} height={LEVELS.entry - LEVELS.target} fill="var(--profit-soft)" />
        <rect className="plan-zone plan-zone-down" x={z0} y={LEVELS.entry} width={zw} height={LEVELS.stop - LEVELS.entry} fill="var(--loss-soft)" />
        <line className="plan-line" pathLength={1} x1={z0} x2={CHART_X1} y1={LEVELS.target} y2={LEVELS.target} stroke="var(--profit)" strokeWidth="1.6" />
        <line className="plan-line" pathLength={1} x1={z0} x2={CHART_X1} y1={LEVELS.stop} y2={LEVELS.stop} stroke="var(--loss)" strokeWidth="1.6" />
        <line x1={z0} x2={CHART_X1} y1={LEVELS.entry} y2={LEVELS.entry} stroke="var(--fg)" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="4 5" />

        <g className="mono hero-rise" style={{ animationDelay: "500ms" }} fontSize="11" letterSpacing="0.06em">
          <text className="plan-label" x={labelX} y={LEVELS.target - 9} textAnchor="end" fill="var(--brand)">
            TARGET {inr(planFigures(1).target, 2)} · 2R
          </text>
          <text className="plan-label" x={labelX} y={LEVELS.entry - 9} textAnchor="end" fill="var(--fg)" fillOpacity="0.7">
            ENTRY {inr(EXAMPLE_PLAN.entry, 2)}
          </text>
          <text className="plan-label" x={labelX} y={LEVELS.stop + 18} textAnchor="end" fill={LOSS_TEXT}>
            STOP {inr(EXAMPLE_PLAN.stop, 2)} · 1R
          </text>
        </g>

        <path ref={pathRef} fill="none" stroke="var(--fg)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        <g ref={dotRef} transform={`translate(${PLAN_X0} ${LEVELS.entry})`} style={{ opacity: 0 }}>
          <circle r="9" fill="var(--accent)" opacity="0.22" />
          <circle r="4.5" fill="var(--accent)" stroke="var(--card)" strokeWidth="2" />
          <text ref={priceRef} className="mono" x="10" y="-12" fontSize="11" fill="var(--fg)" />
        </g>

        <g ref={hitRef} className="plan-tag plan-tag-up" style={{ opacity: 0, transition: "opacity 300ms ease" }}>
          <rect x={labelX - 196} y={LEVELS.target - 46} width={196} height={24} rx={12} fill="var(--profit-soft)" stroke="var(--profit)" strokeOpacity="0.4" />
          <text className="mono" x={labelX - 98} y={LEVELS.target - 30} textAnchor="middle" fontSize="11" fill="var(--brand)">
            +2R · TARGET REACHED
          </text>
        </g>
        <g ref={stopHitRef} className="plan-tag plan-tag-down" style={{ opacity: 0, transition: "opacity 300ms ease" }}>
          <rect x={labelX - 244} y={LEVELS.stop + 28} width={244} height={24} rx={12} fill="var(--loss-soft)" stroke="var(--loss)" strokeOpacity="0.4" />
          <text className="mono" x={labelX - 122} y={LEVELS.stop + 44} textAnchor="middle" fontSize="11" fill={LOSS_TEXT}>
            −1R · STOPPED OUT, AS PLANNED
          </text>
        </g>
      </svg>
    </div>
  );
}
