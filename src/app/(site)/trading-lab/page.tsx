import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BarChart3, BookOpenCheck, Gamepad2, Lightbulb, LineChart, ShieldAlert, Target, Trophy, Wallet, Waypoints } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { Badge } from "@/components/ui/badge";
import { TradingLab } from "@/components/public/lab/TradingLab";
import { PracticeExercises } from "@/components/public/lab/PracticeExercises";

export const metadata: Metadata = {
  title: "Trading Practice Lab",
  description:
    "Practise reading charts and indicators on simulated data. An educational lab — no live prices, no broker connection, no real trades.",
};

const PLANNED = [
  { icon: Wallet, title: "Virtual portfolios", d: "Track a practice portfolio with position sizing and risk rules built in." },
  { icon: LineChart, title: "Strategy backtesting", d: "Test a written rule set on historical data and study the drawdowns, not just the results." },
  { icon: BarChart3, title: "Market data API", d: "Delayed or end-of-day data for study, clearly labelled and never used for execution." },
  { icon: Target, title: "Learning analytics", d: "See which concepts you have mastered and which need another pass." },
  { icon: Trophy, title: "Gamification", d: "Streaks and badges for consistent practice — rewarding process, not profits." },
];

export default function TradingLabPage() {
  return (
    <>
      <PageHero
        eyebrow="Trading Practice Lab"
        title={
          <>
            Practise the reading. <span className="text-muted">Skip the risk.</span>
          </>
        }
        lede="An interactive chart on simulated data: move the crosshair, switch indicators on and off, and see textbook structures exactly where they formed. Then test yourself."
      />

      <div className="sticky top-[76px] z-30 border-y border-profit/25 bg-profit-soft/90 backdrop-blur md:top-[84px]">
        <div className="container-x flex items-center gap-3 py-2.5 text-[13px] text-fg/90">
          <ShieldAlert className="size-4 shrink-0 text-brand" aria-hidden />
          <p>
            <strong className="font-medium text-fg">Simulated data for education. No real trades.</strong>{" "}
            <span className="text-muted">Nothing here connects to a broker or reflects live prices.</span>
          </p>
        </div>
      </div>

      <section aria-labelledby="lab-title" className="bg-bg py-14 md:py-20">
        <div className="container-x">
          <h2 id="lab-title" className="sr-only">
            Interactive chart
          </h2>
          <TradingLab />
          <Link
            href="/trading-lab/simulator"
            className="panel group mt-6 flex flex-col gap-4 border-accent/30 p-6 transition-colors hover:border-accent/60 md:flex-row md:items-center md:justify-between md:p-7"
          >
            <span className="flex items-start gap-4">
              <Waypoints className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden />
              <span>
                <span className="block text-[17px] text-fg">Practice Simulator</span>
                <span className="mt-1 block text-[14px] leading-relaxed text-muted">
                  Replay simulated sessions and place virtual orders with a stop-loss, a target and risk-based position sizing. Every trade goes in a journal.
                </span>
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-2 text-[14px] text-fg/85 group-hover:text-brand">
              Open the simulator <ArrowUpRight className="size-4" aria-hidden />
            </span>
          </Link>
          <Link
            href="/trading-lab/tradequest"
            className="panel group mt-4 flex flex-col gap-4 p-6 transition-colors hover:border-accent/40 md:flex-row md:items-center md:justify-between md:p-7"
          >
            <span className="flex items-start gap-4">
              <Gamepad2 className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden />
              <span>
                <span className="block text-[17px] text-fg">TradeQuest</span>
                <span className="mt-1 block text-[14px] leading-relaxed text-muted">
                  A paper trading game: trade stocks, futures and options with ₹10 lakh of practice money, on prices built from real NSE data, with
                  real-broker charges.
                </span>
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-2 text-[14px] text-fg/85 group-hover:text-brand">
              Play TradeQuest <ArrowUpRight className="size-4" aria-hidden />
            </span>
          </Link>
          <Link
            href="/trading-lab/who-wants-to-be-a-trader"
            className="panel group mt-4 flex flex-col gap-4 p-6 transition-colors hover:border-accent/40 md:flex-row md:items-center md:justify-between md:p-7"
          >
            <span className="flex items-start gap-4">
              <Lightbulb className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden />
              <span>
                <span className="block text-[17px] text-fg">Who Wants to Be a Trader</span>
                <span className="mt-1 block text-[14px] leading-relaxed text-muted">
                  A quiz game with 157 questions on how markets work: classic rounds, term drills, case studies with real numbers and chart reading.
                  Played with virtual money, with an explanation after every answer.
                </span>
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-2 text-[14px] text-fg/85 group-hover:text-brand">
              Play the quiz <ArrowUpRight className="size-4" aria-hidden />
            </span>
          </Link>
        </div>
      </section>

      <section aria-labelledby="indicators-title" className="border-t border-line bg-bg-deep py-20 md:py-28">
        <div className="container-x">
          <SectionHeading
            eyebrow="Educational indicators"
            title={<span id="indicators-title">What each line is telling you</span>}
            lede="Indicators summarise price. They don't add new information — they make some of it easier to see."
          />
          <Reveal className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              ["SMA 20", "The average close of the last 20 sessions. Smooths noise so the direction of travel is easier to read; it reacts slowly by design."],
              ["EMA 9", "An average that weights recent sessions more heavily, so it turns sooner than a simple average — and gives more false turns."],
              ["RSI 14", "Compares the size of recent gains with recent losses on a 0–100 scale. Readings near 70 or 30 describe stretched moves, not reversals."],
              ["Volume", "How much traded in each session. Expanding volume on a breakout suggests broad participation; thin volume deserves caution."],
            ].map(([k, d]) => (
              <div key={k} className="panel p-6">
                <p className="mono text-[12px] text-brand">{k}</p>
                <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{d}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="practice-title" className="border-t border-line bg-bg py-20 md:py-28">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading
              eyebrow="Practice exercises"
              title={<span id="practice-title">What is this? Five quick checks.</span>}
              lede="Each answer comes with an explanation. Get one wrong and it's the most useful minute of your day."
            />
            <BookOpenCheck className="hidden size-10 text-brand/60 md:block" aria-hidden />
          </div>
          <div className="mt-10">
            <PracticeExercises />
          </div>
        </div>
      </section>

      <section aria-labelledby="next-title" className="border-t border-line bg-bg-deep py-20 md:py-28">
        <div className="container-x">
          <SectionHeading
            eyebrow="What's next for the Lab"
            title={<span id="next-title">Built to grow with you</span>}
            lede="The Lab keeps growing. The Practice Simulator is live; these features are planned — not available yet."
          />
          <Reveal className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PLANNED.map((p) => (
              <div key={p.title} className="panel p-6 md:p-7">
                <div className="flex items-center justify-between">
                  <p.icon className="size-5 text-muted" aria-hidden />
                  <Badge>Planned</Badge>
                </div>
                <h3 className="mt-5 text-[18px]">{p.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{p.d}</p>
              </div>
            ))}
          </Reveal>
          <div className="mt-12 flex flex-col items-start gap-4 rounded-[28px] border border-line p-7 md:flex-row md:items-center md:justify-between md:p-9">
            <p className="max-w-xl text-[15px] leading-relaxed text-fg/85">
              The Lab supports the curriculum. The 30-Day Practical Stock Market Bootcamp teaches the framework behind every exercise here.
            </p>
            <Link href="/courses/30-day-bootcamp" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-fg px-5 text-[14px] font-medium text-bg-deep hover:bg-accent">
              Explore the Bootcamp <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
