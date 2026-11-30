/**
 * Market data provider interface. EDUCATION ONLY — never used for order execution.
 * Phase 1 ships the 'simulated' provider (deterministic, clearly labelled). A real provider
 * can be added behind the same interface once licensed credentials exist.
 */
import type { AdapterResult } from "./types";

export type Bar = { t: number; o: number; h: number; l: number; c: number; v: number };
export interface MarketDataProvider {
  id: string;
  label: string;
  simulated: boolean;
  isConfigured(): boolean;
  getBars(symbol: string, count: number): Promise<AdapterResult<Bar[]>>;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const simulatedProvider: MarketDataProvider = {
  id: "simulated",
  label: "Simulated (educational)",
  simulated: true,
  isConfigured: () => true,
  async getBars(symbol, count) {
    const seed = [...symbol].reduce((s, ch) => s + ch.charCodeAt(0), 0);
    const rand = mulberry32(seed);
    const bars: Bar[] = [];
    let prev = 100;
    const day = 86_400_000;
    const start = Date.UTC(2025, 0, 1);
    for (let i = 0; i < count; i++) {
      const o = prev;
      const c = Math.max(10, o + (rand() - 0.47) * 3);
      const h = Math.max(o, c) + rand() * 1.5;
      const l = Math.min(o, c) - rand() * 1.5;
      bars.push({ t: start + i * day, o, h, l, c, v: Math.round(1000 + rand() * 9000) });
      prev = c;
    }
    return { ok: true, data: bars };
  },
};

/** Placeholder for a licensed data vendor; returns not_configured until wired up. */
export const externalProvider: MarketDataProvider = {
  id: "external",
  label: "External market data API",
  simulated: false,
  isConfigured: () => Boolean(process.env.MARKET_DATA_PROVIDER && process.env.MARKET_DATA_API_KEY),
  async getBars() {
    return { ok: false, reason: "not_configured", message: "No market data provider is configured" };
  },
};

export function getMarketDataProvider(): MarketDataProvider {
  return externalProvider.isConfigured() ? externalProvider : simulatedProvider;
}
