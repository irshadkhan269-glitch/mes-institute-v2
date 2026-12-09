"use client";

import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, X } from "lucide-react";
import { compareHref, type BrokerOption, type CompareBroker, type CompareData } from "@/lib/brokers/compare";
import { cn } from "@/lib/utils";

const selectClass =
  "h-12 w-full appearance-none rounded-xl border border-line-strong bg-card px-4 pr-10 text-[15px] text-fg outline-none transition-colors focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25";

function fill(slugs: string[], size: number): string[] {
  return Array.from({ length: size }, (_, i) => slugs[i] ?? "");
}

/** Numbered broker dropdowns. A broker picked in one box is left out of the others. */
function BrokerSelects({ options, slots, onChange, required = 2 }: { options: BrokerOption[]; slots: string[]; onChange: (next: string[]) => void; required?: number }) {
  const baseId = useId();
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2", slots.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
      {slots.map((value, i) => (
        <div key={i}>
          <label htmlFor={`${baseId}-${i}`} className="flex items-center gap-2.5 text-[13.5px] text-muted">
            <span className="mono grid size-6 place-items-center rounded-full bg-accent text-[11px] text-accent-ink" aria-hidden>
              {i + 1}
            </span>
            Broker {i + 1}
            {i >= required && <span className="text-faint">(optional)</span>}
          </label>
          <div className="relative mt-2">
            <select id={`${baseId}-${i}`} value={value} onChange={(e) => onChange(slots.map((s, j) => (j === i ? e.target.value : s)))} className={selectClass}>
              <option value="">Select a broker</option>
              {options
                .filter((o) => o.slug === value || !slots.includes(o.slug))
                .map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.name}
                  </option>
                ))}
            </select>
            <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[11px] text-muted">
              ▼
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Compact picker for the home page and the brokers page: choose brokers, then open the comparison. */
export function ComparePicker({ options, className }: { options: BrokerOption[]; className?: string }) {
  const router = useRouter();
  const [slots, setSlots] = useState<string[]>(fill([], Math.min(3, options.length)));
  const picked = slots.filter(Boolean);
  return (
    <div className={cn("panel p-6 md:p-8", className)}>
      <BrokerSelects options={options} slots={slots} onChange={setSlots} />
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          disabled={picked.length < 2}
          onClick={() => router.push(compareHref(picked))}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-[14px] bg-accent px-6 text-[15px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Compare Selected Brokers <ArrowRight className="size-4" aria-hidden />
        </button>
        <Link href="/brokers/finder" className="inline-flex items-center gap-2 text-[14.5px] text-brand underline-offset-4 hover:underline">
          Find a broker for your needs <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      {picked.length < 2 && <p className="mt-3 text-[13px] text-muted">Select at least 2 brokers to compare.</p>}
    </div>
  );
}

function Cell({ broker, columnId }: { broker: CompareBroker; columnId: string }) {
  const cell = broker.cells[columnId];
  if (!cell) return <span className="text-faint">Not listed</span>;
  return (
    <span>
      {cell.text}
      {cell.draft && <span className="mono ml-2 rounded-full border border-line-strong px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-muted">Draft</span>}
    </span>
  );
}

/** The full side-by-side comparison: dropdowns, "Show differences only", "Clear Selection" and the table. */
export function CompareTool({ data, initial }: { data: CompareData; initial: string[] }) {
  const size = Math.min(4, data.brokers.length);
  const [slots, setSlots] = useState<string[]>(fill(initial.filter((s) => data.brokers.some((b) => b.slug === s)), size));
  const [diffOnly, setDiffOnly] = useState(false);

  const selected = useMemo(() => slots.map((s) => data.brokers.find((b) => b.slug === s)).filter((b): b is CompareBroker => Boolean(b)), [slots, data.brokers]);

  // Keep the address in step with the selection so the comparison can be shared or bookmarked.
  useEffect(() => {
    window.history.replaceState(null, "", compareHref(selected.map((b) => b.slug)));
  }, [selected]);

  const columns = useMemo(() => {
    if (!diffOnly || selected.length < 2) return data.columns;
    return data.columns.filter((c) => new Set(selected.map((b) => b.cells[c.id]?.text ?? "")).size > 1);
  }, [data.columns, diffOnly, selected]);

  const groups = useMemo(() => {
    const out: { name: string; count: number }[] = [];
    for (const c of columns) {
      const last = out[out.length - 1];
      if (last && last.name === c.group) last.count += 1;
      else out.push({ name: c.group, count: 1 });
    }
    return out;
  }, [columns]);
  const firstOfGroup = new Set(columns.filter((c, i) => i === 0 || columns[i - 1].group !== c.group).map((c) => c.id));

  return (
    <div>
      <div className="panel p-6 md:p-8">
        <BrokerSelects options={data.brokers} slots={slots} onChange={setSlots} />
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex cursor-pointer items-center gap-3 text-[14.5px] text-fg">
            <input type="checkbox" role="switch" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} className="peer sr-only" />
            <span
              aria-hidden
              className="relative h-6 w-11 rounded-full bg-line-strong transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-card after:transition-transform peer-checked:bg-accent peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40"
            />
            Show differences only
          </label>
          <button
            type="button"
            onClick={() => setSlots(fill([], size))}
            disabled={selected.length === 0}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-card px-5 text-[14px] text-fg transition-colors hover:border-accent/60 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <X className="size-4" aria-hidden /> Clear Selection
          </button>
        </div>
      </div>

      {selected.length < 2 ? (
        <div className="panel mt-6 p-8 text-center md:p-12">
          <p className="text-[18px] text-fg">Select at least 2 brokers to see the comparison.</p>
          <p className="mt-2 text-[14.5px] text-muted">You can compare up to {size} brokers side by side.</p>
        </div>
      ) : columns.length === 0 ? (
        <div className="panel mt-6 p-8 text-center text-[15px] text-muted">These brokers show the same details in every column. Switch off “Show differences only” to see them.</div>
      ) : (
        <>
          <div className="mt-6 overflow-x-auto rounded-[20px] border border-line bg-card">
            <table className="w-full border-collapse text-left text-[14.5px]">
              <thead>
                <tr className="border-b border-line bg-bg-deep">
                  <th scope="col" rowSpan={2} className="sticky left-0 z-10 min-w-[180px] border-r border-line bg-bg-deep p-5 align-bottom text-[12px] font-normal uppercase tracking-[0.14em] text-muted">
                    Broker
                  </th>
                  {groups.map((g) => (
                    <th key={g.name} scope="colgroup" colSpan={g.count} className="mono border-l border-line px-5 py-3 text-[11px] font-normal uppercase tracking-[0.16em] text-brand">
                      {g.name}
                    </th>
                  ))}
                  <th scope="col" rowSpan={2} className="border-l border-line p-5 align-bottom text-[12px] font-normal uppercase tracking-[0.14em] text-muted">
                    Open account
                  </th>
                </tr>
                <tr className="border-b border-line">
                  {columns.map((c) => (
                    <th key={c.id} scope="col" className={cn("min-w-[180px] p-5 align-bottom font-normal text-muted", firstOfGroup.has(c.id) && "border-l border-line")}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selected.map((b) => (
                  <tr key={b.slug} className="border-b border-line last:border-b-0">
                    <th scope="row" className="sticky left-0 z-10 border-r border-line bg-card p-5 align-top font-normal">
                      <Link href={`/brokers/${b.slug}`} className="inline-flex items-center gap-3 text-[17px] font-medium text-fg hover:text-brand">
                        <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-[9px] border border-line bg-white p-1 text-[14px] text-neutral-500">
                          {b.logo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element -- small static logo
                            <img src={b.logo_url} alt="" className="size-full object-contain" loading="lazy" referrerPolicy="no-referrer" />
                          ) : (
                            b.name.charAt(0)
                          )}
                        </span>
                        {b.name}
                      </Link>
                    </th>
                    {columns.map((c) => (
                      <td key={c.id} className={cn("p-5 align-top text-fg", firstOfGroup.has(c.id) && "border-l border-line")}>
                        <Cell broker={b} columnId={c.id} />
                      </td>
                    ))}
                    <td className="border-l border-line p-5 align-top">
                      <a
                        href={`/brokers/go/${b.slug}`}
                        rel="nofollow"
                        className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-[14px] bg-accent px-4 text-[14.5px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]"
                      >
                        Open Demat <ArrowUpRight className="size-4" aria-hidden />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[13px] text-muted">Swipe or scroll sideways to see every column.</p>
        </>
      )}
    </div>
  );
}
