import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ShieldAlert } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/PageHero";
import { SimulatorLoader } from "@/components/public/lab/sim/SimulatorLoader";

export const metadata: Metadata = {
  title: "Trading Practice Simulator",
  description:
    "Replay simulated market sessions, place virtual buy and short orders with a stop-loss and target, size positions with a risk rule and keep a trade journal. Virtual money, simulated prices, no broker.",
};

const RULES = [
  ["Next-session fills", "Orders are placed after a session closes and fill at the next session's open — like deciding in the evening and acting the next morning."],
  ["Stops first", "Stop-loss and target are checked every session. If price gaps through a level you get the open, and if one session touches both, the stop is assumed to fill first."],
  ["Cash only", "One position at a time, long or short, fully backed by your virtual cash. No leverage, no margin, no charges."],
  ["Risk-based sizing", "Set a stop and a risk percentage and the ticket suggests a quantity that loses about that much of your equity if the stop is hit."],
] as const;

export default function SimulatorPage() {
  return (
    <>
      <PageHero
        eyebrow="Trading Practice Lab · Simulator"
        title={
          <>
            Place the trade. <span className="text-muted">Risk nothing.</span>
          </>
        }
        lede="Replay simulated market sessions one at a time, place virtual buy and short orders with a stop-loss and a target, and see how a simple risk rule changes your results. You start with ₹1,00,000 of virtual money."
      />

      <div className="sticky top-[76px] z-30 border-y border-profit/25 bg-profit-soft/90 backdrop-blur md:top-[84px]">
        <div className="container-x flex items-center gap-3 py-2.5 text-[13px] text-fg/90">
          <ShieldAlert className="size-4 shrink-0 text-brand" aria-hidden />
          <p>
            <strong className="font-medium text-fg">Simulated prices, virtual money. No real trades.</strong>{" "}
            <span className="text-muted">Nothing here connects to a broker, and simulator results don&apos;t predict real results.</span>
          </p>
        </div>
      </div>

      <section aria-label="Simulator" className="bg-bg py-10 md:py-14">
        <div className="container-x">
          <SimulatorLoader />
        </div>
      </section>

      <section aria-labelledby="rules-title" className="border-t border-line bg-bg-deep py-20 md:py-24">
        <div className="container-x">
          <SectionHeading
            eyebrow="How it works"
            title={<span id="rules-title">Simple rules, on purpose</span>}
            lede="The simulator keeps the mechanics simple so the lesson is about decisions: where you enter, where you're wrong, and how much you risk."
          />
          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {RULES.map(([title, body]) => (
              <div key={title} className="panel p-6">
                <h3 className="text-[17px] text-fg">{title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/trading-lab" className="inline-flex h-11 items-center gap-2 rounded-full bg-fg px-5 text-[14px] font-medium text-bg-deep hover:bg-accent">
              Back to the Trading Lab <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            <Link href="/chart-patterns" className="glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] text-fg hover:border-ink/30">
              Chart Pattern Library
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
