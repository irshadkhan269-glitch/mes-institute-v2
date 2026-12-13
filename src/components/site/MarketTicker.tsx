"use client";

import { useEffect, useState } from "react";
import type { TickerItem } from "@/lib/integrations/market-ticker";
import { cn } from "@/lib/utils";

const REFRESH_MS = 60_000;
const price = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: n < 1000 ? 2 : 0, maximumFractionDigits: 2 });

function Item({ item }: { item: TickerItem }) {
  const up = item.changePct >= 0;
  return (
    <span className="inline-flex shrink-0 items-baseline gap-2 px-6">
      <span className="font-semibold tracking-[0.01em] text-white">{item.symbol}</span>
      <span className="text-white/85">₹{price(item.price)}</span>
      <span className={cn("inline-flex items-baseline gap-1 font-medium", up ? "text-[#39e27a]" : "text-[#ff5a66]")}>
        <span aria-hidden className="text-[10px]">
          {up ? "▲" : "▼"}
        </span>
        <span className="sr-only">{up ? "up" : "down"}</span>
        {Math.abs(item.changePct).toFixed(2)}%
      </span>
    </span>
  );
}

/**
 * Scrolling price strip fixed to the very top of the site: index and stock prices with the day's change.
 * Starts with the prices the page was built with, then refreshes every minute. Always dark, whatever the theme.
 * The row moves on its own, pauses when the pointer is over it, and can be swiped when motion is reduced.
 */
export function MarketTicker({ initial }: { initial: TickerItem[] }) {
  const [items, setItems] = useState(initial);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/market-ticker", { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json()) as { items?: TickerItem[] };
        if (alive && Array.isArray(body.items) && body.items.length > 0) setItems(body.items);
      } catch {
        // Keep showing the last prices.
      }
    };
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  if (items.length === 0) return null;
  return (
    <div
      role="region"
      aria-label="Market prices"
      className="market-ticker fixed inset-x-0 top-0 z-[60] h-[var(--ticker-h)] overflow-hidden border-b border-white/10 bg-[#0e1014] text-[13px] leading-[var(--ticker-h)]"
    >
      <div className="market-ticker-track flex w-max">
        <div className="flex shrink-0">
          {items.map((i) => (
            <Item key={i.symbol} item={i} />
          ))}
        </div>
        {/* Second copy so the loop has no gap; hidden from screen readers. */}
        <div className="flex shrink-0" aria-hidden>
          {items.map((i) => (
            <Item key={i.symbol} item={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
