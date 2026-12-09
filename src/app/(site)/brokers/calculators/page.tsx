import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calculator } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { CALCULATORS } from "@/content/calculators";

export const metadata: Metadata = {
  title: "Trading and Investing Calculators",
  description: "Free calculators from MES Institute: brokerage and charges on a trade, MTF interest, and lumpsum or SIP growth.",
};

export default function CalculatorsPage() {
  return (
    <>
      <PageHero eyebrow="Calculators" title={<>Know the cost. <span className="text-muted">Before you place the trade.</span></>} lede="Three simple calculators. Type your own numbers and see the result straight away." />
      <section aria-label="Calculators" className="bg-bg py-12 md:py-16">
        <div className="container-x grid gap-5 md:grid-cols-3">
          {CALCULATORS.map((c) => (
            <Link key={c.slug} href={c.href} className="panel group flex flex-col p-6 transition-colors hover:border-accent/60 md:p-7">
              <Calculator className="size-6 text-brand" aria-hidden />
              <h2 className="mt-5 text-[21px] leading-tight text-fg">{c.title}</h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{c.short}</p>
              <span className="mt-auto inline-flex items-center gap-2 pt-6 text-[14px] text-brand">
                Open calculator <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
