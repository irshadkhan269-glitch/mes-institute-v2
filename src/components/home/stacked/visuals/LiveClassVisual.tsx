"use client";

import { useEffect, useState } from "react";
import { Hand, MessageSquare, Mic, MonitorUp, PhoneOff, UserRound, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { VisualFrame } from "./VisualFrame";

const CHAT = [
  { who: "Learner", text: "Why does the level matter more after the third touch?" },
  { who: "Instructor", text: "More reactions = more participants watching it. Let's mark them on the chart." },
  { who: "Learner", text: "So a break below would invalidate the setup?" },
];

/** Premium live-classroom interface (illustrative UI). */
export function LiveClassVisual({ active }: { active: boolean }) {
  const [secs, setSecs] = useState(42 * 60 + 18);
  useEffect(() => {
    if (!active) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  const time = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;

  return (
    <VisualFrame label="Live classroom" note="Interface preview">
      <div className="grid h-full grid-cols-1 gap-3 p-3 @xl:grid-cols-[1fr_200px] @xl:p-4">
        {/* Stage: instructor's shared chart */}
        <div className="relative flex min-h-[200px] flex-col overflow-hidden rounded-2xl border border-ink/[0.06] bg-card-2">
          <div className="flex items-center gap-2 px-3 pt-3">
            <span className="flex items-center gap-1.5 rounded-full bg-danger/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--loss)]">
              <span className="size-1.5 rounded-full bg-[var(--loss)] motion-safe:animate-pulse" /> Live
            </span>
            <span className="mono text-[11px] text-muted tabular-nums">{time}</span>
            <span className="mono ml-auto text-[10px] uppercase tracking-[0.14em] text-muted">Module 04 · Chart patterns</span>
          </div>
          <svg viewBox="0 0 400 180" className="mt-1 w-full flex-1" aria-hidden preserveAspectRatio="none">
            <path d="M0,140 L40,120 L70,132 L110,96 L140,108 L180,70 L210,84 L250,52 L280,64 L320,30 L360,44 L400,20" fill="none" stroke="var(--fg)" strokeOpacity="0.75" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <path d="M0,150 L400,62" stroke="var(--brand)" strokeDasharray="6 6" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            {/* instructor's annotation */}
            <ellipse
              cx="210" cy="86" rx="34" ry="20" fill="none" stroke="var(--brand)" strokeWidth="2.5" vectorEffect="non-scaling-stroke"
              pathLength={1} strokeDasharray="1"
              style={{ strokeDashoffset: active ? 0 : 1, transition: "stroke-dashoffset 1.2s cubic-bezier(0.22,1,0.36,1) 0.4s" }}
            />
            <text x="250" y="122" fill="var(--brand)" fontSize="12" fontFamily="var(--font-mono)" className={cn("transition-opacity duration-700", active ? "opacity-100" : "opacity-0")}>higher low ✓</text>
          </svg>
          <div className="flex items-center justify-center gap-2 border-t border-ink/[0.06] py-2.5">
            {[Mic, Video, MonitorUp, Hand].map((Icon, i) => (
              <span key={i} className="flex size-8 items-center justify-center rounded-full bg-ink/[0.06] text-fg/80">
                <Icon className="size-3.5" aria-hidden />
              </span>
            ))}
            <span className="flex size-8 items-center justify-center rounded-full bg-danger/80 text-white">
              <PhoneOff className="size-3.5" aria-hidden />
            </span>
          </div>
        </div>

        {/* Side: participants + Q&A */}
        <div className="hidden min-h-0 flex-col gap-3 @xl:flex">
          <div className="grid grid-cols-2 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={cn("flex aspect-[4/3] items-center justify-center rounded-xl border bg-ink/[0.03]", i === 0 ? "border-accent/50" : "border-ink/[0.06]")}>
                <UserRound className="size-5 text-muted" aria-hidden />
              </div>
            ))}
          </div>
          <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-ink/[0.06] bg-ink/[0.02] p-2.5">
            <p className="mono flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted">
              <MessageSquare className="size-3" aria-hidden /> Q&amp;A · sample
            </p>
            <ul className="mt-2 space-y-2 overflow-hidden">
              {CHAT.map((m, i) => (
                <li
                  key={i}
                  className={cn("text-[11.5px] leading-snug transition-all duration-500", active ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0")}
                  style={{ transitionDelay: active ? `${500 + i * 350}ms` : "0ms" }}
                >
                  <span className={cn("mono mr-1 text-[10px]", m.who === "Instructor" ? "text-brand" : "text-muted")}>{m.who}</span>
                  <span className="text-fg/85">{m.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </VisualFrame>
  );
}
