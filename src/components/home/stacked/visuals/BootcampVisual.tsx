"use client";

import { useMemo } from "react";
import { generateSeries } from "@/components/home/hero/market-data";
import { cn } from "@/lib/utils";
import type { BootcampPreview } from "../stacked-data";
import { VisualFrame } from "./VisualFrame";

/** Course preview: real module list from the catalogue + an animated learning-curve chart. */
export function BootcampVisual({ active, preview }: { active: boolean; preview: BootcampPreview | null }) {
  const modules = preview?.modules ?? [];
  const { path, area } = useMemo(() => {
    const s = generateSeries(30, 4);
    const lo = Math.min(...s.map((c) => c.c));
    const hi = Math.max(...s.map((c) => c.c));
    const pts = s.map((c, i) => [(i / (s.length - 1)) * 600, 150 - ((c.c - lo) / (hi - lo)) * 120] as const);
    const path = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    return { path, area: `${path} L600,170 L0,170 Z` };
  }, []);

  return (
    <VisualFrame label="Course preview" note="From the catalogue">
      <div className="flex h-full flex-col gap-4 p-4 @md:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-[15px] tracking-[-0.02em] text-fg @md:text-[17px]">
            {preview?.title ?? "30-Day Practical Stock Market Bootcamp"}
          </span>
          <span className="ml-auto flex gap-1.5">
            {preview?.deliveryLabel && <Chip>{preview.deliveryLabel}</Chip>}
            {preview?.durationLabel && <Chip>{preview.durationLabel}</Chip>}
            {modules.length > 0 && <Chip>{modules.length} modules</Chip>}
          </span>
        </div>

        <div className="relative min-h-[110px] flex-1 overflow-hidden rounded-2xl border border-ink/[0.06] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--accent)_5%,transparent),transparent)]">
          <svg viewBox="0 0 600 170" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
            <defs>
              <linearGradient id="bc-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="var(--brand)" stopOpacity="0.28" />
                <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[34, 68, 102, 136].map((y) => (
              <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="color-mix(in srgb, var(--fg) 5%, transparent)" />
            ))}
            <path d={area} fill="url(#bc-area)" className={cn("transition-opacity duration-1000", active ? "opacity-100" : "opacity-0")} />
            <path
              d={path}
              fill="none"
              stroke="var(--brand)"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
              pathLength={1}
              strokeDasharray="1"
              style={{ strokeDashoffset: active ? 0 : 1, transition: "stroke-dashoffset 1.6s cubic-bezier(0.22,1,0.36,1)" }}
            />
          </svg>
          <span className="mono absolute left-3 top-3 text-[10px] uppercase tracking-[0.16em] text-muted">Learning path · illustrative</span>
        </div>

        {modules.length > 0 && (
          <ol className="grid grid-cols-1 gap-x-4 gap-y-1.5 @sm:grid-cols-2">
            {modules.slice(0, 8).map((m, i) => (
              <li
                key={m}
                className={cn(
                  "flex items-center gap-2.5 text-[12.5px] text-fg/80 transition-all duration-500",
                  active ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0",
                )}
                style={{ transitionDelay: active ? `${200 + i * 70}ms` : "0ms" }}
              >
                <span className="mono flex size-6 shrink-0 items-center justify-center rounded-full border border-accent/30 text-[10px] text-brand">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="truncate">{m}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </VisualFrame>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="mono rounded-full border border-ink/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-muted">{children}</span>;
}
