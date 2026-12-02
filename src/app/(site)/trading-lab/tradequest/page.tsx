import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ShieldAlert } from "lucide-react";
import { TRADEQUEST_APP_URL } from "@/lib/tradequest";

export const metadata: Metadata = {
  title: "TradeQuest: paper trading game",
  description:
    "TradeQuest by MES Institute: practise trading NSE stocks, futures and options with practice money. No real money, no broker, no real trades.",
};

/**
 * TradeQuest inside the Trading Lab. The app is an independent product with its own look, so it runs in a
 * frame and keeps a fixed dark surface around it: the MES light/dark theme does not reach inside.
 */
export default function TradeQuestPage() {
  return (
    <section aria-labelledby="tradequest-title" className="bg-bg-deep pb-10 pt-[104px] md:pb-14 md:pt-[116px]">
      <div className="container-x">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden />
              Trading Practice Lab · TradeQuest
            </p>
            <h1 id="tradequest-title" className="mt-3 text-[28px] leading-tight tracking-[-0.02em] text-fg md:text-[34px]">
              TradeQuest <span className="text-muted">paper trading game</span>
            </h1>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link href="/trading-lab" className="glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] text-fg hover:border-ink/30">
              <ArrowLeft className="size-4" aria-hidden /> Trading Lab
            </Link>
            <a
              href={TRADEQUEST_APP_URL}
              target="_blank"
              rel="noopener"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-fg px-5 text-[14px] font-medium text-bg-deep hover:bg-accent hover:text-accent-ink"
            >
              Open full screen <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </div>
        </div>

        <p className="mt-5 flex items-start gap-2.5 text-[13px] leading-relaxed text-muted">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          <span>
            <strong className="font-medium text-fg">Practice money only. No real trades.</strong> TradeQuest does not connect to a broker, and
            results in the game don&apos;t predict real results.
          </span>
        </p>

        {/* Fixed dark frame: TradeQuest brings its own design and ignores the site theme. */}
        <div
          data-theme="dark"
          className="mt-6 overflow-hidden rounded-[20px] border border-white/10 bg-[#0f1115] shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)]"
          style={{ colorScheme: "dark" }}
        >
          <iframe
            src={TRADEQUEST_APP_URL}
            title="TradeQuest paper trading game"
            allow="fullscreen; clipboard-write"
            className="block h-[calc(100svh-150px)] min-h-[640px] w-full border-0 bg-[#0f1115]"
          />
        </div>

        <p className="mt-4 text-[13px] text-muted">
          TradeQuest is a separate app by MES Institute. If it doesn&apos;t load here,{" "}
          <a href={TRADEQUEST_APP_URL} target="_blank" rel="noopener" className="text-brand underline-offset-4 hover:underline">
            open it in a new tab
          </a>
          .
        </p>
      </div>
    </section>
  );
}
