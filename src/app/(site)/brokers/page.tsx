import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Scale } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { ComparePicker } from "@/components/public/brokers/CompareTool";
import { FaqList, faqJsonLd, FeaturedBrokersTable, FinderBanner, ToolsGrid, WhatYouCanCompare } from "@/components/public/brokers/broker-sections";
import { BrokerDisclosure, LoginNote } from "@/components/public/brokers/broker-ui";
import { BROKER_FAQS } from "@/content/broker-faqs";
import { listBrokers } from "@/lib/data/brokers";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Compare Stock Brokers",
  description:
    "Compare the charges and facilities of the stock brokers MES Institute works with, find the one that fits you, and open a demat account on the broker's own site.",
};

export default async function BrokersPage() {
  const brokers = await listBrokers();
  const options = brokers.map((b) => ({ slug: b.slug, name: b.name }));
  return (
    <>
      <PageHero
        eyebrow="Broker Comparison"
        title={
          <>
            A simple way to compare stock brokers. <span className="text-muted">Choose the one that matches your requirements.</span>
          </>
        }
        lede="Compare charges, account costs, platforms and services side by side, then open your demat account on the broker's own site or app."
      >
        <div className="flex flex-wrap gap-3">
          <a
            href="#compare"
            className="group inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]"
          >
            <Scale className="size-4" aria-hidden />
            Start Comparing
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </a>
          <a href="#brokers" className="inline-flex h-12 items-center rounded-full border border-line-strong bg-card px-6 text-[15px] text-fg transition-colors hover:border-accent/60">
            Explore Brokers
          </a>
        </div>
      </PageHero>

      <section id="compare" aria-labelledby="compare-heading" className="scroll-mt-24 bg-bg py-14 md:py-20">
        <div className="container-x">
          <SectionHeading eyebrow="Compare" title={<span id="compare-heading">Compare stock brokers side by side</span>} lede="Pick two or three brokers and see their charges and features next to each other." />
          <ComparePicker options={options} className="mt-8" />
        </div>
      </section>

      <section id="brokers" aria-labelledby="brokers-heading" className="scroll-mt-24 border-t border-line bg-bg-deep py-14 md:py-20">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading eyebrow="Our brokers" title={<span id="brokers-heading">Compare featured stock brokers</span>} />
            <Link href="/brokers/compare" className="inline-flex shrink-0 items-center gap-2 text-[14.5px] text-brand underline-offset-4 hover:underline">
              Full comparison <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="mt-8">
            <FeaturedBrokersTable brokers={brokers} />
          </div>
          <LoginNote className="mt-4" />
        </div>
      </section>

      <section aria-labelledby="what-heading" className="border-t border-line bg-bg py-14 md:py-20">
        <div className="container-x">
          <SectionHeading eyebrow="What you can compare" title={<span id="what-heading">Compare the details that matter most</span>} />
          <Reveal className="mt-8">
            <WhatYouCanCompare />
          </Reveal>
          <div className="mt-12">
            <FinderBanner />
          </div>
        </div>
      </section>

      <section aria-labelledby="tools-heading" className="border-t border-line bg-bg-deep py-14 md:py-20">
        <div className="container-x">
          <SectionHeading eyebrow="Tools" title={<span id="tools-heading">Calculators and the IPO Dashboard</span>} lede="Work out the real cost of a trade, plan an investment, or check the IPO calendar." />
          <div className="mt-8">
            <ToolsGrid />
          </div>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="border-t border-line bg-bg py-14 md:py-20">
        <div className="container-x">
          <SectionHeading eyebrow="FAQs" title={<span id="faq-heading">Questions about brokers and demat accounts</span>} />
          <div className="mt-8 max-w-4xl">
            <FaqList faqs={BROKER_FAQS} />
          </div>
          <BrokerDisclosure className="mt-10" />
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLd(BROKER_FAQS) }} />
    </>
  );
}
