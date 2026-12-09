import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { CALCULATORS, type CalculatorInfo } from "@/content/calculators";
import { cn } from "@/lib/utils";

/** Shared frame for a calculator: hero, tabs to the other calculators, the tool, and the education note. */
export function CalculatorPage({ info, children }: { info: CalculatorInfo; children: React.ReactNode }) {
  return (
    <>
      <PageHero keepTitle eyebrow="Calculators" title={info.title} lede={info.lede} />
      <section aria-label={info.title} className="bg-bg py-10 md:py-14">
        <div className="container-x">
          <nav aria-label="Calculators" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
            {CALCULATORS.map((c) => (
              <Link
                key={c.slug}
                href={c.href}
                aria-current={c.slug === info.slug ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center rounded-full px-4 text-[13.5px] transition-colors",
                  c.slug === info.slug ? "bg-fg text-bg-deep" : "border border-line text-fg/75 hover:border-line-strong hover:text-fg",
                )}
              >
                {c.title}
              </Link>
            ))}
          </nav>
          <div className="mt-6">{children}</div>
          <p className="mt-6 text-[13px] leading-relaxed text-muted">
            For education only. Results are estimates from the numbers you enter and are not investment advice. Check the actual charges on your broker&apos;s
            contract note.
          </p>
          <Link href="/brokers" className="mt-6 inline-flex items-center gap-2 text-[14px] text-muted hover:text-brand">
            <ArrowLeft className="size-4" aria-hidden /> Back to Broker Comparison
          </Link>
        </div>
      </section>
    </>
  );
}
