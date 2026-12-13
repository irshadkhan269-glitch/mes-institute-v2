import type { CSSProperties } from "react";
import { MarketTicker } from "@/components/site/MarketTicker";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { getTickerItems } from "@/lib/integrations/market-ticker";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const ticker = await getTickerItems();
  // The price strip is fixed to the top; when it is shown, the menu and the page start below it.
  const style = { "--ticker-h": ticker.length > 0 ? "36px" : "0px" } as CSSProperties;
  return (
    <div style={style}>
      <SmoothScroll />
      <MarketTicker initial={ticker} />
      <SiteHeader />
      <main id="main" className="pt-[var(--ticker-h)]">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
