import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Gamepad2, IndianRupee, LineChart, Receipt, ShieldAlert } from "lucide-react";
import { TRADEQUEST_SITE_URL } from "@/lib/tradequest";

export const metadata: Metadata = {
  title: "TradeQuest: paper trading game",
  description:
    "TradeQuest by MES Institute: practise trading NSE stocks, futures and options with practice money. No real money, no broker, no real trades.",
};

const POINTS = [
  { icon: IndianRupee, title: "Practice money", body: "You start with ₹10 lakh of practice money. Nothing real is ever at risk, so you can make mistakes and learn from them." },
  { icon: LineChart, title: "Built on NSE prices", body: "Trade stocks, futures and options on prices that start from real NSE data, and watch your positions move." },
  { icon: Receipt, title: "Charges like a real broker", body: "Brokerage, STT, GST and stamp duty are charged on every trade, so you see what a trade actually costs." },
] as const;

const STEPS = [
  ["Open TradeQuest", "Use the button on this page. TradeQuest opens on its own site in a new tab."],
  ["Create your TradeQuest account", "Sign in or create an account there. It is separate from your MES Institute login."],
  ["Place practice trades", "Buy and sell with practice money, track your profit and loss, and try again as often as you like."],
] as const;

function OpenButton({ className = "" }: { className?: string }) {
  return (
    <a
      href={TRADEQUEST_SITE_URL}
      target="_blank"
      rel="noopener"
      className={`group inline-flex h-14 items-center gap-2.5 rounded-[16px] bg-accent px-7 text-[16px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)] ${className}`}
    >
      <Gamepad2 className="size-5" aria-hidden />
      Open TradeQuest
      <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </a>
  );
}

/** Information about TradeQuest with a direct link to its own site. The game itself is not shown here. */
export default function TradeQuestPage() {
  return (
    <section aria-labelledby="tradequest-title" className="bg-bg pb-16 pt-28 md:pb-24 md:pt-32">
      <div className="container-x">
        <Link href="/trading-lab" className="inline-flex items-center gap-2 text-[14px] text-muted hover:text-brand">
          <ArrowLeft className="size-4" aria-hidden /> Trading Lab
        </Link>

        <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 id="tradequest-title" className="font-display text-[34px] leading-tight tracking-[-0.03em] text-fg md:text-[44px]">
              TradeQuest <span className="text-muted">paper trading game</span>
            </h1>
            <p className="mt-4 text-[16.5px] leading-relaxed text-muted">
              TradeQuest is a paper trading game by MES Institute. Place real-style orders, watch your positions move and learn what a trade actually
              costs, before any real money is involved.
            </p>
          </div>
          <OpenButton className="shrink-0" />
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {POINTS.map(({ icon: Icon, title, body }) => (
            <div key={title} className="panel p-6 md:p-7">
              <Icon className="size-6 text-brand" aria-hidden />
              <h2 className="mt-5 text-[19px] text-fg">{title}</h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-14 text-[26px] leading-tight tracking-[-0.02em] text-fg md:text-[30px]">How to start</h2>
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
              <strong className="font-medium text-fg">Practice money only. No real trades.</strong> TradeQuest does not connect to a broker, and results
              in the game don&apos;t predict real results. It runs on its own site, separate from mesinstitute.com.
            </span>
          </p>
          <OpenButton className="shrink-0" />
        </div>
      </div>
    </section>
  );
}
