import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CandlestickChart, Gamepad2, Lightbulb, Repeat, ShieldAlert, ShieldCheck, Target, TrendingUp, Waypoints, Zap } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";

export const metadata: Metadata = {
  title: "Trading Lab: learn the market by playing",
  description:
    "The MES Institute Trading Lab: a practice chart, a trading simulator, the TradeQuest paper trading game and a market quiz. Virtual money and simulated prices, for education only.",
};

const WHY = [
  { icon: ShieldCheck, title: "Mistakes cost nothing", body: "A wrong trade here costs virtual money, not savings. You can make the classic beginner mistakes early, where they are free." },
  { icon: Zap, title: "Feedback right away", body: "Every answer, order and exit shows its result and the reason at once. In a real account the same lesson can take weeks and real losses." },
  { icon: Repeat, title: "Practice builds habit", body: "Reading about a stop-loss is easy. Placing one every time is a habit, and habits come from repetition. Games make people repeat." },
  { icon: TrendingUp, title: "Progress you can see", body: "Scores, levels and a trade journal show what you have understood and what needs another pass. The Lab rewards process, not profits." },
] as const;

const TOOLS = [
  {
    icon: Lightbulb,
    title: "Who Wants to Be a Trader",
    kind: "Quiz game",
    body: "157 questions on how markets work, played with ₹1,00,000 of virtual money. Every answer comes with an explanation, an example and a jargon buster.",
    best: "Best for: building the basics and the vocabulary",
    cta: "Play the quiz",
    href: "/trading-lab/who-wants-to-be-a-trader",
  },
  {
    icon: CandlestickChart,
    title: "Trading Practice Lab",
    kind: "Interactive chart",
    body: "A chart on simulated data. Move the crosshair, switch SMA, EMA, RSI and volume on and off, then test yourself with five quick checks.",
    best: "Best for: learning to read charts and indicators",
    cta: "Open the Practice Lab",
    href: "/trading-lab/practice-lab",
  },
  {
    icon: Waypoints,
    title: "Practice Simulator",
    kind: "Trade replay",
    body: "Replay simulated sessions and place virtual orders with a stop-loss, a target and risk-based position sizing. Every trade goes in a journal.",
    best: "Best for: practising risk rules, one trade at a time",
    cta: "Open the simulator",
    href: "/trading-lab/simulator",
  },
  {
    icon: Gamepad2,
    title: "TradeQuest",
    kind: "Paper trading game",
    body: "Trade stocks, futures and options with ₹10 lakh of practice money, on prices built from real NSE data, with real-broker charges on every trade.",
    best: "Best for: putting it all together",
    cta: "Play TradeQuest",
    href: "/trading-lab/tradequest",
  },
] as const;

/** Overview of the Trading Lab: what it is, why practice through games matters, and a card for each tool. */
export default function TradingLabOverviewPage() {
  return (
    <>
      <section aria-labelledby="lab-overview-title" className="bg-bg pb-14 pt-28 md:pb-20 md:pt-32">
        <div className="container-x">
          <div className="max-w-3xl">
            <p className="eyebrow flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden />
              Trading Lab
            </p>
            <h1 id="lab-overview-title" className="mt-4 font-display text-[34px] leading-tight tracking-[-0.03em] text-fg md:text-[44px]">
              Learn the market by playing. <span className="text-muted">Risk nothing while you learn.</span>
            </h1>
            <p className="mt-4 text-[16.5px] leading-relaxed text-muted">
              The Trading Lab is the practice ground of MES Institute. It turns what you learn in class into games and simulations: a quiz, a
              chart to read, a simulator and a paper trading game. Everything runs on virtual money and practice prices, so you can try, fail
              and try again before any real money is involved.
            </p>
          </div>

          <div className="mt-8 flex items-start gap-3 rounded-[20px] border border-profit/25 bg-profit-soft/70 px-5 py-4 text-[13.5px] leading-relaxed text-fg/90">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <p>
              <strong className="font-medium text-fg">Virtual money and practice prices. No real trades.</strong>{" "}
              <span className="text-muted">Nothing in the Lab connects to a broker, and results here do not predict real results.</span>
            </p>
          </div>

          <h2 className="mt-14 text-[26px] leading-tight tracking-[-0.02em] text-fg md:text-[30px]">Choose where to start</h2>
          <Reveal className="mt-6 grid gap-4 md:grid-cols-2">
            {TOOLS.map(({ icon: Icon, title, kind, body, best, cta, href }) => (
              <Link key={href} href={href} className="panel group flex flex-col p-6 transition-colors hover:border-accent/50 md:p-7">
                <span className="flex items-center justify-between gap-3">
                  <span className="grid size-12 place-items-center rounded-[14px] bg-accent/10 text-brand">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <span className="mono rounded-full border border-line px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-muted">{kind}</span>
                </span>
                <span className="mt-5 block text-[21px] leading-tight tracking-[-0.02em] text-fg">{title}</span>
                <span className="mt-2 block text-[14.5px] leading-relaxed text-muted">{body}</span>
                <span className="mt-3 block text-[13.5px] text-fg/85">{best}</span>
                <span className="mt-6 inline-flex h-11 items-center gap-2 self-start rounded-full bg-accent px-5 text-[14px] font-medium text-accent-ink transition-colors group-hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]">
                  {cta} <ArrowUpRight className="size-4" aria-hidden />
                </span>
              </Link>
            ))}
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="lab-why-title" className="border-t border-line bg-bg-deep py-16 md:py-24">
        <div className="container-x">
          <div className="max-w-3xl">
            <p className="eyebrow flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden />
              Why practice through games
            </p>
            <h2 id="lab-why-title" className="mt-4 text-[26px] leading-tight tracking-[-0.02em] text-fg md:text-[30px]">
              Trading is a skill, and skills are built by doing
            </h2>
            <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
              Nobody learns to drive from a book alone. Markets are the same: you can know what a stop-loss is and still not use one when it
              matters. Games let you practise the decision itself, many times, with a score that tells you how you did.
            </p>
          </div>
          <Reveal className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {WHY.map(({ icon: Icon, title, body }) => (
              <div key={title} className="panel p-6 md:p-7">
                <Icon className="size-6 text-brand" aria-hidden />
                <h3 className="mt-5 text-[18px] text-fg">{title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="lab-path-title" className="border-t border-line bg-bg py-16 md:py-24">
        <div className="container-x">
          <h2 id="lab-path-title" className="text-[26px] leading-tight tracking-[-0.02em] text-fg md:text-[30px]">
            A simple path through the Lab
          </h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {TOOLS.map(({ title, href }, i) => (
              <li key={href} className="panel p-6">
                <span className="mono grid size-8 place-items-center rounded-full bg-accent text-[13px] text-accent-ink">{i + 1}</span>
                <h3 className="mt-4 text-[17px] text-fg">
                  <Link href={href} className="hover:text-brand">
                    {title}
                  </Link>
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
                  {["Learn the words and the reasons.", "Learn to read what a chart is saying.", "Practise one trade at a time with a risk rule.", "Trade a full practice account like a real one."][i]}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-12 flex flex-col items-start gap-4 rounded-[28px] border border-line p-7 md:flex-row md:items-center md:justify-between md:p-9">
            <p className="flex max-w-xl items-start gap-3 text-[15px] leading-relaxed text-fg/85">
              <Target className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
              <span>The Lab supports the curriculum. The 30-Day Practical Stock Market Bootcamp teaches the framework behind every game here.</span>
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
