import Link from "next/link";
import { ArrowRight, Gamepad2 } from "lucide-react";
import { SectionHeading } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { TRADEQUEST_PATH } from "@/lib/tradequest";

const POINTS = [
  ["Practice money", "Start with ₹10 lakh of practice money. Nothing real is ever at risk."],
  ["Built on NSE prices", "Trade stocks, futures and options on prices that start from real NSE data."],
  ["Charges like a real broker", "Brokerage, STT, GST and stamp duty are charged on every trade, so results stay honest."],
] as const;

/** Homepage pointer to TradeQuest, the paper trading game that lives in the Trading Lab. */
export function TradeQuestSection() {
  return (
    <section aria-labelledby="tradequest-heading" className="relative overflow-hidden border-t border-line bg-bg-deep py-24 md:py-32">
      <div aria-hidden className="pointer-events-none absolute -left-40 bottom-0 h-96 w-96 rounded-full bg-accent/[0.06] blur-3xl" />
      <div className="container-x relative">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="New in the Trading Lab"
            title={
              <span id="tradequest-heading">
                TradeQuest. <span className="text-muted">Trade the market with money you can&apos;t lose.</span>
              </span>
            }
            lede="A paper trading game by MES Institute. Place real-style orders, watch your positions move and learn what a trade actually costs, before any real money is involved."
          />
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link
              href={TRADEQUEST_PATH}
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-fg px-5 text-[14px] font-medium text-bg-deep transition-colors hover:bg-accent hover:text-accent-ink"
            >
              <Gamepad2 className="size-4" aria-hidden />
              Play TradeQuest
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
        </div>
        <Reveal className="mt-12 grid gap-4 md:grid-cols-3">
          {POINTS.map(([title, body]) => (
            <div key={title} className="panel p-6 md:p-7">
              <h3 className="text-[18px] text-fg">{title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
