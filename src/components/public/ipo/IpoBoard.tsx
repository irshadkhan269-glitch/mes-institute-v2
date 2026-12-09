"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { ArrowUpRight, CalendarDays, Factory, IndianRupee, Layers, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ipoDate, issueSizeLabel, issueTypeLabel, priceBandLabel, STATUS_LABEL, subscriptionLabel, timingNote } from "@/lib/ipo/format";
import type { Ipo, IpoBoard as Board, IpoStatus } from "@/lib/ipo/types";
import { cn } from "@/lib/utils";

const TABS: { key: IpoStatus; label: string; empty: string }[] = [
  { key: "open", label: "Open now", empty: "No IPO is open for bidding right now." },
  { key: "upcoming", label: "Upcoming", empty: "No upcoming IPO has been announced yet." },
  { key: "closed", label: "Recently closed", empty: "No recently closed IPOs." },
  { key: "listed", label: "Recently listed", empty: "No recently listed IPOs." },
];
type Segment = "all" | "mainboard" | "sme";
const SEGMENTS: { key: Segment; label: string }[] = [
  { key: "all", label: "All" },
  { key: "mainboard", label: "Mainboard" },
  { key: "sme", label: "SME" },
];

export function IpoBoard({ board, today }: { board: Board; today: string }) {
  const [tab, setTab] = useState<IpoStatus>(board.open.length ? "open" : board.upcoming.length ? "upcoming" : "open");
  const [segment, setSegment] = useState<Segment>("all");
  const baseId = useId();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filter = (list: Ipo[]) =>
    list.filter((i) => (segment === "all" || i.issueType === segment) && (!q || `${i.name} ${i.symbol ?? ""} ${i.industry ?? ""}`.toLowerCase().includes(q)));

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length].key;
    setTab(next);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  };

  const current = TABS.find((t) => t.key === tab)!;
  const all = filter(board[tab]);
  // Upcoming IPOs without dates (often just a filed prospectus) go in a compact list instead of full cards.
  const items = tab === "upcoming" ? all.filter((i) => i.biddingStart) : all;
  const undated = tab === "upcoming" ? all.filter((i) => !i.biddingStart) : [];

  return (
    <div>
      <div className="relative mb-5 max-w-xl">
        <label htmlFor={`${baseId}-search`} className="sr-only">
          Search IPOs
        </label>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          id={`${baseId}-search`}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by company, symbol or industry"
          className="h-12 w-full rounded-xl border border-line-strong bg-card pl-11 pr-4 text-[15px] text-fg outline-none transition-colors placeholder:text-muted/70 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
        />
      </div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="IPO status" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          {TABS.map((t, i) => {
            const count = filter(board[t.key]).length;
            const selected = t.key === tab;
            return (
              <button
                key={t.key}
                id={`${baseId}-tab-${t.key}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTab(t.key)}
                onKeyDown={(e) => onKey(e, i)}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[13.5px] transition-colors",
                  selected ? "bg-fg text-bg-deep" : "border border-line text-fg/75 hover:border-line-strong hover:text-fg",
                )}
              >
                {t.label}
                <span className={cn("mono text-[11px]", selected ? "text-bg-deep/70" : "text-muted")}>{count}</span>
              </button>
            );
          })}
        </div>
        <div role="group" aria-label="Issue type" className="inline-flex w-fit rounded-full border border-line p-1">
          {SEGMENTS.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={segment === s.key}
              onClick={() => setSegment(s.key)}
              className={cn(
                "h-8 rounded-full px-3.5 text-[12.5px] transition-colors",
                segment === s.key ? "bg-accent/15 text-brand" : "text-muted hover:text-fg",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${tab}`} className="mt-6">
        {items.length === 0 ? (
          <div className="panel p-6 text-[14.5px] text-muted md:p-8">
            {undated.length > 0
              ? "No upcoming IPO has announced its bidding dates yet."
              : q
                ? "No IPO in this list matches your search."
                : segment === "all"
                  ? current.empty
                  : `No ${segment === "sme" ? "SME" : "mainboard"} IPOs in this list.`}
          </div>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((ipo) => (
              <IpoCard key={ipo.id} ipo={ipo} today={today} />
            ))}
          </ul>
        )}

        {undated.length > 0 && (
          <div className="mt-10">
            <h3 className="flex items-baseline gap-2 font-display text-[19px] tracking-[-0.02em]">
              Dates not announced yet <span className="mono text-[12px] text-muted">{undated.length}</span>
            </h3>
            <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-muted">
              Upcoming IPOs with no bidding dates or price band yet.
            </p>
            <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
              {undated.map((ipo) => (
                <li key={ipo.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
                  <div className="min-w-0">
                    <Link href={`/ipo/${ipo.id}`} className="text-[14.5px] text-fg hover:text-brand">
                      {ipo.name}
                    </Link>
                    <p className="mono mt-0.5 text-[11.5px] text-muted">{[issueTypeLabel(ipo.issueType), ipo.industry].filter(Boolean).join(" · ")}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function IpoCard({ ipo, today }: { ipo: Ipo; today: string }) {
  const note = timingNote(ipo, today);
  const sub = subscriptionLabel(ipo);
  const type = issueTypeLabel(ipo.issueType);
  const urgent = note === "Closes today" || note === "Opens today";
  return (
    <li className="panel flex flex-col p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-[19px] leading-snug tracking-[-0.02em]">
            <Link href={`/ipo/${ipo.id}`} className="hover:text-brand">
              {ipo.name}
            </Link>
          </h3>
          <p className="mono mt-1 text-[11.5px] text-muted">{[ipo.symbol, type].filter(Boolean).join(" · ")}</p>
        </div>
        <Badge variant={ipo.status === "open" ? "accent" : ipo.status === "upcoming" ? "warn" : "default"}>{STATUS_LABEL[ipo.status]}</Badge>
      </div>

      {note && <p className={cn("mt-4 text-[13px] font-medium", urgent ? "text-brand" : "text-fg/80")}>{note}</p>}

      <dl className="mt-4 grid gap-2.5 text-[14px]">
        <div className="flex items-center gap-2.5 text-fg/85">
          <IndianRupee className="size-4 shrink-0 text-muted" aria-hidden />
          <dt className="sr-only">Price band</dt>
          <dd>
            {ipo.priceMax === null ? (
              <span className="text-muted">Price band not announced</span>
            ) : (
              <>
                {priceBandLabel(ipo)} <span className="text-muted">price band</span>
              </>
            )}
          </dd>
        </div>
        <div className="flex items-center gap-2.5 text-fg/85">
          <CalendarDays className="size-4 shrink-0 text-muted" aria-hidden />
          <dt className="sr-only">Bidding dates</dt>
          <dd>{ipo.biddingStart ? `${ipoDate(ipo.biddingStart, false)} – ${ipoDate(ipo.biddingEnd)}` : "Dates not announced"}</dd>
        </div>
        <div className="flex items-center gap-2.5 text-fg/85">
          <Layers className="size-4 shrink-0 text-muted" aria-hidden />
          <dt className="sr-only">Issue size</dt>
          <dd>
            {ipo.issueSizeCr === null ? <span className="text-muted">Issue size not announced</span> : <>{issueSizeLabel(ipo.issueSizeCr)} <span className="text-muted">issue size</span></>}
            {sub && (
              <>
                {" "}
                · <span className="mono">{sub}</span> <span className="text-muted">subscribed</span>
              </>
            )}
          </dd>
        </div>
        {ipo.industry && (
          <div className="flex items-center gap-2.5 text-fg/85">
            <Factory className="size-4 shrink-0 text-muted" aria-hidden />
            <dt className="sr-only">Industry</dt>
            <dd className="truncate">{ipo.industry}</dd>
          </div>
        )}
      </dl>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
        <Link
          href={`/ipo/${ipo.id}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-3.5 text-[13px] text-fg transition-colors hover:border-accent/60 hover:text-brand"
        >
          Details <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    </li>
  );
}
