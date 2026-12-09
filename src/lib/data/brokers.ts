import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isPrimarySite } from "@/lib/env";
import { asTraitValue, TRAIT_KEYS, TRAIT_VALUE_LABEL, TRAITS, type FinderBroker, type TraitKey, type TraitValue } from "@/lib/brokers/finder";
import type { CompareData } from "@/lib/brokers/compare";
import { createPublicClient } from "@/lib/supabase/server";

export type BrokerFactCategory = "charges" | "facilities" | "traits";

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
  traits: "Features",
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
  // Feature rows store yes / partial / no / unknown.
  const text = fact.category === "traits" ? TRAIT_VALUE_LABEL[asTraitValue(fact.value)] : fact.value;
  if (fact.verified) return { text, draft: false };
  if (showDraftFigures()) return { text, draft: true };
  return { text: fact.category === "traits" ? TRAIT_VALUE_LABEL.unknown : UNVERIFIED_VALUE, draft: false };
}

/** Broker data for the Broker Finder. A feature the MES team has not confirmed counts as "unknown" on the live site. */
export function toFinderBroker(broker: Broker): FinderBroker {
  const usable = showDraftFigures();
  const traits = Object.fromEntries(
    TRAIT_KEYS.map((key) => {
      const fact = broker.facts.find((f) => f.category === "traits" && f.key === key);
      const value: TraitValue = fact && (fact.verified || usable) ? asTraitValue(fact.value) : "unknown";
      return [key, value];
    }),
  ) as Record<TraitKey, TraitValue>;
  return { slug: broker.slug, name: broker.name, tagline: broker.tagline, logo_url: broker.logo_url, traits };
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

/** Everything the comparison tools need, as plain data for client components. */
export function toCompareData(brokers: Broker[], categories: BrokerFactCategory[] = ["charges", "facilities", "traits"]): CompareData {
  const groups = categories.map((category) => ({ category, rows: comparisonRows(brokers, category) }));
  return {
    columns: groups.flatMap((g) => g.rows.map((row) => ({ id: `${g.category}:${row.key}`, label: row.label, group: FACT_CATEGORY_LABEL[g.category] }))),
    brokers: brokers.map((b, i) => ({
      slug: b.slug,
      name: b.name,
      tagline: b.tagline,
      logo_url: b.logo_url,
      cells: Object.fromEntries(
        groups.flatMap((g) =>
          g.rows.flatMap((row) => {
            const fact = row.cells[i];
            return fact ? [[`${g.category}:${row.key}`, displayValue(fact)] as const] : [];
          }),
        ),
      ),
    })),
  };
}

/** Features the broker offers and does not offer, limited to what may be shown (confirmed, or drafts on previews). */
export function brokerProsCons(broker: Broker): { offers: string[]; lacks: string[] } {
  const usable = showDraftFigures();
  const shown = broker.facts.filter((f) => f.category === "traits" && (f.verified || usable));
  return {
    offers: shown.filter((f) => asTraitValue(f.value) === "yes").map((f) => f.label),
    lacks: shown.filter((f) => asTraitValue(f.value) === "no").map((f) => f.label),
  };
}

export type BrokerReview = { id: string; rating: number; body: string; display_name: string; created_at: string };

/** Reviews the MES team has approved, newest first. Empty until the reviews table exists. */
export async function listBrokerReviews(brokerId: string | null): Promise<BrokerReview[]> {
  if (!brokerId) return [];
  try {
    const { data, error } = await db()
      .from("broker_reviews")
      .select("id, rating, body, display_name, created_at")
      .eq("broker_id", brokerId)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return (data ?? []) as BrokerReview[];
  } catch (e) {
    console.warn("[brokers] reviews not loaded:", e instanceof Error ? e.message : e);
    return [];
  }
}

// ─── Draft list used before the database tables exist (same content as the migration seed) ───

function fact(category: BrokerFactCategory, key: string, label: string, value: string, sort_order: number, source_url: string): BrokerFact {
  return { category, key, label, value, sort_order, source_url, verified: false };
}

function broker(slug: string, name: string, tagline: string, official_url: string, pricing_url: string, sort_order: number, facts: BrokerFact[]): Broker {
  return { id: null, slug, name, legal_name: null, tagline, logo_url: LOGO[slug] ?? null, official_url, demat_url: official_url, pricing_url, disclosure: null, sort_order, verified_at: null, facts };
}

const SEE_PAGE = "See the official pricing page";

/** Draft feature list per broker (yes / partial / no / unknown), each with the page it was read from. */
function traits(values: Partial<Record<TraitKey, [TraitValue, string]>>): BrokerFact[] {
  return TRAIT_KEYS.map((key, i) => {
    const [value, source] = values[key] ?? ["unknown", ""];
    return { category: "traits", key, label: TRAITS[key], value, sort_order: (i + 1) * 10, source_url: source || null, verified: false };
  });
}

/** Each broker's own site icon: a file in /public/brokers where MES has one, otherwise loaded from the broker's site. */
const LOGO: Record<string, string> = {
  "angel-one": "/brokers/angel-one.png",
  upstox: "https://upstox.com/marketing-page-assets/favicon/favicon-196x196.png",
  dhan: "https://dhan.co/favicon.png",
  lemonn: "/brokers/lemonn.png",
};

const FALLBACK_BROKERS: Broker[] = [
  broker("angel-one", "Angel One", "Full-service broker with flat-fee pricing", "https://www.angelone.in/", "https://www.angelone.in/pricing", 10, [
    fact("charges", "account_opening", "Account opening", "₹0", 10, "https://www.angelone.in/pricing"),
    fact("charges", "amc", "Demat AMC", SEE_PAGE, 20, "https://www.angelone.in/pricing"),
    fact("charges", "equity_delivery", "Equity delivery", "Lower of ₹20 or 0.1% per executed order (a minimum applies)", 30, "https://www.angelone.in/angel-one-brokerage-charges"),
    fact("charges", "equity_intraday", "Equity intraday", "Lower of ₹20 or 0.1% per executed order (a minimum applies)", 40, "https://www.angelone.in/angel-one-brokerage-charges"),
    fact("charges", "fno", "Futures and options", "₹20 per executed order", 50, "https://www.angelone.in/pricing"),
    fact("facilities", "segments", "What you can trade", "Stocks, F&O, commodities, currency, mutual funds, IPOs", 10, "https://www.angelone.in/pricing"),
    ...traits({
      delivery_free: ["no", "https://www.angelone.in/angel-one-brokerage-charges"],
      amc_free: ["no", "https://www.angelone.in/pricing"],
      mutual_funds: ["yes", "https://www.angelone.in/"],
      commodities: ["yes", "https://www.angelone.in/pricing"],
      currency: ["yes", "https://www.angelone.in/pricing"],
      mtf: ["yes", "https://www.angelone.in/pricing"],
      tradingview_charts: ["yes", "https://www.angelone.in/tradingview"],
      api_access: ["yes", "https://www.angelone.in/platform-and-tools"],
      research_advisory: ["yes", "https://www.angelone.in/products-and-services"],
    }),
  ]),
  broker("upstox", "Upstox", "Discount broker with a flat fee per order", "https://upstox.com/", "https://upstox.com/brokerage-charges/", 20, [
    fact("charges", "account_opening", "Account opening", "₹0", 10, "https://upstox.com/brokerage-charges/"),
    fact("charges", "amc", "Demat AMC", "₹0 in the first year for new customers; see the official page for later years", 20, "https://upstox.com/brokerage-charges/"),
    fact("charges", "equity_delivery", "Equity delivery", "Up to ₹20 per order", 30, "https://upstox.com/brokerage-charges/"),
    fact("charges", "equity_intraday", "Equity intraday", "Up to ₹20 per order", 40, "https://upstox.com/brokerage-charges/"),
    fact("charges", "fno", "Futures and options", "Up to ₹20 per order", 50, "https://upstox.com/brokerage-charges/"),
    fact("facilities", "segments", "What you can trade", "Stocks, F&O, commodities, currency, mutual funds, IPOs", 10, "https://upstox.com/brokerage-charges/"),
    ...traits({
      delivery_free: ["no", "https://upstox.com/brokerage-charges/"],
      amc_free: ["partial", "https://upstox.com/brokerage-charges/"],
      mutual_funds: ["yes", "https://upstox.com/brokerage-charges/"],
      commodities: ["yes", "https://upstox.com/pricing"],
      currency: ["yes", "https://upstox.com/pricing"],
      mtf: ["yes", "https://upstox.com/plus/"],
      tradingview_charts: ["yes", "https://upstox.com/tradingview-chart/"],
      api_access: ["yes", "https://upstox.com/plus/"],
    }),
  ]),
  broker("dhan", "Dhan", "Online broker built for active traders and long-term investors", "https://dhan.co/", "https://dhan.co/pricing", 30, [
    fact("charges", "account_opening", "Account opening", "₹0", 10, "https://dhan.co/calculators/brokerage-calculator/"),
    fact("charges", "amc", "Demat AMC", "₹0", 20, "https://dhan.co/calculators/brokerage-calculator/"),
    fact("charges", "equity_delivery", "Equity delivery", "₹0 brokerage", 30, "https://dhan.co/pricing"),
    fact("charges", "equity_intraday", "Equity intraday", SEE_PAGE, 40, "https://dhan.co/pricing"),
    fact("charges", "fno", "Futures and options", "Options: flat ₹20 per executed order. Futures: see the official pricing page", 50, "https://dhan.co/pricing"),
    fact("facilities", "segments", "What you can trade", "Stocks, ETFs, F&O, commodities, currency, IPOs", 10, "https://dhan.co/pricing"),
    ...traits({
      delivery_free: ["yes", "https://dhan.co/pricing"],
      amc_free: ["yes", "https://dhan.co/calculators/brokerage-calculator/"],
      mutual_funds: ["yes", "https://dhan.co/trading-app/"],
      commodities: ["yes", "https://dhan.co/tradingview/"],
      mtf: ["yes", "https://dhan.co/ai-info/"],
      tradingview_charts: ["yes", "https://dhan.co/tradingview/"],
      api_access: ["yes", "https://www.chittorgarh.com/broker/dhan/trading_software_review/176/"],
    }),
  ]),
  broker("lemonn", "Lemonn", "Stocks, mutual funds, IPOs and F&O in one app", "https://lemonn.co.in/", "https://lemonn.co.in/calculators/brokerage-calculator", 40, [
    fact("charges", "account_opening", "Account opening", "₹0", 10, "https://lemonn.co.in/"),
    fact("charges", "amc", "Demat AMC", SEE_PAGE, 20, "https://lemonn.co.in/"),
    fact("charges", "equity_delivery", "Equity delivery", "₹20 per executed order", 30, "https://lemonn.co.in/calculators/brokerage-calculator"),
    fact("charges", "equity_intraday", "Equity intraday", "₹20 per executed order", 40, "https://lemonn.co.in/calculators/brokerage-calculator"),
    fact("charges", "fno", "Futures and options", "₹20 per executed order", 50, "https://lemonn.co.in/calculators/brokerage-calculator"),
    fact("facilities", "segments", "What you can trade", "Stocks, F&O, mutual funds, IPOs", 10, "https://lemonn.co.in/"),
    ...traits({
      delivery_free: ["no", "https://lemonn.co.in/calculators/brokerage-calculator"],
      mutual_funds: ["yes", "https://lemonn.co.in/stock-market-app-and-review"],
      mtf: ["yes", "https://apps.apple.com/in/app/lemonn-trade-invest-in-stock/id6474676842"],
      tradingview_charts: ["yes", "https://lemonn.co.in/tradingview"],
      research_advisory: ["yes", "https://lemonn.co.in/trading-app"],
    }),
  ]),
];
