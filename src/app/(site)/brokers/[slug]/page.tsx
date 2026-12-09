import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Minus, Star } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { FaqList, faqJsonLd } from "@/components/public/brokers/broker-sections";
import { BrokerDisclosure, BrokerLogo, FactValue, LoginNote, OpenDematButton } from "@/components/public/brokers/broker-ui";
import { ReviewForm } from "@/components/public/brokers/ReviewForm";
import { brokerPageFaqs } from "@/content/broker-faqs";
import { brokerProsCons, getBroker, listBrokerReviews, listBrokers, type Broker, type BrokerFact } from "@/lib/data/brokers";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/brokers/[slug]">): Promise<Metadata> {
  const broker = await getBroker((await params).slug);
  if (!broker) return { title: "Broker not found" };
  return {
    title: `${broker.name} Review: charges, features and account opening`,
    description: `${broker.name} brokerage and account charges, features, MTF, how to open a demat account, and reviews from MES learners.`,
  };
}

const MTF_KEYS = ["mtf"];
const PLATFORM_KEYS = ["tradingview_charts", "api_access", "research_advisory"];
const STEPS = [
  ["Log in to MES Institute", "Log in or create a free MES account so we can keep track of your request and help you."],
  ["Tap Open Demat", "You are taken to the broker's own site or app. Your application is made directly with the broker."],
  ["Complete the application and KYC", "Keep your PAN, Aadhaar-linked mobile number and bank details ready. The broker shows the exact documents it needs."],
  ["Get help from the MES team", "An MES team member may call you to confirm your details and help you finish opening the account."],
] as const;

function FactTable({ facts }: { facts: BrokerFact[] }) {
  return (
    <dl className="divide-y divide-line rounded-[20px] border border-line bg-card">
      {facts.map((f) => (
        <div key={`${f.category}:${f.key}`} className="flex flex-col gap-1.5 p-5 md:flex-row md:items-start md:justify-between md:gap-10">
          <dt className="shrink-0 text-[14.5px] text-muted md:w-[240px]">{f.label}</dt>
          <dd className="text-[15px] text-fg md:flex-1">
            <FactValue fact={f} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28">
      <h2 id={`${id}-h`} className="text-[26px] leading-tight tracking-[-0.02em] text-fg md:text-[30px]">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function pick(broker: Broker, category: BrokerFact["category"], keys?: string[]) {
  return broker.facts.filter((f) => f.category === category && (!keys || keys.includes(f.key)));
}

export default async function BrokerPage({ params }: PageProps<"/brokers/[slug]">) {
  const broker = await getBroker((await params).slug);
  if (!broker) notFound();

  const [reviews, all] = await Promise.all([listBrokerReviews(broker.id), listBrokers()]);
  const others = all.filter((b) => b.slug !== broker.slug);
  const charges = pick(broker, "charges");
  const facilities = [...pick(broker, "facilities"), ...pick(broker, "traits").filter((f) => !MTF_KEYS.includes(f.key) && !PLATFORM_KEYS.includes(f.key))];
  const mtf = pick(broker, "traits", MTF_KEYS);
  const platforms = pick(broker, "traits", PLATFORM_KEYS);
  const { offers, lacks } = brokerProsCons(broker);
  const faqs = brokerPageFaqs(broker.name);
  const average = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : null;
  const verifiedOn = broker.verified_at
    ? new Date(broker.verified_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })
    : null;

  const toc = [
    ["overview", "Overview"],
    ...(charges.length ? [["charges", "Brokerage and charges"]] : []),
    ...(facilities.length ? [["features", "Features and facilities"]] : []),
    ...(mtf.length ? [["mtf", "Margin Trading Facility"]] : []),
    ...(platforms.length ? [["platforms", "Platforms and tools"]] : []),
    ["open-account", "How to open an account"],
    ...(offers.length || lacks.length ? [["pros-cons", "What it offers"]] : []),
    ["faqs", "FAQs"],
    ["reviews", "Reviews"],
  ] as [string, string][];

  return (
    <>
      <PageHero
        keepTitle
        eyebrow="Broker Review"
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
            href={`/brokers/compare?b=${broker.slug}${others[0] ? `&b=${others[0].slug}` : ""}`}
            className="inline-flex h-12 items-center rounded-[14px] border border-line-strong bg-card px-5 text-[15px] text-fg transition-colors hover:border-accent/60"
          >
            Compare with other brokers
          </Link>
          <Link href="/brokers" className="inline-flex items-center gap-2 text-[14px] text-muted hover:text-brand">
            <ArrowLeft className="size-4" aria-hidden /> All brokers
          </Link>
        </div>
        <p className="mt-4 text-[13px] text-muted">
          {verifiedOn ? `Last verified by MES Institute on ${verifiedOn}.` : "These details are being verified by MES Institute against the broker's published pricing."}
        </p>
      </PageHero>

      <div className="bg-bg py-12 md:py-16">
        <div className="container-x grid gap-10 lg:grid-cols-[230px_1fr] lg:gap-14">
          <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:h-fit">
            <p className="mono text-[11px] uppercase tracking-[0.16em] text-muted">On this page</p>
            <ol className="mt-3 flex gap-2 overflow-x-auto pb-2 lg:block lg:space-y-1 lg:overflow-visible lg:border-l lg:border-line lg:pb-0">
              {toc.map(([id, label]) => (
                <li key={id} className="shrink-0">
                  <a
                    href={`#${id}`}
                    className="block whitespace-nowrap rounded-full border border-line px-3.5 py-2 text-[13.5px] text-fg/80 hover:text-brand lg:-ml-px lg:whitespace-normal lg:rounded-none lg:border-0 lg:border-l lg:border-transparent lg:py-1.5 lg:pl-4 lg:hover:border-accent"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="grid min-w-0 gap-14">
            <Block id="overview" title={`${broker.name} at a glance`}>
              <div className="grid gap-4 sm:grid-cols-3">
                {["account_opening", "equity_delivery", "fno"].map((key) => {
                  const fact = charges.find((f) => f.key === key);
                  if (!fact) return null;
                  return (
                    <div key={key} className="panel p-5">
                      <p className="text-[13px] text-muted">{fact.label}</p>
                      <p className="mt-2 text-[15.5px] leading-snug text-fg">
                        <FactValue fact={fact} />
                      </p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
                {broker.pricing_url && (
                  <a href={broker.pricing_url} target="_blank" rel="noopener nofollow" className="inline-flex items-center gap-1.5 text-brand underline-offset-4 hover:underline">
                    {broker.name} official pricing <ArrowUpRight className="size-3.5" aria-hidden />
                  </a>
                )}
                <a href={broker.official_url} target="_blank" rel="noopener nofollow" className="inline-flex items-center gap-1.5 text-brand underline-offset-4 hover:underline">
                  {broker.name} official site <ArrowUpRight className="size-3.5" aria-hidden />
                </a>
              </p>
              {broker.legal_name && <p className="mt-3 text-[13.5px] text-muted">Broker: {broker.legal_name}.</p>}
            </Block>

            {charges.length > 0 && (
              <Block id="charges" title="Brokerage and charges">
                <FactTable facts={charges} />
                <p className="mt-4 text-[14px] text-muted">
                  Taxes and exchange charges are added on every trade.{" "}
                  <Link href="/brokers/calculators/brokerage" className="inline-flex items-center gap-1 text-brand underline-offset-4 hover:underline">
                    Work out the full cost in the Brokerage Calculator <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </p>
              </Block>
            )}

            {facilities.length > 0 && (
              <Block id="features" title="Features and facilities">
                <FactTable facts={facilities} />
              </Block>
            )}

            {mtf.length > 0 && (
              <Block id="mtf" title="Margin Trading Facility (MTF)">
                <FactTable facts={mtf} />
                <p className="mt-4 text-[14px] leading-relaxed text-muted">
                  With MTF you pay part of the value of the shares and the broker funds the rest, charging interest for every day you hold them. Interest rates and
                  eligible stocks are set by the broker and change, so check {broker.name}&apos;s site for the current rate.{" "}
                  <Link href="/brokers/calculators/mtf-interest" className="inline-flex items-center gap-1 text-brand underline-offset-4 hover:underline">
                    Estimate the interest in the MTF Calculator <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </p>
              </Block>
            )}

            {platforms.length > 0 && (
              <Block id="platforms" title="Platforms and tools">
                <FactTable facts={platforms} />
              </Block>
            )}

            <Block id="open-account" title={`How to open a ${broker.name} demat account`}>
              <ol className="grid gap-4 sm:grid-cols-2">
                {STEPS.map(([title, body], i) => (
                  <li key={title} className="panel p-5">
                    <span className="mono grid size-8 place-items-center rounded-full bg-accent text-[13px] text-accent-ink">{i + 1}</span>
                    <h3 className="mt-4 text-[17px] text-fg">{title}</h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{body}</p>
                  </li>
                ))}
              </ol>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <OpenDematButton slug={broker.slug} name={broker.name} />
                <LoginNote />
              </div>
            </Block>

            {(offers.length > 0 || lacks.length > 0) && (
              <Block id="pros-cons" title={`What ${broker.name} offers`}>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="panel p-6">
                    <h3 className="text-[16px] text-fg">Offers</h3>
                    {offers.length ? (
                      <ul className="mt-4 grid gap-2.5 text-[14.5px] text-fg">
                        {offers.map((o) => (
                          <li key={o} className="flex items-start gap-2.5">
                            <Check className="mt-0.5 size-4 shrink-0 text-profit" aria-hidden /> {o}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-3 text-[14px] text-muted">Nothing confirmed yet.</p>
                    )}
                  </div>
                  <div className="panel p-6">
                    <h3 className="text-[16px] text-fg">Does not offer</h3>
                    {lacks.length ? (
                      <ul className="mt-4 grid gap-2.5 text-[14.5px] text-fg">
                        {lacks.map((o) => (
                          <li key={o} className="flex items-start gap-2.5">
                            <Minus className="mt-0.5 size-4 shrink-0 text-loss" aria-hidden /> {o}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-3 text-[14px] text-muted">Nothing on our list.</p>
                    )}
                  </div>
                </div>
              </Block>
            )}

            <Block id="faqs" title={`${broker.name} FAQs`}>
              <FaqList faqs={faqs} />
            </Block>

            <Block id="reviews" title={`${broker.name} reviews`}>
              {average !== null && (
                <p className="mb-5 flex items-center gap-2 text-[15px] text-fg">
                  <Star className="size-5 fill-accent text-accent" aria-hidden />
                  <span className="text-[20px]">{average.toFixed(1)}</span>
                  <span className="text-muted">
                    out of 5 · {reviews.length} review{reviews.length > 1 ? "s" : ""}
                  </span>
                </p>
              )}
              {reviews.length === 0 ? (
                <p className="mb-6 text-[14.5px] text-muted">No reviews yet. Be the first to share your experience.</p>
              ) : (
                <ul className="mb-8 grid gap-4">
                  {reviews.map((r) => (
                    <li key={r.id} className="panel p-5 md:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-[15.5px] text-fg">{r.display_name}</p>
                        <p className="flex items-center gap-0.5" aria-label={`${r.rating} out of 5`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star key={n} className={n <= r.rating ? "size-4 fill-accent text-accent" : "size-4 text-line-strong"} aria-hidden />
                          ))}
                        </p>
                      </div>
                      <p className="mt-3 whitespace-pre-line text-[14.5px] leading-relaxed text-fg/85">{r.body}</p>
                      <p className="mono mt-3 text-[11.5px] text-muted">
                        {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <ReviewForm slug={broker.slug} brokerName={broker.name} />
            </Block>

            <BrokerDisclosure extra={broker.disclosure} />
          </div>
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLd(faqs) }} />
    </>
  );
}
