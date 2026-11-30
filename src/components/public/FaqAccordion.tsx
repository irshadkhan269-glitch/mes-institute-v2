"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { FaqGroup } from "@/content/faqs";
import { cn } from "@/lib/utils";

export function FaqAccordion({ groups }: { groups: FaqGroup[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const baseId = useId();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({ ...g, items: g.items.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length > 0);
  }, [groups, query]);
  const count = filtered.reduce((n, g) => n + g.items.length, 0);

  return (
    <div>
      <div className="relative max-w-xl">
        <label htmlFor={`${baseId}-search`} className="sr-only">
          Search help articles
        </label>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <Input
          id={`${baseId}-search`}
          type="search"
          placeholder="Search questions — e.g. certificate, refund, OTP"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-11"
        />
      </div>
      <p className="mt-3 text-[13px] text-muted" role="status" aria-live="polite">
        {query ? `${count} result${count === 1 ? "" : "s"}` : `${count} answers in ${groups.length} topics`}
      </p>

      <div className="mt-10 grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Help topics" className="hidden lg:block">
          <ul className="sticky top-28 space-y-1">
            {filtered.map((g) => (
              <li key={g.id}>
                <a href={`#${g.id}`} className="block rounded-lg px-3 py-2 text-[14px] text-muted transition-colors hover:bg-ink/[0.04] hover:text-fg">
                  {g.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-12">
          {filtered.length === 0 && (
            <div className="panel p-8 text-muted">
              No answers match “{query}”.{" "}
              <Link href="/contact" className="text-brand underline underline-offset-2">
                Ask our team
              </Link>{" "}
              instead.
            </div>
          )}
          {filtered.map((g) => (
            <section key={g.id} id={g.id} aria-labelledby={`${baseId}-${g.id}`} className="scroll-mt-28">
              <h2 id={`${baseId}-${g.id}`} className="text-[24px] tracking-[-0.03em]">
                {g.title}
              </h2>
              <ul className="mt-5 divide-y divide-line overflow-hidden rounded-3xl border border-line">
                {g.items.map((f, i) => {
                  const key = `${g.id}-${i}`;
                  const isOpen = open === key || (query.trim() !== "" && count <= 3);
                  const panelId = `${baseId}-panel-${key}`;
                  const btnId = `${baseId}-btn-${key}`;
                  return (
                    <li key={key} className={cn("bg-card/50 transition-colors", isOpen && "bg-card")}>
                      <h3 className="m-0 text-[16px] font-normal tracking-normal">
                        <button
                          id={btnId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => setOpen(isOpen ? null : key)}
                          className="flex w-full items-center justify-between gap-6 px-5 py-4.5 text-left font-sans text-[15.5px] text-fg md:px-6 md:py-5"
                        >
                          {f.q}
                          <ChevronDown className={cn("size-4 shrink-0 text-muted transition-transform duration-300", isOpen && "rotate-180")} aria-hidden />
                        </button>
                      </h3>
                      <div id={panelId} role="region" aria-labelledby={btnId} hidden={!isOpen} className="px-5 pb-5 md:px-6">
                        <p className="max-w-2xl text-[14.5px] leading-relaxed text-muted">{f.a}</p>
                        {f.links && (
                          <p className="mt-3 flex flex-wrap gap-4">
                            {f.links.map((l) => (
                              <Link key={l.href} href={l.href} className="text-[13.5px] text-brand underline-offset-4 hover:underline">
                                {l.label} →
                              </Link>
                            ))}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
