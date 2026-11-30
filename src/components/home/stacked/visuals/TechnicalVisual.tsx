"use client";

import { useMemo, useState } from "react";
import { generateSeries, movingAverage } from "@/components/home/hero/market-data";
import { cn } from "@/lib/utils";
import { VisualFrame } from "./VisualFrame";

const W = 640;
const H = 300;
const PAD = { l: 12, r: 64, t: 18, b: 18 };

/** Interactive candlestick chart with support & resistance (simulated data). */
export function TechnicalVisual({ active }: { active: boolean }) {
  const series = useMemo(() => generateSeries(42, 21), []);
  const ma = useMemo(() => movingAverage(series, 9), [series]);
  const [hover, setHover] = useState<number | null>(null);
  const [showLevels, setShowLevels] = useState(true);
  const [showMa, setShowMa] = useState(true);

  const lo = Math.min(...series.map((c) => c.l));
  const hi = Math.max(...series.map((c) => c.h));
  const step = (W - PAD.l - PAD.r) / series.length;
  const x = (i: number) => PAD.l + i * step + step / 2;
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);

  // Levels drawn from the structure: resistance = pre-pullback high, support = pullback low
  const resistance = Math.max(...series.slice(0, 18).map((c) => c.h));
  const support = Math.min(...series.slice(15, 26).map((c) => c.l));
  const maPath = ma.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const cur = hover ?? series.length - 1;
  const c = series[cur];

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round((px - PAD.l - step / 2) / step);
    setHover(Math.max(0, Math.min(series.length - 1, i)));
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") setHover((h) => Math.max(0, (h ?? series.length - 1) - 1));
    if (e.key === "ArrowRight") setHover((h) => Math.min(series.length - 1, (h ?? series.length - 1) + 1));
  };

  return (
    <VisualFrame label="Chart study · SIM-ALPHA" note="Simulated">
      <div className="flex h-full flex-col">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 pt-3 font-mono text-[11px] text-muted tabular-nums">
          <span>O <b className="font-medium text-fg/90">{c.o.toFixed(2)}</b></span>
          <span>H <b className="font-medium text-fg/90">{c.h.toFixed(2)}</b></span>
          <span>L <b className="font-medium text-fg/90">{c.l.toFixed(2)}</b></span>
          <span>C <b className={cn("font-medium", c.c >= c.o ? "text-brand" : "text-fg/90")}>{c.c.toFixed(2)}</b></span>
          <span className="ml-auto flex gap-1.5">
            <Toggle on={showLevels} onClick={() => setShowLevels((v) => !v)}>S / R</Toggle>
            <Toggle on={showMa} onClick={() => setShowMa((v) => !v)}>MA 9</Toggle>
          </span>
        </div>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="min-h-0 w-full flex-1 cursor-crosshair touch-none outline-none focus-visible:ring-1 focus-visible:ring-accent/50"
          role="img"
          aria-label="Simulated candlestick chart with support and resistance levels. Use left and right arrow keys to inspect candles."
          tabIndex={0}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          onKeyDown={onKey}
        >
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1={PAD.l} x2={W - PAD.r} y1={PAD.t + f * (H - PAD.t - PAD.b)} y2={PAD.t + f * (H - PAD.t - PAD.b)} stroke="color-mix(in srgb, var(--fg) 5%, transparent)" />
          ))}

          {showLevels && (
            <g className={cn("transition-opacity duration-700", active ? "opacity-100" : "opacity-0")}>
              <rect x={PAD.l} width={W - PAD.l - PAD.r} y={y(resistance) - 5} height="10" fill="color-mix(in srgb, var(--fg) 5%, transparent)" />
              <line x1={PAD.l} x2={W - PAD.r} y1={y(resistance)} y2={y(resistance)} stroke="color-mix(in srgb, var(--fg) 60%, transparent)" strokeDasharray="6 5" vectorEffect="non-scaling-stroke" />
              <text x={W - PAD.r + 6} y={y(resistance) + 4} fill="var(--fg)" fontSize="11" fontFamily="var(--font-mono)">RES</text>
              <rect x={PAD.l} width={W - PAD.l - PAD.r} y={y(support) - 5} height="10" fill="color-mix(in srgb, var(--accent) 8%, transparent)" />
              <line x1={PAD.l} x2={W - PAD.r} y1={y(support)} y2={y(support)} stroke="var(--brand)" strokeDasharray="6 5" vectorEffect="non-scaling-stroke" />
              <text x={W - PAD.r + 6} y={y(support) + 4} fill="var(--brand)" fontSize="11" fontFamily="var(--font-mono)">SUP</text>
            </g>
          )}

          {series.map((k, i) => {
            const up = k.c >= k.o;
            const top = y(Math.max(k.o, k.c));
            const bot = y(Math.min(k.o, k.c));
            return (
              <g
                key={i}
                style={{
                  transformOrigin: `${x(i)}px ${H}px`,
                  transform: active ? "scaleY(1)" : "scaleY(0.2)",
                  opacity: active ? 1 : 0,
                  transition: `transform 0.7s cubic-bezier(0.22,1,0.36,1) ${i * 14}ms, opacity 0.4s ${i * 14}ms`,
                }}
              >
                <line x1={x(i)} x2={x(i)} y1={y(k.h)} y2={y(k.l)} stroke={up ? "color-mix(in srgb, var(--accent) 70%, transparent)" : "color-mix(in srgb, var(--muted) 70%, transparent)"} vectorEffect="non-scaling-stroke" />
                <rect x={x(i) - step * 0.32} width={step * 0.64} y={top} height={Math.max(bot - top, 1.5)} rx="1.5" fill={up ? "var(--profit)" : "var(--loss)"} stroke="none" vectorEffect="non-scaling-stroke" />
              </g>
            );
          })}

          {showMa && <path d={maPath} fill="none" stroke="var(--fg)" strokeWidth="1.6" strokeOpacity="0.7" vectorEffect="non-scaling-stroke" />}

          {hover !== null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke="color-mix(in srgb, var(--fg) 35%, transparent)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
              <line x1={PAD.l} x2={W - PAD.r} y1={y(c.c)} y2={y(c.c)} stroke="color-mix(in srgb, var(--fg) 20%, transparent)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
              <rect x={W - PAD.r + 2} y={y(c.c) - 9} width="58" height="18" rx="4" fill="var(--fg)" />
              <text x={W - PAD.r + 8} y={y(c.c) + 4} fill="var(--bg-deep)" fontSize="11" fontFamily="var(--font-mono)">{c.c.toFixed(2)}</text>
            </g>
          )}
        </svg>
        <p className="border-t border-ink/[0.06] px-4 py-2.5 text-[12px] text-muted">
          Price stalled at resistance, pulled back to support, then broke out — the structure the course teaches you to
          read.
        </p>
      </div>
    </VisualFrame>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] transition-colors",
        on ? "border-accent/40 bg-accent/10 text-brand" : "border-ink/10 text-muted hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}
