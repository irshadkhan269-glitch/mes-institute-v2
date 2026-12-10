import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BookOpenCheck, ChartCandlestick, IndianRupee, Lightbulb, ListChecks, ShieldAlert } from "lucide-react";
import { TRADER_QUIZ_GAME_URL } from "@/lib/trader-quiz";

export const metadata: Metadata = {
  title: "Who Wants to Be a Trader: stock market quiz game",
  description:
    "A stock market quiz game by MES Institute: 157 questions with plain explanations, examples and a jargon buster, played with virtual money. Education only, not investment advice.",
};

const SECTIONS = [
  { icon: BookOpenCheck, title: "Classic rounds", body: "Five rounds, from “What is” to “Why it happens”. Choose Beginner, Trader, Pro or Mixed difficulty." },
  { icon: ListChecks, title: "Term drill", body: "One market term at a time, from four sides: what it is, why it matters, how it works and what if." },
  { icon: IndianRupee, title: "Case studies", body: "Trades with real numbers. Work out the profit or loss, then check the full working." },
  { icon: ChartCandlestick, title: "Chart reading", body: "A candlestick chart with every question: candles, trends, support and resistance, patterns and RSI." },
] as const;

const STEPS = [
  ["Pick a section", "Start the game and choose one of the four sections. Every game is 15 questions."],
  ["Answer with virtual money", "You start with ₹1,00,000 of virtual money. A right answer adds the stake and a wrong answer deducts it."],
  ["Read the explanation", "Every answer comes with a plain explanation, an example and a jargon buster, so a wrong answer still teaches you something."],
] as const;

function PlayButton({ className = "" }: { className?: string }) {
  return (
    <a
      href={TRADER_QUIZ_GAME_URL}
      className={`group inline-flex h-14 items-center gap-2.5 rounded-[16px] bg-accent px-7 text-[16px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)] ${className}`}
    >
      <Lightbulb className="size-5" aria-hidden />
      Play the quiz
      <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </a>
  );
}

/** Information about the quiz game with a direct link to it. The game itself is a static page in /public. */
export default function TraderQuizPage() {
  return (
    <section aria-labelledby="trader-quiz-title" className="bg-bg pb-16 pt-28 md:pb-24 md:pt-32">
      <div className="container-x">
        <Link href="/trading-lab" className="inline-flex items-center gap-2 text-[14px] text-muted hover:text-brand">
          <ArrowLeft className="size-4" aria-hidden /> Trading Lab
        </Link>

        <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 id="trader-quiz-title" className="font-display text-[34px] leading-tight tracking-[-0.03em] text-fg md:text-[44px]">
              Who Wants to Be a Trader <span className="text-muted">stock market quiz game</span>
            </h1>
            <p className="mt-4 text-[16.5px] leading-relaxed text-muted">
              A quiz game by MES Institute with 157 questions on how markets work. Answer with virtual money and learn the reason behind every
              answer, before the market asks you the same question with real money.
            </p>
          </div>
          <PlayButton className="shrink-0" />
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {SECTIONS.map(({ icon: Icon, title, body }) => (
            <div key={title} className="panel p-6 md:p-7">
              <Icon className="size-6 text-brand" aria-hidden />
              <h2 className="mt-5 text-[19px] text-fg">{title}</h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-14 text-[26px] leading-tight tracking-[-0.02em] text-fg md:text-[30px]">How to play</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="panel p-6">
              <span className="mono grid size-8 place-items-center rounded-full bg-accent text-[13px] text-accent-ink">{i + 1}</span>
              <h3 className="mt-4 text-[17px] text-fg">{title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-col items-start gap-5 rounded-[24px] border border-line bg-card p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <p className="flex items-start gap-3 text-[14px] leading-relaxed text-muted">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
            <span>
              <strong className="font-medium text-fg">Virtual money only. Education, not advice.</strong> The charts in the game are made-up
              examples, not real stocks, and nothing in it is a recommendation to buy or sell anything. Your best scores and settings are saved
              only in your own browser.
            </span>
          </p>
          <PlayButton className="shrink-0" />
        </div>
      </div>
    </section>
  );
}
