import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isPrimarySite } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";

export type BrokerFactCategory = "charges" | "facilities";

export type BrokerFact = {
  category: BrokerFactCategory;
  key: string;
  label: string;
  value: string;
  sort_order: number;
  source_url: string | null;
  verified: boolean;
};

export type Broker = {
  id: string | null;
  slug: string;
  name: string;
  legal_name: string | null;
  tagline: string | null;
  /** The broker's own icon: an https URL on the broker's site, or a path under /public. Null shows an initial instead. */
  logo_url: string | null;
  official_url: string;
  demat_url: string;
  pricing_url: string | null;
  disclosure: string | null;
  sort_order: number;
  verified_at: string | null;
  facts: BrokerFact[];
};

export const FACT_CATEGORY_LABEL: Record<BrokerFactCategory, string> = {
  charges: "Charges",
  facilities: "Facilities",
};

/** Shown wherever broker links appear. Wording to be confirmed by MES with each broker before launch. */
export const BROKER_DISCLOSURE =
  "MES Institute is a partner of the brokers listed here and may earn from accounts opened through these links. " +
  "Charges are taken from each broker's own published pricing and can change, so confirm them on the broker's site " +
  "before you open an account. MES Institute does not guarantee any broker's services or performance. " +
  "Investments in the securities market are subject to market risks.";

/** What the public sees for a figure the MES team has not confirmed yet. */
export const UNVERIFIED_VALUE = "See the broker's official pricing page";

/**
 * Draft figures are visible on previews (tagged "Draft") so the team can review them.
 * On mesinstitute.com an unconfirmed figure is replaced by a pointer to the broker's own page.
 */
export function showDraftFigures(): boolean {
  return !isPrimarySite();
}

export function displayValue(fact: BrokerFact): { text: string; draft: boolean } {
  if (fact.verified) return { text: fact.value, draft: false };
  return showDraftFigures() ? { text: fact.value, draft: true } : { text: UNVERIFIED_VALUE, draft: false };
}

// The broker tables are newer than the generated database types, so they are read through an untyped client.
function db(): SupabaseClient {
  return createPublicClient() as unknown as SupabaseClient;
}

type BrokerRow = Omit<Broker, "facts"> & { broker_facts: BrokerFact[] | null };

const SELECT =
  "id, slug, name, legal_name, tagline, logo_url, official_url, demat_url, pricing_url, disclosure, sort_order, verified_at, " +
  "broker_facts(category, key, label, value, sort_order, source_url, verified)";

function shape(row: BrokerRow): Broker {
  const { broker_facts, ...rest } = row;
  return { ...rest, facts: [...(broker_facts ?? [])].sort((a, b) => a.sort_order - b.sort_order) };
}

/** Published brokers in display order. Falls back to the built-in draft list until the tables exist. */
export async function listBrokers(): Promise<Broker[]> {
  try {
    const { data, error } = await db().from("brokers").select(SELECT).eq("status", "published").order("sort_order");
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as unknown as BrokerRow[];
    if (rows.length > 0) return rows.map(shape);
  } catch (e) {
    console.warn("[brokers] listBrokers fell back to the draft list:", e instanceof Error ? e.message : e);
  }
  return FALLBACK_BROKERS;
}

export async function getBroker(slug: string): Promise<Broker | null> {
  const all = await listBrokers();
  return all.find((b) => b.slug === slug) ?? null;
}

/** Rows for a comparison: every fact key that any of the brokers has, in a stable order. */
export function comparisonRows(brokers: Broker[], category: BrokerFactCategory) {
  const seen = new Map<string, { key: string; label: string; sort_order: number }>();
  for (const b of brokers) {
    for (const f of b.facts) {
      if (f.category === category && !seen.has(f.key)) seen.set(f.key, { key: f.key, label: f.label, sort_order: f.sort_order });
    }
  }
  return [...seen.values()]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((row) => ({ ...row, cells: brokers.map((b) => b.facts.find((f) => f.category === category && f.key === row.key) ?? null) }));
}

// ─── Draft list used before the database tables exist (same content as the migration seed) ───

function fact(category: BrokerFactCategory, key: string, label: string, value: string, sort_order: number, source_url: string): BrokerFact {
  return { category, key, label, value, sort_order, source_url, verified: false };
}

function broker(slug: string, name: string, tagline: string, official_url: string, pricing_url: string, sort_order: number, facts: BrokerFact[]): Broker {
  return { id: null, slug, name, legal_name: null, tagline, logo_url: LOGO[slug] ?? null, official_url, demat_url: official_url, pricing_url, disclosure: null, sort_order, verified_at: null, facts };
}

const SEE_PAGE = "See the official pricing page";

/** Each broker's own site icon, loaded from the broker's official website (hosts are allowed in next.config.ts). */
const LOGO: Record<string, string> = {
  "angel-one": "https://www.angelone.in/favicon.ico",
  upstox: "https://upstox.com/marketing-page-assets/favicon/favicon-196x196.png",
  dhan: "https://dhan.co/favicon.png",
  lemonn: "https://lemonn.co.in/favicon.ico",
};

const FALLBACK_BROKERS: Broker[] = [
  broker("angel-one", "Angel One", "Full-service broker with flat-fee pricing", "https://www.angelone.in/", "https://www.angelone.in/pricing", 10, [
    fact("charges", "account_opening", "Account opening", "₹0", 10, "https://www.angelone.in/pricing"),
    fact("charges", "amc", "Demat AMC", SEE_PAGE, 20, "https://www.angelone.in/pricing"),
    fact("charges", "equity_delivery", "Equity delivery", "Lower of ₹20 or 0.1% per executed order (a minimum applies)", 30, "https://www.angelone.in/angel-one-brokerage-charges"),
    fact("charges", "equity_intraday", "Equity intraday", "Lower of ₹20 or 0.1% per executed order (a minimum applies)", 40, "https://www.angelone.in/angel-one-brokerage-charges"),
    fact("charges", "fno", "Futures and options", "₹20 per executed order", 50, "https://www.angelone.in/pricing"),
    fact("facilities", "segments", "What you can trade", "Stocks, F&O, commodities, currency, mutual funds, IPOs", 10, "https://www.angelone.in/pricing"),
  ]),
  broker("upstox", "Upstox", "Discount broker with a flat fee per order", "https://upstox.com/", "https://upstox.com/brokerage-charges/", 20, [
    fact("charges", "account_opening", "Account opening", "₹0", 10, "https://upstox.com/brokerage-charges/"),
    fact("charges", "amc", "Demat AMC", "₹0 in the first year for new customers; see the official page for later years", 20, "https://upstox.com/brokerage-charges/"),
    fact("charges", "equity_delivery", "Equity delivery", "Up to ₹20 per order", 30, "https://upstox.com/brokerage-charges/"),
    fact("charges", "equity_intraday", "Equity intraday", "Up to ₹20 per order", 40, "https://upstox.com/brokerage-charges/"),
    fact("charges", "fno", "Futures and options", "Up to ₹20 per order", 50, "https://upstox.com/brokerage-charges/"),
    fact("facilities", "segments", "What you can trade", "Stocks, F&O, commodities, currency, mutual funds, IPOs", 10, "https://upstox.com/brokerage-charges/"),
  ]),
  broker("dhan", "Dhan", "Online broker built for active traders and long-term investors", "https://dhan.co/", "https://dhan.co/pricing", 30, [
    fact("charges", "account_opening", "Account opening", "₹0", 10, "https://dhan.co/calculators/brokerage-calculator/"),
    fact("charges", "amc", "Demat AMC", "₹0", 20, "https://dhan.co/calculators/brokerage-calculator/"),
    fact("charges", "equity_delivery", "Equity delivery", "₹0 brokerage", 30, "https://dhan.co/pricing"),
    fact("charges", "equity_intraday", "Equity intraday", SEE_PAGE, 40, "https://dhan.co/pricing"),
    fact("charges", "fno", "Futures and options", "Options: flat ₹20 per executed order. Futures: see the official pricing page", 50, "https://dhan.co/pricing"),
    fact("facilities", "segments", "What you can trade", "Stocks, ETFs, F&O, commodities, currency, IPOs", 10, "https://dhan.co/pricing"),
  ]),
  broker("lemonn", "Lemonn", "Stocks, mutual funds, IPOs and F&O in one app", "https://lemonn.co.in/", "https://lemonn.co.in/calculators/brokerage-calculator", 40, [
    fact("charges", "account_opening", "Account opening", "₹0", 10, "https://lemonn.co.in/"),
    fact("charges", "amc", "Demat AMC", SEE_PAGE, 20, "https://lemonn.co.in/"),
    fact("charges", "equity_delivery", "Equity delivery", "₹20 per executed order", 30, "https://lemonn.co.in/calculators/brokerage-calculator"),
    fact("charges", "equity_intraday", "Equity intraday", "₹20 per executed order", 40, "https://lemonn.co.in/calculators/brokerage-calculator"),
    fact("charges", "fno", "Futures and options", "₹20 per executed order", 50, "https://lemonn.co.in/calculators/brokerage-calculator"),
    fact("facilities", "segments", "What you can trade", "Stocks, F&O, mutual funds, IPOs", 10, "https://lemonn.co.in/"),
  ]),
];
