import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { CompareTool } from "@/components/public/brokers/CompareTool";
import { BrokerDisclosure, LoginNote } from "@/components/public/brokers/broker-ui";
import { listBrokers, toCompareData } from "@/lib/data/brokers";

export const metadata: Metadata = {
  title: "Compare Brokers Side by Side",
  description: "Pick two or more stock brokers and compare their charges, facilities and features side by side.",
};

function selectedSlugs(raw: string | string[] | undefined): string[] {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return [...new Set(list.flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean))];
}

export default async function BrokerComparePage({ searchParams }: PageProps<"/brokers/compare">) {
  const all = await listBrokers();
  const wanted = selectedSlugs((await searchParams).b);
  // Opened without a selection: start with every broker (up to four) so the page is useful straight away.
  const initial = wanted.length > 0 ? wanted : all.slice(0, 4).map((b) => b.slug);

  return (
    <>
      <PageHero
        eyebrow="Broker Comparison · Compare"
        title={
          <>
            Compare brokers side by side. <span className="text-muted">Charges, facilities and features.</span>
          </>
        }
        lede="Choose the brokers in the boxes below. Switch on “Show differences only” to hide everything they have in common."
      />
      <section aria-label="Comparison" className="bg-bg py-12 md:py-16">
        <div className="container-x">
          <CompareTool data={toCompareData(all)} initial={initial} />
          <p className="mt-6 text-[14px] text-muted">
            Statutory charges such as STT, GST, stamp duty and exchange charges are the same with every broker.{" "}
            <Link href="/brokers/calculators/brokerage" className="inline-flex items-center gap-1 text-brand underline-offset-4 hover:underline">
              See them in the Brokerage Calculator <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </p>
          <LoginNote className="mt-4" />
          <BrokerDisclosure className="mt-6" />
        </div>
      </section>
    </>
  );
}
