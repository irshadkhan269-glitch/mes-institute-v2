/** Maths behind the calculators. Pure functions, no rounding until display. */

export type TradeSegment = "delivery" | "intraday" | "futures" | "options";

export const SEGMENT_LABEL: Record<TradeSegment, string> = {
  delivery: "Equity delivery",
  intraday: "Equity intraday",
  futures: "Futures",
  options: "Options",
};

/** All values are percentages of the trade value (premium value for options). */
export type LevyRates = { sttBuy: number; sttSell: number; exchange: number; sebi: number; stampBuy: number; gst: number };

/**
 * Starting values: STT as in force from 1 April 2026, NSE transaction charges, SEBI turnover fee,
 * stamp duty on the buy side and GST on brokerage and exchange/SEBI charges. Every value can be edited on the page.
 */
export const DEFAULT_RATES: Record<TradeSegment, LevyRates> = {
  delivery: { sttBuy: 0.1, sttSell: 0.1, exchange: 0.00297, sebi: 0.0001, stampBuy: 0.015, gst: 18 },
  intraday: { sttBuy: 0, sttSell: 0.025, exchange: 0.00297, sebi: 0.0001, stampBuy: 0.003, gst: 18 },
  futures: { sttBuy: 0, sttSell: 0.05, exchange: 0.00173, sebi: 0.0001, stampBuy: 0.002, gst: 18 },
  options: { sttBuy: 0, sttSell: 0.15, exchange: 0.03503, sebi: 0.0001, stampBuy: 0.003, gst: 18 },
};

export type TradeInput = {
  buyPrice: number;
  sellPrice: number;
  quantity: number;
  /** Flat brokerage per executed order, in rupees. */
  brokerageFlat: number;
  /** Optional percentage of trade value. When above zero, each order pays the lower of this and the flat fee. */
  brokeragePct: number;
  /** Depository (DP) charge on a delivery sale, in rupees, GST included. */
  dpCharge: number;
  rates: LevyRates;
};

export type TradeResult = {
  buyValue: number;
  sellValue: number;
  turnover: number;
  brokerage: number;
  stt: number;
  exchange: number;
  sebi: number;
  stamp: number;
  gst: number;
  dp: number;
  totalCharges: number;
  grossPnl: number;
  netPnl: number;
  /** Price movement per unit needed to cover all charges. */
  breakeven: number;
};

const num = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);
const pct = (value: number, rate: number) => (value * num(rate)) / 100;

export function orderBrokerage(value: number, flat: number, percent: number): number {
  if (value <= 0) return 0;
  const f = num(flat);
  const p = pct(value, percent);
  if (num(percent) > 0) return f > 0 ? Math.min(f, p) : p;
  return f;
}

export function tradeCharges(input: TradeInput): TradeResult {
  const qty = num(input.quantity);
  const buyValue = num(input.buyPrice) * qty;
  const sellValue = num(input.sellPrice) * qty;
  const turnover = buyValue + sellValue;
  const r = input.rates;
  const brokerage = orderBrokerage(buyValue, input.brokerageFlat, input.brokeragePct) + orderBrokerage(sellValue, input.brokerageFlat, input.brokeragePct);
  const stt = pct(buyValue, r.sttBuy) + pct(sellValue, r.sttSell);
  const exchange = pct(turnover, r.exchange);
  const sebi = pct(turnover, r.sebi);
  const stamp = pct(buyValue, r.stampBuy);
  const gst = pct(brokerage + exchange + sebi, r.gst);
  const dp = sellValue > 0 ? num(input.dpCharge) : 0;
  const totalCharges = brokerage + stt + exchange + sebi + stamp + gst + dp;
  const grossPnl = sellValue - buyValue;
  return { buyValue, sellValue, turnover, brokerage, stt, exchange, sebi, stamp, gst, dp, totalCharges, grossPnl, netPnl: grossPnl - totalCharges, breakeven: qty > 0 ? totalCharges / qty : 0 };
}

export type MtfResult = { funded: number; ownMargin: number; perDay: number; interest: number };

/** Simple daily interest on the amount the broker funds. */
export function mtfInterest(positionValue: number, ownMarginPct: number, annualRatePct: number, days: number): MtfResult {
  const value = num(positionValue);
  const marginShare = Math.min(100, num(ownMarginPct)) / 100;
  const ownMargin = value * marginShare;
  const funded = value - ownMargin;
  const perDay = (funded * num(annualRatePct)) / 100 / 365;
  return { funded, ownMargin, perDay, interest: perDay * num(days) };
}

export type GrowthResult = { invested: number; value: number; gain: number };

/** Monthly SIP with the instalment paid at the start of each month, compounded monthly. */
export function sipGrowth(monthly: number, annualReturnPct: number, years: number): GrowthResult {
  const months = Math.round(num(years) * 12);
  const p = num(monthly);
  const i = num(annualReturnPct) / 100 / 12;
  const invested = p * months;
  const value = i === 0 ? invested : p * ((Math.pow(1 + i, months) - 1) / i) * (1 + i);
  return { invested, value, gain: value - invested };
}

/** One-time investment compounded yearly. */
export function lumpsumGrowth(amount: number, annualReturnPct: number, years: number): GrowthResult {
  const invested = num(amount);
  const value = invested * Math.pow(1 + num(annualReturnPct) / 100, num(years));
  return { invested, value, gain: value - invested };
}

export function inr(n: number, decimals = 2): string {
  const v = Number.isFinite(n) ? n : 0;
  return `${v < 0 ? "−" : ""}₹${Math.abs(v).toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}
