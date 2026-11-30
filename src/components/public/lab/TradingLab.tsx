"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { FlaskConical, Info, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { ema, rsi, sma } from "./indicators";
import { PATTERNS, SIM_LENGTH, simulatedBars, type Bar, type PatternId } from "./sim-data";

type View = { start: number; end: number };
type Toggles = { sma: boolean; ema: boolean; volume: boolean; rsi: boolean; levels: boolean };

const RANGES = [
  { label: "All", n: SIM_LENGTH },
  { label: "90", n: 90 },
  { label: "45", n: 45 },
];

const fmt = (v: number | null | undefined, d = 2) => (v == null ? "—" : v.toFixed(d));

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(880);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(300, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export function TradingLab() {
  const bars = useMemo(() => simulatedBars(), []);
  const closes = useMemo(() => bars.map((b) => b.c), [bars]);
  const sma20 = useMemo(() => sma(closes, 20), [closes]);
  const ema9 = useMemo(() => ema(closes, 9), [closes]);
  const rsi14 = useMemo(() => rsi(closes, 14), [closes]);

  const [view, setView] = useState<View>({ start: 0, end: bars.length });
  const [t, setT] = useState<Toggles>({ sma: true, ema: false, volume: true, rsi: true, levels: false });
  const [patternId, setPatternId] = useState<PatternId | null>(null);
  const [cursor, setCursor] = useState(bars.length - 1);
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const helpId = useId();

  const pattern = PATTERNS.find((p) => p.id === patternId) ?? null;

  const selectPattern = (id: PatternId | null) => {
    setPatternId(id);
    const p = PATTERNS.find((x) => x.id === id);
    if (p) {
      const pad = Math.max(4, Math.round((p.range[1] - p.range[0]) * 0.25));
      const start = Math.max(0, p.range[0] - pad);
      const end = Math.min(bars.length, p.range[1] + pad + 1);
      setView({ start, end });
      setCursor(p.markers[p.markers.length - 1]);
    }
  };
  const setRange = (n: number) => {
    setView({ start: bars.length - n, end: bars.length });
    setCursor(bars.length - 1);
    setPatternId(null);
  };

  // ── Geometry ──
  const small = width < 640;
  const padL = 10;
  const padR = small ? 46 : 58;
  const padT = 18;
  const mainH = small ? 270 : 360;
  const volH = t.volume ? (small ? 44 : 60) : 0;
  const rsiGap = 16;
  const rsiH = t.rsi ? (small ? 74 : 96) : 0;
  const totalH = mainH + (t.rsi ? rsiGap + rsiH : 0) + 22;

  const visible = bars.slice(view.start, view.end);
  const n = visible.length;
  const plotW = width - padL - padR;
  const barW = plotW / n;
  const x = (i: number) => padL + (i - view.start + 0.5) * barW;

  const levelYs = [
    ...(pattern?.levels?.map((l) => l.y) ?? []),
    ...(t.levels ? (PATTERNS.find((p) => p.id === "levels")?.levels?.map((l) => l.y) ?? []) : []),
  ];
  const rawLo = Math.min(...visible.map((b) => b.l), ...levelYs);
  const rawHi = Math.max(...visible.map((b) => b.h), ...levelYs);
  const padP = (rawHi - rawLo) * 0.07;
  const lo = rawLo - padP;
  const hi = rawHi + padP;
  const priceBottom = mainH - volH - 10;
  const y = (p: number) => padT + ((hi - p) / (hi - lo)) * (priceBottom - padT);
  const maxV = Math.max(...visible.map((b) => b.v));
  const rsiTop = mainH + rsiGap;
  const ry = (v: number) => rsiTop + ((100 - v) / 100) * rsiH;

  const ticks = Array.from({ length: 5 }, (_, k) => lo + ((hi - lo) / 4) * k);

  const linePath = (vals: (number | null)[], fy: (v: number) => number) => {
    let d = "";
    for (let i = view.start; i < view.end; i++) {
      const v = vals[i];
      if (v == null) continue;
      d += `${d ? "L" : "M"}${x(i).toFixed(1)},${fy(v).toFixed(1)}`;
    }
    return d;
  };

  const c = bars[Math.min(Math.max(cursor, view.start), view.end - 1)];
  const prev = bars[c.i - 1];
  const change = prev ? ((c.c - prev.c) / prev.c) * 100 : 0;

  const onPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const idx = view.start + Math.floor((px - padL) / barW);
    setCursor(Math.min(view.end - 1, Math.max(view.start, idx)));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, PageDown: -10, PageUp: 10 };
    if (e.key in map) {
      e.preventDefault();
      setCursor((v) => Math.min(view.end - 1, Math.max(view.start, v + map[e.key])));
    } else if (e.key === "Home") {
      e.preventDefault();
      setCursor(view.start);
    } else if (e.key === "End") {
      e.preventDefault();
      setCursor(view.end - 1);
    }
  };

  const toggle = (k: keyof Toggles) => setT((s) => ({ ...s, [k]: !s[k] }));
  const markerIsPeak = (i: number) => {
    const b = bars[i];
    const around = bars.slice(Math.max(0, i - 3), Math.min(bars.length, i + 4));
    return b.h >= Math.max(...around.map((k) => k.h)) && !(b.l <= Math.min(...around.map((k) => k.l)));
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      {/* Terminal */}
      <div className="glass min-w-0 overflow-hidden rounded-[28px]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-full bg-accent/12 text-brand">
              <FlaskConical className="size-4" aria-hidden />
            </span>
            <div>
              <p className="text-[14px] font-medium text-fg">MES-SIM</p>
              <p className="mono text-[10.5px] uppercase tracking-[0.14em] text-muted">Simulated index · daily sessions</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Visible range">
            {RANGES.map((r) => {
              const active = !pattern && view.end - view.start === r.n && view.end === bars.length;
              return (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => setRange(r.n)}
                  aria-pressed={active}
                  className={cn(
                    "mono h-8 rounded-full px-3 text-[11px] uppercase tracking-[0.1em] transition-colors",
                    active ? "bg-fg text-bg-deep" : "text-muted hover:bg-ink/5 hover:text-fg",
                  )}
                >
                  {r.label === "All" ? "All" : `${r.label} bars`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-line px-4 py-3 md:px-6" role="group" aria-label="Indicators and overlays">
          {(
            [
              ["sma", "SMA 20", "var(--fg)"],
              ["ema", "EMA 9", "var(--xp)"],
              ["volume", "Volume", "var(--muted)"],
              ["rsi", "RSI 14", "var(--buy)"],
              ["levels", "Support / Resistance", "var(--profit)"],
            ] as [keyof Toggles, string, string][]
          ).map(([k, label, color]) => (
            <button
              key={k}
              type="button"
              aria-pressed={t[k]}
              onClick={() => toggle(k)}
              className={cn(
                "inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[12.5px] transition-colors",
                t[k] ? "border-line-strong bg-ink/[0.06] text-fg" : "border-transparent text-muted hover:text-fg",
              )}
            >
              <span className="size-2 rounded-full" style={{ background: t[k] ? color : "transparent", boxShadow: `inset 0 0 0 1.5px ${color}` }} aria-hidden />
              {label}
            </button>
          ))}
        </div>

        {/* Readout */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-4 pt-4 text-[12.5px] md:px-6" aria-live="polite" aria-atomic="true">
          <span className="mono text-muted">Session {c.i + 1}</span>
          <span className="mono">
            <span className="text-muted">O</span> {fmt(c.o)}
          </span>
          <span className="mono">
            <span className="text-muted">H</span> {fmt(c.h)}
          </span>
          <span className="mono">
            <span className="text-muted">L</span> {fmt(c.l)}
          </span>
          <span className="mono">
            <span className="text-muted">C</span> {fmt(c.c)}
          </span>
          <span className={cn("mono", change >= 0 ? "text-brand" : "text-[var(--loss)]")}>
            {change >= 0 ? "+" : ""}
            {change.toFixed(2)}%
          </span>
          {t.sma && (
            <span className="mono">
              <span className="text-muted">SMA</span> {fmt(sma20[c.i])}
            </span>
          )}
          {t.ema && (
            <span className="mono">
              <span className="text-muted">EMA</span> {fmt(ema9[c.i])}
            </span>
          )}
          {t.rsi && (
            <span className="mono">
              <span className="text-muted">RSI</span> {fmt(rsi14[c.i], 1)}
            </span>
          )}
        </div>

        <div
          ref={wrapRef}
          className="relative px-2 pb-2 pt-2 outline-none md:px-4 focus-visible:ring-2 focus-visible:ring-accent/50"
          tabIndex={0}
          role="application"
          aria-roledescription="interactive chart"
          aria-label="Simulated candlestick chart. Use left and right arrow keys to move the crosshair; Home and End jump to the first and last bar."
          aria-describedby={helpId}
          onKeyDown={onKey}
        >
          <svg
            width={width}
            height={totalH}
            className="block touch-pan-y select-none"
            onPointerMove={onPointer}
            onPointerDown={onPointer}
            role="img"
            aria-label={`Candlestick chart of simulated sessions ${view.start + 1} to ${view.end}${pattern ? `, highlighting ${pattern.name}` : ""}`}
          >
            {/* grid */}
            {ticks.map((p) => (
              <g key={p}>
                <line x1={padL} x2={width - padR} y1={y(p)} y2={y(p)} stroke="color-mix(in srgb, var(--fg) 6%, transparent)" />
                <text x={width - padR + 8} y={y(p) + 3.5} fill="var(--muted)" fontSize="10" className="mono">
                  {p.toFixed(1)}
                </text>
              </g>
            ))}
            <text x={padL + plotW / 2} y={padT + (priceBottom - padT) / 2} textAnchor="middle" fill="color-mix(in srgb, var(--fg) 3.5%, transparent)" fontSize={small ? 28 : 54} fontWeight="600" letterSpacing="-0.04em">
              SIMULATED DATA
            </text>

            {/* pattern highlight */}
            {pattern && (
              <rect
                x={x(Math.max(view.start, pattern.range[0])) - barW / 2}
                y={padT - 8}
                width={(Math.min(view.end - 1, pattern.range[1]) - Math.max(view.start, pattern.range[0]) + 1) * barW}
                height={priceBottom - padT + 16}
                fill="color-mix(in srgb, var(--accent) 6%, transparent)"
                stroke="color-mix(in srgb, var(--accent) 35%, transparent)"
                strokeDasharray="4 4"
                rx="8"
              />
            )}

            {/* levels */}
            {[...(pattern?.levels ?? []), ...(t.levels && pattern?.id !== "levels" ? (PATTERNS.find((p) => p.id === "levels")?.levels ?? []) : [])].map((lv, k) => {
              const band = (hi - lo) * 0.012;
              const color = lv.tone === "support" ? "var(--profit)" : lv.tone === "neckline" ? "var(--buy)" : lv.tone === "resistance" ? "var(--loss)" : "var(--fg)";
              return (
                <g key={`${lv.label}-${k}`}>
                  <rect x={padL} width={plotW} y={y(lv.y + band)} height={Math.max(2, y(lv.y - band) - y(lv.y + band))} fill={color} opacity="0.1" />
                  <line x1={padL} x2={width - padR} y1={y(lv.y)} y2={y(lv.y)} stroke={color} strokeOpacity="0.7" strokeDasharray="6 5" />
                  <text x={padL + 6} y={y(lv.y) - 6} fill={color} fontSize="10.5" className="mono" opacity="0.9">
                    {lv.label.toUpperCase()}
                  </text>
                </g>
              );
            })}

            {/* volume */}
            {t.volume &&
              visible.map((b) => {
                const h = (b.v / maxV) * (volH - 6);
                return (
                  <rect
                    key={`v${b.i}`}
                    x={x(b.i) - Math.max(1, barW * 0.32)}
                    y={mainH - h}
                    width={Math.max(2, barW * 0.64)}
                    height={h}
                    fill={b.c >= b.o ? "color-mix(in srgb, var(--profit) 28%, transparent)" : "color-mix(in srgb, var(--loss) 28%, transparent)"}
                  />
                );
              })}

            {/* candles */}
            {visible.map((b: Bar) => {
              const up = b.c >= b.o;
              const top = y(Math.max(b.o, b.c));
              const bh = Math.max(1.5, Math.abs(y(b.o) - y(b.c)));
              const bw = Math.max(2, barW * 0.62);
              return (
                <g key={b.i}>
                  <line x1={x(b.i)} x2={x(b.i)} y1={y(b.h)} y2={y(b.l)} stroke={up ? "var(--profit)" : "var(--loss)"} strokeOpacity="0.8" />
                  <rect x={x(b.i) - bw / 2} y={top} width={bw} height={bh} rx={Math.min(2, bw / 4)} fill={up ? "var(--profit)" : "var(--loss)"} stroke="none" strokeOpacity="0.6" />
                </g>
              );
            })}

            {/* moving averages */}
            {t.sma && <path d={linePath(sma20, y)} fill="none" stroke="var(--fg)" strokeOpacity="0.75" strokeWidth="1.5" />}
            {t.ema && <path d={linePath(ema9, y)} fill="none" stroke="var(--xp)" strokeWidth="1.5" />}

            {/* pattern markers */}
            {pattern?.markers
              .filter((i) => i >= view.start && i < view.end)
              .map((i, k) => {
                const peak = markerIsPeak(i);
                const my = peak ? y(bars[i].h) - 12 : y(bars[i].l) + 12;
                return (
                  <g key={`m${i}`}>
                    <circle cx={x(i)} cy={my} r="8" fill="var(--bg-deep)" stroke="var(--brand)" strokeWidth="1.5" />
                    <text x={x(i)} y={my + 3.5} textAnchor="middle" fill="var(--brand)" fontSize="9.5" className="mono">
                      {k + 1}
                    </text>
                  </g>
                );
              })}

            {/* RSI */}
            {t.rsi && (
              <g>
                <rect x={padL} y={rsiTop} width={plotW} height={rsiH} fill="color-mix(in srgb, var(--fg) 2%, transparent)" rx="6" />
                <rect x={padL} y={ry(70)} width={plotW} height={ry(30) - ry(70)} fill="color-mix(in srgb, var(--buy) 6%, transparent)" />
                {[30, 70].map((lv) => (
                  <g key={lv}>
                    <line x1={padL} x2={width - padR} y1={ry(lv)} y2={ry(lv)} stroke="color-mix(in srgb, var(--buy) 35%, transparent)" strokeDasharray="3 4" />
                    <text x={width - padR + 8} y={ry(lv) + 3.5} fill="var(--muted)" fontSize="10" className="mono">
                      {lv}
                    </text>
                  </g>
                ))}
                <text x={padL + 6} y={rsiTop + 13} fill="var(--buy)" fontSize="10" className="mono">
                  RSI 14
                </text>
                <path d={linePath(rsi14, ry)} fill="none" stroke="var(--buy)" strokeWidth="1.4" />
              </g>
            )}

            {/* crosshair */}
            <line x1={x(c.i)} x2={x(c.i)} y1={padT - 6} y2={t.rsi ? rsiTop + rsiH : mainH} stroke="color-mix(in srgb, var(--fg) 35%, transparent)" strokeDasharray="3 3" />
            <line x1={padL} x2={width - padR} y1={y(c.c)} y2={y(c.c)} stroke="color-mix(in srgb, var(--fg) 20%, transparent)" strokeDasharray="3 3" />
            <rect x={width - padR + 2} y={y(c.c) - 9} width={padR - 4} height="18" rx="4" fill="var(--fg)" />
            <text x={width - padR + 8} y={y(c.c) + 3.5} fill="var(--bg-deep)" fontSize="10" className="mono">
              {c.c.toFixed(1)}
            </text>

            {/* x labels */}
            {visible
              .filter((_, k) => k % Math.ceil(n / (small ? 4 : 8)) === 0)
              .map((b) => (
                <text key={`x${b.i}`} x={x(b.i)} y={totalH - 6} textAnchor="middle" fill="var(--muted)" fontSize="10" className="mono">
                  S{b.i + 1}
                </text>
              ))}
          </svg>
          <p id={helpId} className="sr-only">
            The readout above the chart announces the open, high, low, close and indicator values for the selected session.
          </p>
        </div>
        <p className="flex items-center gap-2 border-t border-line px-4 py-3 text-[12px] text-muted md:px-6">
          <Info className="size-3.5 shrink-0" aria-hidden /> Simulated data for education. Values do not represent any real security or index.
        </p>
      </div>

      {/* Pattern guide */}
      <aside aria-labelledby="pattern-guide" className="panel flex flex-col p-5 md:p-6">
        <div className="flex items-center justify-between">
          <h3 id="pattern-guide" className="text-[19px]">
            Pattern guide
          </h3>
          {pattern && (
            <button type="button" onClick={() => setRange(SIM_LENGTH)} className="inline-flex items-center gap-1.5 text-[12.5px] text-muted hover:text-fg">
              <RotateCcw className="size-3.5" aria-hidden /> Reset
            </button>
          )}
        </div>
        <p className="mt-1 text-[13px] text-muted">Pick a concept to highlight it on the chart.</p>
        <ul className="mt-4 grid gap-1.5">
          {PATTERNS.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={patternId === p.id}
                onClick={() => selectPattern(patternId === p.id ? null : p.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-[14px] transition-colors",
                  patternId === p.id ? "bg-accent/12 text-fg ring-1 ring-accent/40" : "text-fg/80 hover:bg-ink/[0.04]",
                )}
              >
                {p.name}
                <span className={cn("size-1.5 rounded-full", patternId === p.id ? "bg-accent" : "bg-line-strong")} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-5 min-h-[180px] rounded-2xl border border-line bg-bg-deep/50 p-4" aria-live="polite">
          {pattern ? (
            <>
              <p className="text-[14px] leading-relaxed text-fg/90">{pattern.summary}</p>
              <p className="eyebrow mt-4">What to watch</p>
              <ul className="mt-2 space-y-1.5 text-[13px] text-muted">
                {pattern.watch.map((w) => (
                  <li key={w} className="flex gap-2">
                    <span className="mt-[7px] size-1 shrink-0 rounded-full bg-accent" aria-hidden />
                    {w}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-[13.5px] leading-relaxed text-muted">
              Hover or use the arrow keys on the chart to read each session&apos;s open, high, low and close. Toggle indicators above, then pick a
              pattern to see where it formed.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
