"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ema, sma } from "../indicators";
import type { Bar } from "../sim-data";
import type { Pending, Position, Trade } from "./engine";

const UP = "var(--profit)";
const DOWN = "var(--loss)";
const STOP = "var(--loss)";

type Props = {
  bars: Bar[];
  cursor: number;
  position: Position | null;
  pending: Pending | null;
  trades: Trade[];
  showSma: boolean;
  showEma: boolean;
};

/** Replay chart: only sessions up to the cursor exist — the future is never drawn. */
export function SimChart({ bars, cursor, position, pending, trades, showSma, showEma }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const closes = useMemo(() => bars.map((b) => b.c), [bars]);
  const sma20 = useMemo(() => sma(closes, 20), [closes]);
  const ema9 = useMemo(() => ema(closes, 9), [closes]);

  const compact = width > 0 && width < 560;
  const windowSize = compact ? 48 : 90;
  const end = cursor + 1;
  const start = Math.max(0, end - windowSize);
  const visible = bars.slice(start, end);
  const height = compact ? 300 : 400;
  const padL = 8;
  const padR = compact ? 52 : 64;
  const padT = 16;
  const volH = compact ? 36 : 48;
  const priceBottom = height - volH - 26;
  const plotW = Math.max(0, width - padL - padR);
  // Fill the width from the first session, then zoom out until the window is full (a few empty slots on the right for the next candle).
  const slots = Math.min(windowSize, Math.max(visible.length + 4, 30));
  const slot = plotW / slots;

  const levels = [position?.entry, position?.sl, position?.tp, pending?.kind === "open" ? pending.sl : null, pending?.kind === "open" ? pending.tp : null].filter(
    (v): v is number => v != null,
  );
  const hiRaw = Math.max(...visible.map((b) => b.h), ...levels);
  const loRaw = Math.min(...visible.map((b) => b.l), ...levels);
  const pad = (hiRaw - loRaw) * 0.08 || 1;
  const hi = hiRaw + pad;
  const lo = loRaw - pad;
  const x = (i: number) => padL + (i - start + 0.5) * slot;
  const y = (p: number) => padT + ((hi - p) / (hi - lo)) * (priceBottom - padT);
  const maxV = Math.max(...visible.map((b) => b.v));
  const last = bars[cursor];

  const ticks = useMemo(() => {
    const raw = (hi - lo) / 5;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
    const out: number[] = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v);
    return out;
  }, [hi, lo]);

  const line = (vals: (number | null)[]) =>
    vals
      .slice(start, end)
      .map((v, k) => (v == null ? null : `${x(start + k).toFixed(1)},${y(v).toFixed(1)}`))
      .filter(Boolean)
      .join(" ");

  const levelLine = (price: number, color: string, label: string, dashed = true) => (
    <g key={label}>
      <line x1={padL} x2={padL + plotW} y1={y(price)} y2={y(price)} stroke={color} strokeOpacity="0.85" strokeDasharray={dashed ? "5 5" : undefined} />
      <rect x={padL + plotW + 2} y={y(price) - 9} width={padR - 4} height={18} rx="4" fill={color} />
      <text x={padL + plotW + padR / 2} y={y(price) + 4} textAnchor="middle" fill="var(--bg-deep)" fontSize="10.5" className="mono">
        {price.toFixed(2)}
      </text>
      <text x={padL + 6} y={y(price) - 5} fill={color} fontSize="10" className="mono" letterSpacing="0.08em">
        {label}
      </text>
    </g>
  );

  const shownTrades = trades.filter((t) => t.exitIndex >= start);

  return (
    <div ref={wrapRef} className="w-full">
      {width > 0 && (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Simulated price chart up to session ${cursor + 1}. Last close ${last.c.toFixed(2)}.`} className="block select-none">
          {ticks.map((v) => (
            <g key={v}>
              <line x1={padL} x2={padL + plotW} y1={y(v)} y2={y(v)} stroke="color-mix(in srgb, var(--fg) 6%, transparent)" />
              <text x={padL + plotW + 8} y={y(v) + 3.5} fill="var(--faint)" fontSize="10" className="mono">
                {v.toFixed(v < 100 ? 1 : 0)}
              </text>
            </g>
          ))}
          <text x={padL + plotW / 2} y={(padT + priceBottom) / 2 + 10} textAnchor="middle" fill="color-mix(in srgb, var(--fg) 3%, transparent)" fontSize={compact ? 26 : 46} fontWeight="600">
            SIMULATED
          </text>

          {/* volume */}
          {visible.map((b) => {
            const h = (b.v / maxV) * (volH - 4);
            return (
              <rect
                key={`v${b.i}`}
                x={x(b.i) - Math.max(1, slot * 0.3)}
                y={height - 22 - h}
                width={Math.max(1.5, slot * 0.6)}
                height={h}
                fill={b.c >= b.o ? "color-mix(in srgb, var(--profit) 28%, transparent)" : "color-mix(in srgb, var(--loss) 24%, transparent)"}
              />
            );
          })}

          {/* candles */}
          {visible.map((b) => {
            const up = b.c >= b.o;
            const bw = Math.max(1.5, slot * 0.62);
            return (
              <g key={b.i}>
                <line x1={x(b.i)} x2={x(b.i)} y1={y(b.h)} y2={y(b.l)} stroke={up ? UP : DOWN} strokeOpacity="0.85" />
                <rect
                  x={x(b.i) - bw / 2}
                  y={y(Math.max(b.o, b.c))}
                  width={bw}
                  height={Math.max(1.2, Math.abs(y(b.o) - y(b.c)))}
                  rx={Math.min(1.5, bw / 4)}
                  fill={up ? UP : DOWN}
                  stroke="none"
                  strokeOpacity="0.6"
                />
              </g>
            );
          })}

          {showSma && <polyline points={line(sma20)} fill="none" stroke="var(--fg)" strokeOpacity="0.7" strokeWidth="1.4" />}
          {showEma && <polyline points={line(ema9)} fill="none" stroke="var(--brand)" strokeWidth="1.4" />}

          {/* closed trades */}
          {shownTrades.map((t) => {
            const win = t.pnl >= 0;
            const x1 = x(Math.max(t.entryIndex, start));
            return (
              <g key={t.id}>
                <line x1={x1} x2={x(t.exitIndex)} y1={y(t.entry)} y2={y(t.exit)} stroke={win ? UP : STOP} strokeWidth="1.5" strokeDasharray="3 3" />
                {t.entryIndex >= start && <circle cx={x(t.entryIndex)} cy={y(t.entry)} r="4" fill="var(--bg-deep)" stroke={win ? UP : STOP} strokeWidth="1.8" />}
                <circle cx={x(t.exitIndex)} cy={y(t.exit)} r="4" fill={win ? UP : STOP} />
              </g>
            );
          })}

          {/* open position and its exits */}
          {position && (
            <>
              <rect
                x={x(Math.max(position.entryIndex, start)) - slot / 2}
                y={padT}
                width={x(cursor) - x(Math.max(position.entryIndex, start)) + slot}
                height={priceBottom - padT}
                fill={position.side === "long" ? "color-mix(in srgb, var(--accent) 5%, transparent)" : "color-mix(in srgb, var(--loss) 5%, transparent)"}
              />
              {levelLine(position.entry, "var(--fg)", position.side === "long" ? "BOUGHT" : "SHORTED", false)}
              {position.sl != null && levelLine(position.sl, STOP, "STOP-LOSS")}
              {position.tp != null && levelLine(position.tp, UP, "TARGET")}
            </>
          )}
          {pending?.kind === "open" && (
            <>
              {pending.sl != null && levelLine(pending.sl, STOP, "STOP-LOSS (pending)")}
              {pending.tp != null && levelLine(pending.tp, UP, "TARGET (pending)")}
            </>
          )}

          {/* last price */}
          {!position && (
            <g>
              <rect x={padL + plotW + 2} y={y(last.c) - 9} width={padR - 4} height={18} rx="4" fill="var(--card)" stroke="color-mix(in srgb, var(--fg) 25%, transparent)" />
              <text x={padL + plotW + padR / 2} y={y(last.c) + 4} textAnchor="middle" fill="var(--fg)" fontSize="10.5" className="mono">
                {last.c.toFixed(2)}
              </text>
            </g>
          )}
          <text x={padL} y={height - 6} fill="var(--faint)" fontSize="10" className="mono">
            Session {start + 1}
          </text>
          <text x={padL + plotW} y={height - 6} textAnchor="end" fill="var(--faint)" fontSize="10" className="mono">
            Session {cursor + 1}
          </text>
        </svg>
      )}
    </div>
  );
}
