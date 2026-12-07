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

          <div className="mt-8 overflow-x-auto rounded-[20px] border border-line bg-card">
            <table className="w-full min-w-[640px] border-collapse text-left text-[14.5px]">
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="w-[190px] p-5 align-bottom text-[12px] font-normal uppercase tracking-[0.14em] text-muted">
                    Compare
                  </th>
                  {brokers.map((b) => (
                    <th key={b.slug} scope="col" className="min-w-[200px] p-5 align-bottom">
                      <Link href={`/brokers/${b.slug}`} className="inline-flex items-center gap-3 text-[19px] font-medium text-fg hover:text-brand">
                        <BrokerLogo broker={b} size="sm" />
                        {b.name}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              {CATEGORIES.map((category) => {
                const rows = comparisonRows(brokers, category);
                if (rows.length === 0) return null;
                return (
                  <tbody key={category}>
                    <tr className="border-b border-line bg-bg-deep">
                      <th scope="colgroup" colSpan={brokers.length + 1} className="mono px-5 py-3 text-[11px] font-normal uppercase tracking-[0.16em] text-brand">
                        {FACT_CATEGORY_LABEL[category]}
                      </th>
                    </tr>
                    {rows.map((row) => (
                      <tr key={row.key} className="border-b border-line last:border-b-0">
                        <th scope="row" className="p-5 align-top font-normal text-muted">
                          {row.label}
                        </th>
                        {row.cells.map((cell, i) => (
                          <td key={brokers[i].slug} className="p-5 align-top text-fg">
                            <FactValue fact={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                );
              })}
              <tfoot>
                <tr>
                  <td className="p-5" />
                  {brokers.map((b) => (
                    <td key={b.slug} className="p-5">
                      <OpenDematButton slug={b.slug} name={b.name} />
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
          <LoginNote className="mt-6" />
          <BrokerDisclosure className="mt-6" />
        </div>
      </section>
    </>
  );
}
