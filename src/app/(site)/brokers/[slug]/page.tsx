import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/PageHero";
import { BrokerDisclosure, BrokerLogo, FactValue, LoginNote, OpenDematButton } from "@/components/public/brokers/broker-ui";
import { FACT_CATEGORY_LABEL, getBroker, type BrokerFactCategory } from "@/lib/data/brokers";

export const revalidate = 300;

const CATEGORIES: BrokerFactCategory[] = ["charges", "facilities", "traits"];

export async function generateMetadata({ params }: PageProps<"/brokers/[slug]">): Promise<Metadata> {
  const broker = await getBroker((await params).slug);
  if (!broker) return { title: "Broker not found" };
  return {
    title: `${broker.name}: charges and facilities`,
    description: `Charges and facilities for ${broker.name}, with a link to open a demat account on the broker's own site.`,
  };
}

export default async function BrokerPage({ params }: PageProps<"/brokers/[slug]">) {
  const broker = await getBroker((await params).slug);
  if (!broker) notFound();

  const verifiedOn = broker.verified_at
    ? new Date(broker.verified_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })
    : null;

  return (
    <>
      <PageHero
        eyebrow="Broker Comparison"
        title={
          <span className="flex items-center gap-4 md:gap-5">
            <BrokerLogo broker={broker} size="lg" />
            {broker.name}
          </span>
        }
        lede={broker.tagline ?? undefined}
      >
        <div className="flex flex-wrap items-center gap-3">
          <OpenDematButton slug={broker.slug} name={broker.name} />
          <Link
            href={`/brokers/compare?b=${broker.slug}`}
            className="inline-flex h-12 items-center rounded-[14px] border border-line-strong bg-card px-5 text-[15px] text-fg transition-colors hover:border-accent/60"
          >
            Compare facilities
          </Link>
          <Link href="/brokers" className="inline-flex items-center gap-2 text-[14px] text-muted hover:text-brand">
            <ArrowLeft className="size-4" aria-hidden /> All brokers
          </Link>
        </div>
        <LoginNote className="mt-4" />
      </PageHero>

      <section aria-label={`${broker.name} details`} className="bg-bg py-14 md:py-20">
        <div className="container-x grid gap-12">
          {CATEGORIES.map((category) => {
            const facts = broker.facts.filter((f) => f.category === category);
            if (facts.length === 0) return null;
            return (
              <div key={category}>
                <SectionHeading eyebrow={broker.name} title={FACT_CATEGORY_LABEL[category]} />
                <dl className="mt-8 divide-y divide-line rounded-[20px] border border-line bg-card">
                  {facts.map((f) => (
                    <div key={f.key} className="flex flex-col gap-1.5 p-5 md:flex-row md:items-start md:justify-between md:gap-10">
                      <dt className="shrink-0 text-[14.5px] text-muted md:w-[220px]">{f.label}</dt>
                      <dd className="text-[15px] text-fg md:flex-1">
                        <FactValue fact={f} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}

          <div className="flex flex-col gap-3 text-[13.5px] text-muted">
            <p>{verifiedOn ? `Figures last checked by MES Institute on ${verifiedOn}.` : "These figures are being checked by MES Institute against the broker's published pricing."}</p>
            <p className="flex flex-wrap gap-x-6 gap-y-2">
              {broker.pricing_url && (
                <a href={broker.pricing_url} target="_blank" rel="noopener nofollow" className="inline-flex items-center gap-1.5 text-brand underline-offset-4 hover:underline">
                  {broker.name} official pricing <ArrowUpRight className="size-3.5" aria-hidden />
                </a>
              )}
              <a href={broker.official_url} target="_blank" rel="noopener nofollow" className="inline-flex items-center gap-1.5 text-brand underline-offset-4 hover:underline">
                {broker.name} official site <ArrowUpRight className="size-3.5" aria-hidden />
              </a>
            </p>
            {broker.legal_name && <p>Broker: {broker.legal_name}.</p>}
          </div>

          <BrokerDisclosure extra={broker.disclosure} />
        </div>
      </section>
    </>
  );
}
