"use client";

import { useState } from "react";
import { STACKED_CARDS, type BootcampPreview } from "./stacked-data";
import { StackedExperienceCard } from "./StackedExperienceCard";
import { useStackedScrollAnimation } from "./useStackedScrollAnimation";

export function StackedExperienceSection({ bootcamp }: { bootcamp: BootcampPreview | null }) {
  const cards = STACKED_CARDS;
  const { sectionRef, stageRef, enhanced, active, goTo } = useStackedScrollAnimation(cards.length);
  const [open, setOpen] = useState(0);
  const select = (i: number) => {
    if (enhanced) goTo(i);
    else
      setOpen((cur) => {
        const next = cur === i ? -1 : i;
        if (next >= 0) {
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.setTimeout(() => document.getElementById(`stack-card-${next}`)?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }), 60);
        }
        return next;
      });
  };

  return (
    <section aria-labelledby="stack-heading" className="relative bg-bg-deep">
      <div className="container-x pt-24 md:pt-36">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden /> The MES learning system
            </p>
            <h2 id="stack-heading" className="display-2 mt-4">
              Five ways in. <span className="text-muted">One way of thinking.</span>
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-muted">
            Structured study, chart logic, live classes, safe practice and a dashboard that tracks it all — each part
            built to reinforce the last.
          </p>
        </div>
      </div>

      {/* Pinned stage (desktop + motion) · native sticky stack otherwise */}
      <div
        ref={sectionRef}
        data-enhanced="false"
        data-compact="false"
        className="group/stack relative mt-10 md:mt-14 data-[enhanced=true]:mt-0 data-[enhanced=true]:pt-[76px] md:data-[enhanced=true]:pt-[92px]"
      >
        <div className="container-x">
          <div
            ref={stageRef}
            className="relative pb-16 group-data-[enhanced=true]/stack:pb-0"
            role="region"
            aria-roledescription="stacked cards"
            aria-label={`Learning paths, card ${active + 1} of ${cards.length}`}
          >
            {cards.map((card, i) => (
              <StackedExperienceCard
                key={card.id}
                card={card}
                index={i}
                total={cards.length}
                active={active === i}
                open={open === i}
                enhanced={enhanced}
                bootcamp={bootcamp}
                onSelect={select}
              />
            ))}
          </div>
        </div>

        {enhanced && (
          <div aria-hidden className="pointer-events-none absolute right-4 top-1/2 hidden translate-y-6 flex-col gap-2 2xl:flex">
            {cards.map((c, i) => (
              <span
                key={c.id}
                className={`h-8 w-[3px] rounded-full transition-colors duration-300 ${i === active ? "bg-accent" : i < active ? "bg-ink/30" : "bg-ink/10"}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
