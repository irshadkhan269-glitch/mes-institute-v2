import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionHeading } from "@/components/site/PageHero";
import { ComparePicker } from "@/components/public/brokers/CompareTool";
import type { BrokerOption } from "@/lib/brokers/compare";

/** Homepage block: pick brokers and jump straight to the side-by-side comparison. */
export function BrokerCompareSection({ options }: { options: BrokerOption[] }) {
  if (options.length < 2) return null;
  return (
    <section aria-labelledby="home-compare-heading" className="relative border-t border-line bg-bg py-24 md:py-32">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Broker Comparison"
            title={
              <span id="home-compare-heading">
                Compare stock brokers side by side. <span className="text-muted">Then open your demat account.</span>
              </span>
            }
            lede="Pick the brokers you are considering and see their charges and features next to each other."
          />
          <Link href="/brokers" className="inline-flex shrink-0 items-center gap-2 text-[14.5px] text-brand underline-offset-4 hover:underline">
            See all brokers <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <ComparePicker options={options} className="mt-10" />
      </div>
    </section>
  );
}
