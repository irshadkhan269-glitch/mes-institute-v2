/**
 * Broker Finder: the questions, what each answer looks for, and the scoring.
 * Shared by the server (to prepare broker data) and the browser (to run the quiz).
 *
 * Ranking is by match score only. No broker is pinned or boosted.
 */

export const TRAITS = {
  delivery_free: "Zero brokerage on equity delivery",
  amc_free: "No demat AMC",
  mutual_funds: "Mutual funds",
  commodities: "Commodity trading",
  currency: "Currency trading",
  mtf: "Margin Trading Facility (MTF)",
  tradingview_charts: "TradingView charts",
  api_access: "Trading API for algo and automation",
  research_advisory: "Research and stock recommendations",
} as const;

export type TraitKey = keyof typeof TRAITS;
export type TraitValue = "yes" | "partial" | "no" | "unknown";
export const TRAIT_KEYS = Object.keys(TRAITS) as TraitKey[];

export const TRAIT_VALUE_LABEL: Record<TraitValue, string> = { yes: "Yes", partial: "Partly", no: "No", unknown: "Not confirmed" };

export function asTraitValue(raw: string | null | undefined): TraitValue {
  return raw === "yes" || raw === "partial" || raw === "no" ? raw : "unknown";
}

type Weights = Partial<Record<TraitKey, number>>;

export type FinderOption = { id: string; label: string; hint?: string; wants: Weights };
export type FinderQuestion = { id: string; title: string; help?: string; multi?: boolean; options: FinderOption[] };

export const FINDER_QUESTIONS: FinderQuestion[] = [
  {
    id: "experience",
    title: "How much market experience do you have?",
    options: [
      { id: "new", label: "I am just starting", wants: { research_advisory: 2, mutual_funds: 1 } },
      { id: "some", label: "I have traded or invested for a while", wants: { research_advisory: 1 } },
      { id: "expert", label: "I am experienced", wants: { tradingview_charts: 1, api_access: 1 } },
    ],
  },
  {
    id: "style",
    title: "Which describes you best?",
    options: [
      { id: "investor", label: "Long-term investor", hint: "Buy and hold for months or years", wants: { delivery_free: 3, amc_free: 2, mutual_funds: 1 } },
      { id: "swing", label: "Swing trader", hint: "Hold for days or weeks", wants: { delivery_free: 2, mtf: 2, tradingview_charts: 1 } },
      { id: "intraday", label: "Intraday trader", hint: "Buy and sell the same day", wants: { tradingview_charts: 2 } },
      { id: "fno", label: "Futures and options trader", wants: { tradingview_charts: 2, api_access: 1 } },
    ],
  },
  {
    id: "segments",
    title: "What do you want to trade or invest in?",
    help: "Pick all that apply.",
    multi: true,
    options: [
      { id: "stocks", label: "Stocks", wants: { delivery_free: 1 } },
      { id: "fno", label: "Futures and options", wants: {} },
      { id: "mf", label: "Mutual funds", wants: { mutual_funds: 3 } },
      { id: "commodities", label: "Commodities", wants: { commodities: 3 } },
      { id: "currency", label: "Currency", wants: { currency: 3 } },
    ],
  },
  {
    id: "frequency",
    title: "How often will you place orders?",
    options: [
      { id: "monthly", label: "A few times a month", wants: { amc_free: 2, delivery_free: 1 } },
      { id: "weekly", label: "A few times a week", wants: { delivery_free: 1 } },
      { id: "daily", label: "Every trading day", wants: { tradingview_charts: 1 } },
      { id: "many", label: "Many times a day", wants: { tradingview_charts: 2, api_access: 1 } },
    ],
  },
  {
    id: "priority",
    title: "What matters most to you?",
    options: [
      { id: "cost", label: "Lowest cost", wants: { delivery_free: 2, amc_free: 2 } },
      { id: "guidance", label: "Research and guidance", wants: { research_advisory: 3 } },
      { id: "tools", label: "Charts and trading tools", wants: { tradingview_charts: 2, api_access: 1 } },
      { id: "simple", label: "A simple, easy app", wants: {} },
    ],
  },
  {
    id: "platform",
    title: "Where will you trade most?",
    options: [
      { id: "mobile", label: "Mobile app", wants: {} },
      { id: "web", label: "Laptop or desktop", wants: { tradingview_charts: 1 } },
      { id: "api", label: "My own software or algo", wants: { api_access: 3 } },
    ],
  },
  {
    id: "amc",
    title: "How do you feel about a yearly demat maintenance charge (AMC)?",
    options: [
      { id: "zero", label: "I want zero AMC", wants: { amc_free: 3 } },
      { id: "small", label: "A small AMC is fine", wants: { amc_free: 1 } },
      { id: "any", label: "It does not matter to me", wants: {} },
    ],
  },
  {
    id: "charts",
    title: "What kind of charts do you need?",
    options: [
      { id: "basic", label: "Basic price charts", wants: {} },
      { id: "advanced", label: "Advanced charts with indicators and drawing tools", wants: { tradingview_charts: 3 } },
    ],
  },
  {
    id: "advanced",
    title: "Do you need any of these?",
    help: "Pick all that apply, or none.",
    multi: true,
    options: [
      { id: "mtf", label: "Margin Trading Facility (MTF)", hint: "Buy shares with borrowed funds", wants: { mtf: 3 } },
      { id: "api", label: "Trading API", hint: "For algo trading and automation", wants: { api_access: 3 } },
      { id: "research", label: "Research calls", hint: "Stock recommendations from analysts", wants: { research_advisory: 3 } },
      { id: "none", label: "None of these", wants: {} },
    ],
  },
  {
    id: "tradeoff",
    title: "If you had to choose, which would you pick?",
    options: [
      { id: "cost", label: "The lowest cost", wants: { delivery_free: 2, amc_free: 1 } },
      { id: "balanced", label: "A balance of both", wants: {} },
      { id: "features", label: "The most features", wants: { tradingview_charts: 1, mtf: 1, api_access: 1, research_advisory: 1 } },
    ],
  },
];

export type FinderAnswers = Record<string, string[]>;

export type FinderBroker = {
  slug: string;
  name: string;
  tagline: string | null;
  logo_url: string | null;
  traits: Record<TraitKey, TraitValue>;
};

export type FinderResult = {
  broker: FinderBroker;
  /** 0 to 100, or null when the answers ask for nothing that separates brokers. */
  score: number | null;
  matched: TraitKey[];
  missing: TraitKey[];
  unconfirmed: TraitKey[];
};

const VALUE_SCORE: Record<TraitValue, number> = { yes: 1, partial: 0.5, no: 0, unknown: 0 };

/** Adds up what the chosen answers look for. */
export function wantedWeights(answers: FinderAnswers): Record<TraitKey, number> {
  const total = Object.fromEntries(TRAIT_KEYS.map((k) => [k, 0])) as Record<TraitKey, number>;
  for (const q of FINDER_QUESTIONS) {
    for (const optionId of answers[q.id] ?? []) {
      const option = q.options.find((o) => o.id === optionId);
      if (!option) continue;
      for (const key of TRAIT_KEYS) total[key] += option.wants[key] ?? 0;
    }
  }
  return total;
}

export function rankBrokers(brokers: FinderBroker[], answers: FinderAnswers): FinderResult[] {
  const want = wantedWeights(answers);
  const wantedKeys = TRAIT_KEYS.filter((k) => want[k] > 0).sort((a, b) => want[b] - want[a]);
  const max = wantedKeys.reduce((sum, k) => sum + want[k], 0);

  const results = brokers.map((broker, index) => {
    const got = wantedKeys.reduce((sum, k) => sum + want[k] * VALUE_SCORE[broker.traits[k]], 0);
    return {
      index,
      result: {
        broker,
        score: max > 0 ? Math.round((got / max) * 100) : null,
        matched: wantedKeys.filter((k) => broker.traits[k] === "yes" || broker.traits[k] === "partial"),
        missing: wantedKeys.filter((k) => broker.traits[k] === "no"),
        unconfirmed: wantedKeys.filter((k) => broker.traits[k] === "unknown"),
      } satisfies FinderResult,
    };
  });

  // Highest score first; equal scores keep the order the brokers were given in.
  return results.sort((a, b) => (b.result.score ?? 0) - (a.result.score ?? 0) || a.index - b.index).map((r) => r.result);
}

export function isComplete(answers: FinderAnswers): boolean {
  return FINDER_QUESTIONS.every((q) => (answers[q.id] ?? []).length > 0);
}
