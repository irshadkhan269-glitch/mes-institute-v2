import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, Scale } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { BrokerDisclosure, BrokerLogo, FactValue, LoginNote, OpenDematButton } from "@/components/public/brokers/broker-ui";
import { listBrokers } from "@/lib/data/brokers";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Compare Stock Brokers",
  description:
    "Compare the charges and facilities of the stock brokers MES Institute works with, then open a demat account on the broker's own site.",
};

const HIGHLIGHTS = ["account_opening", "equity_delivery", "fno"];

export default async function BrokersPage() {
  const brokers = await listBrokers();
  return (
    <>
      <PageHero
        eyebrow="Broker Comparison"
        title={
          <>
            Compare Stock Brokers. <span className="text-muted">Choose the one that matches your requirements.</span>
          </>
        }
        lede="See each broker's charges and facilities side by side, then open your demat account on the broker's own site or app."
      >
        <Link
          href="/brokers/compare"
          className="group inline-flex h-12 items-center gap-2 rounded-full bg-fg px-6 text-[15px] font-medium text-bg-deep transition-colors hover:bg-accent hover:text-accent-ink"
        >
          <Scale className="size-4" aria-hidden />
          Compare all brokers
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
        <Link
          href="/brokers/finder"
          className="ml-0 mt-3 inline-flex h-12 items-center gap-2 rounded-full border border-line-strong bg-card px-6 text-[15px] text-fg transition-colors hover:border-accent/60 sm:ml-3 sm:mt-0"
        >
          <Compass className="size-4 text-brand" aria-hidden />
          Not sure? Try the Broker Finder
        </Link>
      </PageHero>

      <section aria-label="Brokers" className="bg-bg py-14 md:py-20">
        <div className="container-x">
          <Reveal className="grid gap-5 md:grid-cols-2">
            {brokers.map((b) => (
              <article key={b.slug} className="panel flex flex-col p-6 md:p-8">
                <h2 className="flex items-center gap-3.5 text-[26px] leading-tight tracking-[-0.02em] text-fg">
                  <BrokerLogo broker={b} />
                  {b.name}
                </h2>
                {b.tagline && <p className="mt-2 text-[14.5px] text-muted">{b.tagline}</p>}
                <dl className="mt-6 grid gap-3 border-t border-line pt-5 text-[14px]">
                  {HIGHLIGHTS.map((key) => {
                    const fact = b.facts.find((f) => f.key === key) ?? null;
                    if (!fact) return null;
                    return (
                      <div key={key} className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-6">
                        <dt className="shrink-0 text-muted">{fact.label}</dt>
                        <dd className="text-fg sm:text-right">
                          <FactValue fact={fact} />
                        </dd>
                      </div>
                    );
                  })}
                </dl>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <OpenDematButton slug={b.slug} name={b.name} />
                  <Link
                    href={`/brokers/compare?b=${b.slug}`}
                    className="inline-flex h-12 items-center rounded-[14px] border border-line-strong bg-card px-5 text-[15px] text-fg transition-colors hover:border-accent/60"
                  >
                    Compare facilities
                  </Link>
                  <Link href={`/brokers/${b.slug}`} className="text-[14px] text-muted underline-offset-4 hover:text-brand hover:underline">
                    Full details
                  </Link>
                </div>
              </article>
            ))}
          </Reveal>
          <LoginNote className="mt-6" />
          <BrokerDisclosure className="mt-6" />
        </div>
      </section>
    </>
  );
}
