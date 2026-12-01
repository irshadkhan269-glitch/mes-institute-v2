import type { Metadata } from "next";
import { PageHero, SectionHeading } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { IpoAlertPanel, IpoAlertsProvider } from "@/components/public/ipo/IpoAlerts";
import { IpoBoard } from "@/components/public/ipo/IpoBoard";
import { IpoDisclaimer, IpoUnavailable } from "@/components/public/ipo/ipo-ui";
import { getIpoBoard } from "@/lib/ipo/board";
import { istToday } from "@/lib/ipo/format";

// Cached for everyone and rebuilt at most every 10 minutes (the Upstox data cache uses the same window).
export const revalidate = 600;

export const metadata: Metadata = {
  title: "IPO Alerts",
  description: "Open, upcoming and recently listed IPOs on NSE and BSE with price band, lot size and key dates, plus free email alerts when an IPO opens.",
};

const TERMS = [
  { term: "Price band", body: "The lowest and highest price per share you can bid at. Retail applicants can also bid at the cut-off price, the final price set once bidding closes." },
  { term: "Lot size", body: "Bids are made in whole lots. The minimum application is one lot, so lot size × price gives the smallest amount you can apply for." },
  { term: "Subscription", body: "How many times the shares on offer have been bid for. 3.00× means bids for three times the shares available." },
  { term: "Allotment and listing", body: "After bidding closes, shares are allotted (by lottery when oversubscribed), refunds go out, and the shares list a few days later." },
];

export default async function IpoPage() {
  const { ok, board, fetchedAt } = await getIpoBoard();
  const today = istToday();

  return (
    <IpoAlertsProvider>
      <PageHero
        eyebrow="IPO Alerts"
        title={
          <>
            Every IPO date, <span className="text-muted">in one place.</span>
          </>
        }
        lede="Open, upcoming and recently listed IPOs on NSE and BSE: price band, issue size, bidding dates and subscription. Turn on alerts and we'll email you the morning an IPO opens."
      />

      <section className="bg-bg-deep py-14 md:py-20" aria-label="IPO alerts and list">
        <div className="container-x space-y-12">
          <IpoAlertPanel />
          <div>
            <SectionHeading eyebrow="IPO calendar" title="Open, upcoming and recent IPOs" />
            <div className="mt-8">{ok ? <IpoBoard board={board} today={today} /> : <IpoUnavailable />}</div>
          </div>
          <IpoDisclaimer fetchedAt={ok ? fetchedAt : undefined} />
        </div>
      </section>

      <section className="border-t border-line bg-bg py-20 md:py-28" aria-labelledby="ipo-terms">
        <div className="container-x">
          <SectionHeading
            eyebrow="Reading an IPO"
            title={<span id="ipo-terms">Four terms on every IPO page</span>}
            lede="What the numbers above mean. Plain definitions, not a view on any issue."
          />
          <Reveal className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TERMS.map((t, i) => (
              <div key={t.term} className="panel p-6">
                <span className="mono text-[11px] text-muted">0{i + 1}</span>
                <h3 className="mt-4 text-[18px]">{t.term}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{t.body}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>
    </IpoAlertsProvider>
  );
}
