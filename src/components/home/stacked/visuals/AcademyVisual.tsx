"use client";

import { Award, BookOpen, CalendarClock, CheckCircle2, LayoutDashboard, ListChecks, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { VisualFrame } from "./VisualFrame";

/** Student dashboard preview (sample layout, not real student data). */
export function AcademyVisual({ active }: { active: boolean }) {
  const ring = 2 * Math.PI * 26;
  const progress = 0.58;
  return (
    <VisualFrame label="Student Academy" note="Sample dashboard">
      <div className="flex h-full">
        <nav aria-hidden className="hidden w-14 shrink-0 flex-col items-center gap-3 border-r border-ink/[0.06] py-4 @md:flex">
          {[LayoutDashboard, BookOpen, CalendarClock, ListChecks, Award].map((Icon, i) => (
            <span key={i} className={cn("flex size-9 items-center justify-center rounded-xl", i === 0 ? "bg-accent/12 text-brand" : "text-muted")}>
              <Icon className="size-4" />
            </span>
          ))}
        </nav>
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 p-3 @md:p-4">
          <div className="col-span-2 flex items-center gap-4 rounded-2xl border border-ink/[0.06] bg-ink/[0.02] p-3.5">
            <svg viewBox="0 0 64 64" className="size-16 shrink-0 -rotate-90" aria-hidden>
              <circle cx="32" cy="32" r="26" fill="none" stroke="color-mix(in srgb, var(--fg) 8%, transparent)" strokeWidth="6" />
              <circle
                cx="32" cy="32" r="26" fill="none" stroke="var(--brand)" strokeWidth="6" strokeLinecap="round"
                strokeDasharray={ring}
                style={{ strokeDashoffset: active ? ring * (1 - progress) : ring, transition: "stroke-dashoffset 1.4s cubic-bezier(0.22,1,0.36,1) 0.2s" }}
              />
            </svg>
            <div className="min-w-0">
              <p className="mono text-[10px] uppercase tracking-[0.14em] text-muted">Continue learning</p>
              <p className="mt-1 truncate font-display text-[15px] tracking-[-0.02em] text-fg">Candlestick Reading · Lesson 2</p>
              <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-muted">
                <PlayCircle className="size-3.5 text-brand" aria-hidden /> Resume at 12:40
              </p>
            </div>
          </div>

          <Tile icon={<CalendarClock className="size-4" />} label="Next live class" active={active} delay={150}>
            <p className="text-[12.5px] text-fg/90">Chart patterns Q&amp;A</p>
            <p className="mono mt-0.5 text-[10.5px] text-muted">Your batch · calendar</p>
          </Tile>
          <Tile icon={<ListChecks className="size-4" />} label="Assessment" active={active} delay={250}>
            <p className="text-[12.5px] text-fg/90">Module quiz</p>
            <p className="mono mt-0.5 text-[10.5px] text-muted">Pass mark · attempts</p>
          </Tile>

          <div className="col-span-2 space-y-2 rounded-2xl border border-ink/[0.06] bg-ink/[0.02] p-3.5">
            {[
              ["Market Basics", 1],
              ["Candlestick Reading", 0.6],
              ["Technical Analysis", 0.15],
            ].map(([name, v], i) => (
              <div key={name as string}>
                <div className="flex justify-between text-[11.5px]">
                  <span className="flex items-center gap-1.5 text-fg/85">
                    {v === 1 && <CheckCircle2 className="size-3.5 text-brand" aria-hidden />} {name}
                  </span>
                  <span className="mono text-muted">{Math.round((v as number) * 100)}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: active ? `${(v as number) * 100}%` : "0%", transition: `width 1.1s cubic-bezier(0.22,1,0.36,1) ${300 + i * 120}ms` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="col-span-2 flex items-center gap-3 rounded-2xl border border-accent/25 bg-accent/[0.05] p-3.5">
            <Award className="size-5 shrink-0 text-brand" aria-hidden />
            <p className="text-[12px] leading-snug text-fg/85">
              MES Institute certificate unlocks when completion criteria are met.
              <span className="block text-[11px] text-muted">Not a SEBI or NISM certification.</span>
            </p>
          </div>
        </div>
      </div>
    </VisualFrame>
  );
}

function Tile({ icon, label, children, active, delay }: { icon: React.ReactNode; label: string; children: React.ReactNode; active: boolean; delay: number }) {
  return (
    <div
      className={cn("rounded-2xl border border-ink/[0.06] bg-ink/[0.02] p-3.5 transition-all duration-500", active ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0")}
      style={{ transitionDelay: active ? `${delay}ms` : "0ms" }}
    >
      <p className="mono flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted">
        <span className="text-brand">{icon}</span> {label}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}
