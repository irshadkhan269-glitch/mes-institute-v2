import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/PageHero";
import { BrokerDisclosure, BrokerLogo, FactValue, LoginNote, OpenDematButton } from "@/components/public/brokers/broker-ui";
import { comparisonRows, FACT_CATEGORY_LABEL, listBrokers, type BrokerFactCategory } from "@/lib/data/brokers";

export const metadata: Metadata = {
  title: "Compare Brokers Side by Side",
  description: "Pick two or more stock brokers and compare their charges and facilities side by side.",
};

const CATEGORIES: BrokerFactCategory[] = ["charges", "facilities"];

function selectedSlugs(raw: string | string[] | undefined): string[] {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return list.flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);
}

export default async function BrokerComparePage({ searchParams }: PageProps<"/brokers/compare">) {
  const all = await listBrokers();
  const wanted = selectedSlugs((await searchParams).b);
  const picked = all.filter((b) => wanted.includes(b.slug));
  // Comparing needs at least two: with none or one chosen, show every broker.
  const brokers = picked.length >= 2 ? picked : all;
  const chosen = new Set(brokers.map((b) => b.slug));
  const groups = CATEGORIES.map((category) => ({ category, columns: comparisonRows(brokers, category) })).filter((g) => g.columns.length > 0);

  return (
    <>
      <PageHero
        eyebrow="Broker Comparison · Compare"
        title={
          <>
            Side by side. <span className="text-muted">Charges and facilities.</span>
          </>
        }
        lede="Tick the brokers you want to compare. There is no limit on how many you can pick."
      />

      <section aria-label="Comparison" className="bg-bg py-12 md:py-16">
        <div className="container-x">
          <form method="get" action="/brokers/compare" className="panel flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between md:p-6">
            <fieldset className="flex flex-wrap gap-x-6 gap-y-3">
              <legend className="sr-only">Brokers to compare</legend>
              {all.map((b) => (
                <label key={b.slug} className="flex items-center gap-2.5 text-[15px] text-fg">
                  <input type="checkbox" name="b" value={b.slug} defaultChecked={chosen.has(b.slug)} className="size-4 accent-[var(--accent)]" />
                  <BrokerLogo broker={b} size="sm" />
                  {b.name}
                </label>
              ))}
            </fieldset>
            <button type="submit" className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-fg px-6 text-[14px] font-medium text-bg-deep hover:bg-accent hover:text-accent-ink">
              Compare
            </button>
          </form>
          {picked.length === 1 && <p className="mt-3 text-[13px] text-muted">Pick at least two brokers to narrow the comparison. Showing all for now.</p>}

          {/* Brokers run down the left; charges and facilities run across. */}
          <div className="mt-8 overflow-x-auto rounded-[20px] border border-line bg-card">
            <table className="w-full border-collapse text-left text-[14.5px]">
              <thead>
                <tr className="border-b border-line bg-bg-deep">
                  <th scope="col" rowSpan={2} className="sticky left-0 z-10 min-w-[190px] border-r border-line bg-bg-deep p-5 align-bottom text-[12px] font-normal uppercase tracking-[0.14em] text-muted">
                    Broker
                  </th>
                  {groups.map((g) => (
                    <th key={g.category} scope="colgroup" colSpan={g.columns.length} className="mono border-l border-line px-5 py-3 text-[11px] font-normal uppercase tracking-[0.16em] text-brand first:border-l-0">
                      {FACT_CATEGORY_LABEL[g.category]}
                    </th>
                  ))}
                  <th scope="col" rowSpan={2} className="border-l border-line p-5 align-bottom text-[12px] font-normal uppercase tracking-[0.14em] text-muted">
                    Open account
                  </th>
                </tr>
                <tr className="border-b border-line">
                  {groups.flatMap((g) =>
                    g.columns.map((col, i) => (
                      <th key={`${g.category}:${col.key}`} scope="col" className={`min-w-[190px] p-5 align-bottom font-normal text-muted ${i === 0 ? "border-l border-line" : ""}`}>
                        {col.label}
                      </th>
                    )),
                  )}
                </tr>
              </thead>
              <tbody>
                {brokers.map((b, row) => (
                  <tr key={b.slug} className="border-b border-line last:border-b-0">
                    <th scope="row" className="sticky left-0 z-10 border-r border-line bg-card p-5 align-top font-normal">
                      <Link href={`/brokers/${b.slug}`} className="inline-flex items-center gap-3 text-[18px] font-medium text-fg hover:text-brand">
                        <BrokerLogo broker={b} size="sm" />
                        {b.name}
                      </Link>
                    </th>
                    {groups.flatMap((g) =>
                      g.columns.map((col, i) => (
                        <td key={`${g.category}:${col.key}`} className={`p-5 align-top text-fg ${i === 0 ? "border-l border-line" : ""}`}>
                          <FactValue fact={col.cells[row]} />
                        </td>
                      )),
                    )}
                    <td className="border-l border-line p-5 align-top">
                      <OpenDematButton slug={b.slug} name={b.name} className="whitespace-nowrap" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[13px] text-muted md:hidden">Swipe sideways to see every column.</p>
          <LoginNote className="mt-6" />
          <BrokerDisclosure className="mt-6" />
        </div>
      </section>
    </>
  );
}
