"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { mulberry32 } from "@/components/home/hero/market-data";
import { cn } from "@/lib/utils";
import { VisualFrame } from "./VisualFrame";

type Instrument = { sym: string; price: number; prev: number };
type Position = { id: number; sym: string; side: "BUY" | "SELL"; qty: number; entry: number };

const START: Instrument[] = [
  { sym: "SIM-ALPHA", price: 1248.5, prev: 1241.2 },
  { sym: "SIM-BETA", price: 386.2, prev: 389.9 },
  { sym: "SIM-GAMMA", price: 2710.0, prev: 2692.4 },
];

/** Demonstration trading terminal on simulated prices. Orders never leave the browser. */
export function TradingTerminalVisual({ active }: { active: boolean }) {
  const [list, setList] = useState(START);
  const [sel, setSel] = useState(0);
  const [qty, setQty] = useState(10);
  const [positions, setPositions] = useState<Position[]>([]);
  const [spark, setSpark] = useState<number[]>(() => {
    const r = mulberry32(9);
    let p = 1230;
    return Array.from({ length: 40 }, () => (p += (r() - 0.45) * 6));
  });
  const nextId = useRef(1);
  const rand = useMemo(() => mulberry32(77), []);

  // Simulated tick stream, only while this card is the active one
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setList((l) => l.map((ins) => ({ ...ins, price: Math.max(1, +(ins.price * (1 + (rand() - 0.49) * 0.003)).toFixed(2)) })));
      setSpark((s) => [...s.slice(1), s[s.length - 1] + (rand() - 0.47) * 5]);
    }, 900);
    return () => window.clearInterval(id);
  }, [active, rand]);

  const ins = list[sel];
  const place = (side: "BUY" | "SELL") =>
    setPositions((p) => [{ id: nextId.current++, sym: ins.sym, side, qty, entry: ins.price }, ...p].slice(0, 3));
  const pnl = (pos: Position) => {
    const now = list.find((l) => l.sym === pos.sym)?.price ?? pos.entry;
    return (pos.side === "BUY" ? now - pos.entry : pos.entry - now) * pos.qty;
  };

  const lo = Math.min(...spark);
  const hi = Math.max(...spark);
  const path = spark.map((v, i) => `${i ? "L" : "M"}${(i / (spark.length - 1)) * 300},${70 - ((v - lo) / (hi - lo || 1)) * 60}`).join(" ");

  return (
    <VisualFrame label="Practice terminal" note="Simulated · no real trades">
      <div className="grid h-full grid-cols-1 gap-3 p-3 @lg:grid-cols-[170px_1fr] @lg:p-4">
        <ul className="hidden flex-col gap-1 @lg:flex" aria-label="Simulated watchlist">
          {list.map((l, i) => {
            const chg = ((l.price - l.prev) / l.prev) * 100;
            return (
              <li key={l.sym}>
                <button
                  type="button"
                  onClick={() => setSel(i)}
                  aria-pressed={sel === i}
                  className={cn("w-full rounded-xl border px-3 py-2 text-left transition-colors", sel === i ? "border-accent/40 bg-accent/[0.06]" : "border-transparent hover:bg-ink/[0.04]")}
                >
                  <span className="mono block text-[11px] text-fg/90">{l.sym}</span>
                  <span className="mono flex justify-between text-[11px] tabular-nums">
                    <span className="text-fg/70">{l.price.toFixed(2)}</span>
                    <span className={chg >= 0 ? "text-brand" : "text-muted"}>{chg >= 0 ? "+" : ""}{chg.toFixed(2)}%</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex min-h-0 flex-col gap-3">
          <div className="flex items-end justify-between">
            <div>
              <p className="mono text-[11px] text-muted">{ins.sym}</p>
              <p className="mono text-[22px] leading-none text-fg tabular-nums">{ins.price.toFixed(2)}</p>
            </div>
            <svg viewBox="0 0 300 74" className="h-14 w-1/2" aria-hidden preserveAspectRatio="none">
              <path d={path} fill="none" stroke="var(--brand)" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>

          <div className="flex items-center gap-2">
            <label className="mono text-[10px] uppercase tracking-[0.14em] text-muted" htmlFor="lab-qty">Qty</label>
            <input
              id="lab-qty"
              type="number"
              min={1}
              max={1000}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Math.min(1000, Number(e.target.value) || 1)))}
              className="mono h-9 w-20 rounded-lg border border-ink/10 bg-ink/5 px-2 text-[12px] text-fg outline-none focus-visible:border-accent"
            />
            <button type="button" onClick={() => place("BUY")} className="h-9 flex-1 rounded-lg bg-accent text-[12px] font-semibold text-accent-ink hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]">
              Practice buy
            </button>
            <button type="button" onClick={() => place("SELL")} className="h-9 flex-1 rounded-lg border border-ink/15 text-[12px] font-semibold text-fg hover:border-ink/30">
              Practice sell
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-ink/[0.06]">
            <table className="w-full text-left font-mono text-[11px] tabular-nums">
              <caption className="sr-only">Simulated practice positions</caption>
              <thead className="text-muted">
                <tr className="border-b border-ink/[0.06]">
                  <th className="px-3 py-1.5 font-normal">Position</th>
                  <th className="px-3 py-1.5 font-normal">Entry</th>
                  <th className="px-3 py-1.5 text-right font-normal">Sim P&amp;L</th>
                </tr>
              </thead>
              <tbody aria-live="polite">
                {positions.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-3 py-3 text-muted">Place a practice order to see how positions move.</td>
                  </tr>
                ) : (
                  positions.map((p) => {
                    const v = pnl(p);
                    return (
                      <tr key={p.id} className="border-b border-ink/[0.04] last:border-0">
                        <td className="px-3 py-1.5 text-fg/85">{p.side} {p.qty} {p.sym}</td>
                        <td className="px-3 py-1.5 text-fg/70">{p.entry.toFixed(2)}</td>
                        <td className={cn("px-3 py-1.5 text-right", v >= 0 ? "text-brand" : "text-muted")}>{v >= 0 ? "+" : ""}{v.toFixed(2)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </VisualFrame>
  );
}
