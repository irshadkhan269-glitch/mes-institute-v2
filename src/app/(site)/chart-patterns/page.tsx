import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Captions, FlaskConical, ShieldAlert, Sparkles } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { PatternCard } from "@/components/public/patterns/PatternCard";
import { PatternLessonPlayer } from "@/components/public/patterns/PatternLessonPlayer";
import { CHART_PATTERNS, FAMILY_LABEL, type PatternFamily } from "@/content/chart-patterns";
import { getNarration, narrationCoverage } from "@/content/pattern-narration";

export const metadata: Metadata = {
  title: "Chart Pattern Library",
  description:
    "Animated chart pattern lessons — Head and Shoulders, Double Top and Bottom, triangles, flags and Cup and Handle — drawn candle by candle and narrated with synced captions.",
};

const FAMILY_INTRO: Record<PatternFamily, string> = {
  reversal: "Structures that can mark the end of a trend — and the exact line that has to break before they count.",
  continuation: "Pauses inside a trend. They describe where the trend may resume, and where the idea is wrong.",
};

export default function ChartPatternsPage() {
  const featured = CHART_PATTERNS[0];
  const coverage = narrationCoverage();
  const voiced = coverage.done > 0;

  return (
    <>
      <PageHero
        eyebrow="Chart Pattern Library"
        title={
          <>
            See the pattern form. <span className="text-muted">Hear it explained.</span>
          </>
        }
        lede="Eight textbook chart patterns, drawn candle by candle and narrated step by step — with synced captions, a full transcript and chapters you can jump between."
      >
        <ul className="flex flex-wrap gap-2 text-[13px] text-fg/85">
          {[
            [FlaskConical, `${CHART_PATTERNS.length} animated lessons`],
            [Captions, "Synced captions + transcript"],
            [Sparkles, voiced ? "AI voice-over + background music" : "AI voice-over coming soon"],
          ].map(([Icon, label]) => {
            const I = Icon as typeof Sparkles;
            return (
              <li key={label as string} className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-2">
                <I className="size-4 text-brand" aria-hidden />
                {label as string}
              </li>
            );
          })}
        </ul>
      </PageHero>

      <div className="border-b border-profit/25 bg-profit-soft/90">
        <div className="container-x flex items-center gap-3 py-2.5 text-[13px] text-fg/90">
          <ShieldAlert className="size-4 shrink-0 text-brand" aria-hidden />
          <p>
            <strong className="font-medium text-fg">Illustrative charts on simulated data.</strong>{" "}
            <span className="text-muted">Patterns describe probabilities, not certainties. Education only — not investment advice.</span>
          </p>
        </div>
      </div>

      <section aria-labelledby="featured-title" className="bg-bg py-16 md:py-24">
        <div className="container-x">
          <SectionHeading
            eyebrow="Start here"
            title={<span id="featured-title">{featured.name}, in {featured.steps.length} chapters</span>}
            lede="Press play, or jump to any chapter from the transcript. Keyboard: Space to play or pause, ← → for chapters, C for captions, B for music."
          />
          <PatternLessonPlayer
            className="mt-10"
            pattern={featured}
            narration={getNarration(featured.slug)}
            next={{ href: `/chart-patterns/${CHART_PATTERNS[1].slug}`, name: CHART_PATTERNS[1].name }}
          />
        </div>
      </section>

      {(["reversal", "continuation"] as PatternFamily[]).map((family, idx) => {
        const items = CHART_PATTERNS.filter((p) => p.family === family);
        return (
          <section
            key={family}
            aria-labelledby={`${family}-title`}
            className={idx === 0 ? "border-t border-line bg-bg-deep py-20 md:py-28" : "border-t border-line bg-bg py-20 md:py-28"}
          >
            <div className="container-x">
              <SectionHeading
                eyebrow={`${FAMILY_LABEL[family]} patterns`}
                title={<span id={`${family}-title`}>{family === "reversal" ? "When a trend may be turning" : "When a trend is catching its breath"}</span>}
                lede={FAMILY_INTRO[family]}
              />
              <Reveal className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {items.map((p) => (
                  <PatternCard key={p.slug} pattern={p} />
                ))}
              </Reveal>
            </div>
          </section>
        );
      })}

      <section aria-labelledby="practise-title" className="border-t border-line bg-bg-deep py-20 md:py-24">
        <div className="container-x">
          <div className="flex flex-col items-start gap-6 rounded-[28px] border border-line p-7 md:flex-row md:items-center md:justify-between md:p-10">
            <div className="max-w-2xl">
              <h2 id="practise-title" className="display-3">
                Watched it? <span className="text-muted">Now find it yourself.</span>
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted">
                The Trading Practice Lab hides these structures in a longer simulated chart, with exercises that check you can spot them
                without the labels.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/trading-lab" className="inline-flex h-11 items-center gap-2 rounded-full bg-fg px-5 text-[14px] font-medium text-bg-deep hover:bg-accent">
                Open the Trading Lab <ArrowUpRight className="size-4" aria-hidden />
              </Link>
              <Link href="/courses/30-day-bootcamp" className="glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] text-fg hover:border-ink/30">
                Explore the Bootcamp
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
