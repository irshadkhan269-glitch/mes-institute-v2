import Link from "next/link";
import { ArrowRight, BarChart3, Calculator, ChevronDown, Compass, Landmark, LineChart, MessageSquareText, MonitorSmartphone, Wallet } from "lucide-react";
import { BrokerLogo, FactValue, OpenDematButton } from "@/components/public/brokers/broker-ui";
import { CALCULATORS } from "@/content/calculators";
import type { BrokerFaq } from "@/content/broker-faqs";
import type { Broker } from "@/lib/data/brokers";

const TABLE_COLUMNS: { key: string; label: string }[] = [
  { key: "account_opening", label: "Account opening" },
  { key: "amc", label: "AMC" },
  { key: "equity_intraday", label: "Equity intraday" },
  { key: "equity_delivery", label: "Equity delivery" },
  { key: "fno", label: "F&O" },
];

/** Every listed broker with its main charges and the two actions, in one table. */
export function FeaturedBrokersTable({ brokers }: { brokers: Broker[] }) {
  return (
    <>
      <div className="overflow-x-auto rounded-[20px] border border-line bg-card">
        <table className="w-full border-collapse text-left text-[14.5px]">
          <thead>
            <tr className="border-b border-line bg-bg-deep text-[12px] uppercase tracking-[0.14em] text-muted">
              <th scope="col" className="sticky left-0 z-10 min-w-[170px] border-r border-line bg-bg-deep p-5 font-normal">
                Broker
              </th>
              {TABLE_COLUMNS.map((c) => (
                <th key={c.key} scope="col" className="min-w-[170px] p-5 font-normal">
                  {c.label}
                </th>
              ))}
              <th scope="col" className="p-5 font-normal">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {brokers.map((b) => (
              <tr key={b.slug} className="border-b border-line last:border-b-0">
                <th scope="row" className="sticky left-0 z-10 border-r border-line bg-card p-5 align-top font-normal">
                  <Link href={`/brokers/${b.slug}`} className="inline-flex items-center gap-3 text-[17px] font-medium text-fg hover:text-brand">
                    <BrokerLogo broker={b} size="sm" />
                    {b.name}
                  </Link>
                </th>
                {TABLE_COLUMNS.map((c) => (
                  <td key={c.key} className="p-5 align-top text-fg">
                    <FactValue fact={b.facts.find((f) => f.category === "charges" && f.key === c.key) ?? null} />
                  </td>
                ))}
                <td className="p-5 align-top">
                  <div className="flex flex-col gap-2">
                    <OpenDematButton slug={b.slug} name={b.name} className="h-11 whitespace-nowrap px-4 text-[14.5px]" />
                    <Link
                      href={`/brokers/${b.slug}`}
                      className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-[14px] border border-line-strong px-4 text-[14.5px] text-fg transition-colors hover:border-accent/60"
                    >
                      View details
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[13px] text-muted">Charges depend on the plan and conditions. Confirm the latest tariff on the broker&apos;s site before opening an account.</p>
    </>
  );
}

const COMPARE_POINTS = [
  { icon: Wallet, title: "Brokerage & Charges", body: "Delivery, intraday and F&O brokerage for each broker." },
  { icon: Landmark, title: "Account Costs", body: "Account opening fee and yearly maintenance charges." },
  { icon: MonitorSmartphone, title: "Platforms & Trading Tools", body: "TradingView charts, trading APIs and research." },
  { icon: LineChart, title: "Investment Services", body: "Mutual funds, commodities, currency and MTF." },
  { icon: MessageSquareText, title: "Broker Reviews", body: "Details on every broker, with reviews from MES learners." },
] as const;

export function WhatYouCanCompare() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {COMPARE_POINTS.map(({ icon: Icon, title, body }) => (
        <div key={title} className="panel p-5">
          <Icon className="size-5 text-brand" aria-hidden />
          <h3 className="mt-4 text-[16px] leading-snug text-fg">{title}</h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{body}</p>
        </div>
      ))}
    </div>
  );
}

export function FinderBanner() {
  return (
    <div className="flex flex-col items-start justify-between gap-6 rounded-[28px] border border-accent/40 bg-accent/[0.06] p-7 md:flex-row md:items-center md:p-10">
      <div>
        <h2 className="text-[26px] leading-tight tracking-[-0.02em] text-fg md:text-[30px]">Not sure which stock broker to choose?</h2>
        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">Answer ten quick questions and get a shortlist ranked by how well each broker fits the way you trade or invest.</p>
      </div>
      <Link
        href="/brokers/finder"
        className="group inline-flex h-12 shrink-0 items-center gap-2 rounded-[14px] bg-accent px-6 text-[15px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]"
      >
        <Compass className="size-4" aria-hidden /> Find My Broker <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </div>
  );
}

/** Links to the calculators and the IPO Dashboard. */
export function ToolsGrid() {
  const tools = [
    ...CALCULATORS.map((c) => ({ href: c.href, title: c.title, body: c.short, icon: Calculator })),
    { href: "/ipo", title: "IPO Dashboard", body: "Open, upcoming, closed and listed IPOs with price band, dates and issue size.", icon: BarChart3 },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {tools.map(({ href, title, body, icon: Icon }) => (
        <Link key={href} href={href} className="panel group flex flex-col p-6 transition-colors hover:border-accent/60">
          <Icon className="size-5 text-brand" aria-hidden />
          <h3 className="mt-4 text-[17px] leading-snug text-fg">{title}</h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{body}</p>
          <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[13.5px] text-brand">
            Open <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </Link>
      ))}
    </div>
  );
}

export function FaqList({ faqs }: { faqs: BrokerFaq[] }) {
  return (
    <div className="divide-y divide-line rounded-[20px] border border-line bg-card">
      {faqs.map((f) => (
        <details key={f.q} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 p-5 text-[16px] text-fg md:p-6">
            {f.q}
            <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="px-5 pb-5 text-[14.5px] leading-relaxed text-muted md:px-6 md:pb-6">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function faqJsonLd(faqs: BrokerFaq[]): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }).replace(/</g, "\\u003c");
}
