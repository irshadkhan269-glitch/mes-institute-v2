import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionHeading } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { PatternCard } from "@/components/public/patterns/PatternCard";
import { CHART_PATTERNS } from "@/content/chart-patterns";
import { narrationCoverage } from "@/content/pattern-narration";

const FEATURED = ["head-and-shoulders", "double-bottom", "ascending-triangle", "bull-flag"];

/** Homepage teaser for the Chart Pattern Library. */
export function PatternLibrarySection() {
  const items = FEATURED.map((s) => CHART_PATTERNS.find((p) => p.slug === s)).filter((p) => p !== undefined);
  const voiced = narrationCoverage().done > 0;
  return (
    <section aria-labelledby="patterns-heading" className="relative overflow-hidden border-t border-line bg-bg py-24 md:py-32">
      <div aria-hidden className="pointer-events-none absolute -right-40 top-10 h-96 w-96 rounded-full bg-accent/[0.06] blur-3xl" />
      <div className="container-x relative">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Chart Pattern Library"
            title={
              <span id="patterns-heading">
                Watch a pattern form. <span className="text-muted">Candle by candle.</span>
              </span>
            }
            lede={`Short animated lessons that draw each pattern step by step${
              voiced ? ", narrated by an AI voice-over with background music," : ""
            } with synced captions and a full transcript.`}
          />
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link
              href="/chart-patterns"
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-fg px-5 text-[14px] font-medium text-bg-deep transition-colors hover:bg-accent"
            >
              Open the library
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
        </div>
        <Reveal className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((p) => (
            <PatternCard key={p.slug} pattern={p} />
          ))}
        </Reveal>
      </div>
    </section>
  );
}
