"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { DEFAULT_RATES, inr, SEGMENT_LABEL, tradeCharges, type LevyRates, type TradeSegment } from "@/lib/calculators";
import { NumberField, ResultRow, Segmented, toNumber } from "./calc-ui";

const SEGMENTS = (Object.keys(SEGMENT_LABEL) as TradeSegment[]).map((key) => ({ key, label: SEGMENT_LABEL[key] }));
type RateText = Record<keyof LevyRates, string>;
const asText = (r: LevyRates): RateText => ({ sttBuy: String(r.sttBuy), sttSell: String(r.sttSell), exchange: String(r.exchange), sebi: String(r.sebi), stampBuy: String(r.stampBuy), gst: String(r.gst) });

const RATE_FIELDS: { key: keyof LevyRates; label: string }[] = [
  { key: "sttBuy", label: "STT on buy" },
  { key: "sttSell", label: "STT on sell" },
  { key: "exchange", label: "Exchange transaction charge" },
  { key: "sebi", label: "SEBI turnover fee" },
  { key: "stampBuy", label: "Stamp duty on buy" },
  { key: "gst", label: "GST on brokerage and exchange charges" },
];

export function BrokerageCalculator() {
  const [segment, setSegment] = useState<TradeSegment>("delivery");
  const [buy, setBuy] = useState("500");
  const [sell, setSell] = useState("520");
  const [qty, setQty] = useState("100");
  const [flat, setFlat] = useState("20");
  const [percent, setPercent] = useState("");
  const [dp, setDp] = useState("");
  const [rates, setRates] = useState<RateText>(asText(DEFAULT_RATES.delivery));

  function pickSegment(next: TradeSegment) {
    setSegment(next);
    setRates(asText(DEFAULT_RATES[next]));
  }

  const unit = segment === "options" ? "premium" : "price";
  const r = tradeCharges({
    buyPrice: toNumber(buy),
    sellPrice: toNumber(sell),
    quantity: toNumber(qty),
    brokerageFlat: toNumber(flat),
    brokeragePct: toNumber(percent),
    dpCharge: segment === "delivery" ? toNumber(dp) : 0,
    rates: Object.fromEntries(RATE_FIELDS.map((f) => [f.key, toNumber(rates[f.key])])) as LevyRates,
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="panel p-6 md:p-8">
        <Segmented label="Segment" value={segment} options={SEGMENTS} onChange={pickSegment} />
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <NumberField label={`Buy ${unit}`} prefix="₹" value={buy} onChange={setBuy} />
          <NumberField label={`Sell ${unit}`} prefix="₹" value={sell} onChange={setSell} />
          <NumberField label="Quantity" value={qty} onChange={setQty} step="1" hint={segment === "futures" || segment === "options" ? "Lot size × number of lots" : undefined} />
        </div>
        <h3 className="mt-8 text-[16px] text-fg">Your broker&apos;s brokerage</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <NumberField label="Flat fee per order" prefix="₹" value={flat} onChange={setFlat} hint="Use 0 for zero-brokerage plans." />
          <NumberField label="Or percentage of trade value" suffix="%" value={percent} onChange={setPercent} hint="If filled, each order pays whichever is lower." />
          {segment === "delivery" && <NumberField label="DP charge on sale" prefix="₹" value={dp} onChange={setDp} hint="Charged per scrip on the day you sell. Differs by broker." />}
        </div>

        <details className="group mt-8 rounded-[16px] border border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 text-[14.5px] text-fg">
            Taxes and exchange charges used
            <ChevronDown className="size-4 text-muted transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="grid gap-4 border-t border-line p-4 sm:grid-cols-2">
            {RATE_FIELDS.map((f) => (
              <NumberField key={f.key} label={f.label} suffix="%" value={rates[f.key]} onChange={(v) => setRates((prev) => ({ ...prev, [f.key]: v }))} />
            ))}
            <p className="text-[12.5px] leading-relaxed text-muted sm:col-span-2">
              Starting values: STT rates in force from 1 April 2026 and NSE charges. These change from time to time, so edit them to match your contract note.
            </p>
          </div>
        </details>
      </div>

      <div className="panel h-fit p-6 md:p-8" aria-live="polite">
        <p className="mono text-[11.5px] uppercase tracking-[0.16em] text-brand">{SEGMENT_LABEL[segment]}</p>
        <dl className="mt-4">
          <ResultRow label="Turnover (buy + sell)" value={inr(r.turnover)} />
          <ResultRow label="Brokerage" value={inr(r.brokerage)} />
          <ResultRow label="STT" value={inr(r.stt)} />
          <ResultRow label="Exchange transaction charges" value={inr(r.exchange)} />
          <ResultRow label="SEBI turnover fee" value={inr(r.sebi)} />
          <ResultRow label="Stamp duty" value={inr(r.stamp)} />
          <ResultRow label="GST" value={inr(r.gst)} />
          {segment === "delivery" && <ResultRow label="DP charge" value={inr(r.dp)} />}
          <ResultRow label="Total charges" value={inr(r.totalCharges)} strong />
          <ResultRow label="Profit or loss before charges" value={inr(r.grossPnl)} />
          <ResultRow label="Net profit or loss" value={inr(r.netPnl)} strong tone={r.netPnl >= 0 ? "profit" : "loss"} />
          <ResultRow label="Move per unit needed to break even" value={inr(r.breakeven)} />
        </dl>
      </div>
    </div>
  );
}
