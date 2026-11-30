"use client";

import { memo } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BootcampPreview, StackedCardConfig } from "./stacked-data";
import { BootcampVisual } from "./visuals/BootcampVisual";
import { TechnicalVisual } from "./visuals/TechnicalVisual";
import { LiveClassVisual } from "./visuals/LiveClassVisual";
import { TradingTerminalVisual } from "./visuals/TradingTerminalVisual";
import { AcademyVisual } from "./visuals/AcademyVisual";

// Each card is a step deeper in the deck: a touch more contrast per card so stacked strips stay distinct
// (lighter in dark mode, slightly darker in light mode).
const SURFACES = [0, 1, 2, 3, 4].map(
  (i) =>
    `linear-gradient(180deg, color-mix(in srgb, var(--card) ${100 - 2.5 * i}%, var(--ink)) 0%, color-mix(in srgb, var(--card-2) ${100 - 2.5 * i}%, var(--ink)) 100%)`,
);

export const StackedExperienceCard = memo(function StackedExperienceCard({
  card,
  index,
  total,
  active,
  open,
  enhanced,
  bootcamp,
  onSelect,
}: {
  card: StackedCardConfig;
  index: number;
  total: number;
  /** Expanded card in the pinned (desktop) deck */
  active: boolean;
  /** Expanded card in the accordion (mobile / reduced motion) */
  open: boolean;
  enhanced: boolean;
  bootcamp: BootcampPreview | null;
  onSelect: (i: number) => void;
}) {
  const headingId = `stack-card-${index}-title`;
  const expanded = enhanced ? active : open;
  return (
    <article
      id={`stack-card-${index}`}
      data-stack-card
      data-active={expanded}
      aria-labelledby={headingId}
      onFocusCapture={(e) => {
        // Keyboard users tabbing into a stacked card bring it forward
        if (enhanced && !active && (e.target as HTMLElement).closest("[data-stack-body]")) onSelect(index);
      }}
      style={{ background: SURFACES[index % SURFACES.length], ["--i" as string]: index, ["--z" as string]: index + 1 }}
      className={cn(
        "group/card relative flex scroll-mt-24 flex-col overflow-hidden rounded-[28px] border border-ink/[0.09] shadow-[0_-24px_60px_-28px_hsl(var(--shadow-color)/calc(0.85*var(--shadow-k))),inset_0_1px_0_rgba(255,255,255,0.06)]",
        // Accordion mode (mobile / reduced motion): overlapping stacked cards, one open at a time
        "relative",
        !enhanced && "z-[var(--z)] [&:not(:first-child)]:-mt-3",
        // Enhanced mode (desktop): absolutely stacked, driven by GSAP
        "group-data-[enhanced=true]/stack:absolute group-data-[enhanced=true]/stack:inset-x-0 group-data-[enhanced=true]/stack:top-0 group-data-[enhanced=true]/stack:mb-0 group-data-[enhanced=true]/stack:will-change-transform group-data-[enhanced=true]/stack:transform-gpu group-data-[enhanced=true]/stack:backface-hidden",
      )}
    >
      {/* depth shade for compressed cards */}
      <div data-stack-shade aria-hidden className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] bg-bg-deep opacity-0" />
      <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(180deg,transparent,black_30%,transparent)]" />

      {/* Title strip — always visible, even when the card is compressed in the stack */}
      <button
        type="button"
        onClick={() => onSelect(index)}
        className="relative z-10 flex h-[var(--strip,64px)] w-full shrink-0 items-center gap-4 px-5 text-left md:px-8"
        aria-controls={`stack-card-${index}-body`}
        aria-expanded={expanded}
      >
        <span className="mono text-[12px] text-brand">{card.index}</span>
        <span className="h-4 w-px bg-ink/15" aria-hidden />
        <span id={headingId} className="truncate font-display text-[16px] tracking-[-0.02em] text-fg md:text-[18px]">
          {card.title}
        </span>
        <span className="ml-auto hidden items-center gap-3 sm:flex">
          <span className="mono text-[10.5px] uppercase tracking-[0.18em] text-muted">{card.tag}</span>
          <span className="mono text-[10.5px] text-muted">
            {card.index}/{String(total).padStart(2, "0")}
          </span>
          <span className="flex size-8 items-center justify-center rounded-full border border-ink/10 text-muted transition-colors group-data-[active=true]/card:border-accent/40 group-data-[active=true]/card:text-brand">
            <ArrowUpRight className="size-3.5" aria-hidden />
          </span>
        </span>
      </button>

      {/* Body: GSAP-driven in the pinned deck; grid-rows accordion otherwise */}
      <div
        className={cn(
          "relative z-10 grid min-h-0 flex-1",
          !enhanced && "transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          !enhanced && !open ? "grid-rows-[0fr]" : "grid-rows-[1fr]",
        )}
      >
      <div className="min-h-0 overflow-hidden" inert={!enhanced && !open}>
      <div
        id={`stack-card-${index}-body`}
        data-stack-body
        className="grid h-full gap-8 px-5 pb-6 pt-2 md:px-8 md:pb-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12 group-data-[enhanced=true]/stack:gap-4 group-data-[enhanced=true]/stack:pb-4 group-data-[enhanced=true]/stack:transform-gpu group-data-[enhanced=true]/stack:will-change-[transform,opacity] max-md:group-data-[enhanced=true]/stack:grid-rows-[auto_minmax(0,1fr)] md:group-data-[enhanced=true]/stack:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:group-data-[enhanced=true]/stack:gap-8 md:group-data-[enhanced=true]/stack:pb-6 lg:group-data-[enhanced=true]/stack:gap-12"
      >
        <div className="flex min-w-0 flex-col justify-center lg:py-4 group-data-[compact=true]/stack:lg:py-0">
          <h3 className="display-3 max-w-[16ch] text-[clamp(28px,3vw,46px)] max-md:group-data-[compact=true]/stack:text-[25px] group-data-[compact=true]/stack:lg:text-[clamp(28px,2.6vw,38px)]">{card.headline}</h3>
          <p className="mt-5 max-w-[30rem] text-[15.5px] leading-relaxed text-[var(--muted)] group-data-[compact=true]/stack:mt-3 group-data-[compact=true]/stack:line-clamp-3 group-data-[compact=true]/stack:text-[14px] max-sm:group-data-[compact=true]/stack:hidden">{card.description}</p>
          <ul className="mt-6 flex flex-wrap gap-2 group-data-[compact=true]/stack:hidden" aria-label="Highlights">
            {card.points.map((p) => (
              <li key={p} className="rounded-full border border-ink/10 bg-ink/[0.03] px-3 py-1.5 text-[12.5px] text-fg/80">
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-8 group-data-[compact=true]/stack:mt-4">
            <Link
              href={card.cta.href}
              className="group/cta inline-flex h-12 items-center gap-3 rounded-full bg-fg pl-6 pr-1.5 text-[14px] font-medium text-bg-deep transition-colors hover:bg-accent"
            >
              {card.cta.label}
              <span className="flex size-9 items-center justify-center rounded-full bg-bg-deep text-fg transition-transform duration-300 group-hover/cta:translate-x-0.5">
                <ArrowRight className="size-4" aria-hidden />
              </span>
            </Link>
          </div>
        </div>

        <div className="relative min-h-[300px] min-w-0 sm:min-h-[340px] lg:min-h-0 group-data-[enhanced=true]/stack:min-h-0">
          <CardVisual visual={card.visual} active={expanded} bootcamp={bootcamp} />
        </div>
      </div>
      </div>
      </div>
    </article>
  );
});

function CardVisual({ visual, active, bootcamp }: { visual: StackedCardConfig["visual"]; active: boolean; bootcamp: BootcampPreview | null }) {
  switch (visual) {
    case "bootcamp":
      return <BootcampVisual active={active} preview={bootcamp} />;
    case "technical":
      return <TechnicalVisual active={active} />;
    case "live":
      return <LiveClassVisual active={active} />;
    case "lab":
      return <TradingTerminalVisual active={active} />;
    case "academy":
      return <AcademyVisual active={active} />;
  }
}
