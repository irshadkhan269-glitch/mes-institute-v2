"use client";

import { useState } from "react";
import { inr, mtfInterest } from "@/lib/calculators";
import { NumberField, ResultRow, toNumber } from "./calc-ui";

export function MtfCalculator() {
  const [value, setValue] = useState("200000");
  const [margin, setMargin] = useState("25");
  const [rate, setRate] = useState("");
  const [days, setDays] = useState("30");
  const r = mtfInterest(toNumber(value), toNumber(margin), toNumber(rate), toNumber(days));

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="panel grid gap-4 p-6 sm:grid-cols-2 md:p-8">
        <NumberField label="Value of shares you want to buy" prefix="₹" value={value} onChange={setValue} className="sm:col-span-2" />
        <NumberField label="Margin you pay yourself" suffix="%" value={margin} onChange={setMargin} hint="The broker funds the rest. The minimum differs by stock." />
        <NumberField label="MTF interest rate" suffix="% p.a." value={rate} onChange={setRate} hint="Enter your broker's current yearly rate." />
        <NumberField label="Days you hold the position" value={days} onChange={setDays} step="1" suffix="days" />
      </div>
      <div className="panel h-fit p-6 md:p-8" aria-live="polite">
        <p className="mono text-[11.5px] uppercase tracking-[0.16em] text-brand">MTF interest</p>
        <dl className="mt-4">
          <ResultRow label="Your margin" value={inr(r.ownMargin)} />
          <ResultRow label="Funded by the broker" value={inr(r.funded)} />
          <ResultRow label="Interest per day" value={inr(r.perDay)} />
          <ResultRow label="Interest for the holding period" value={inr(r.interest)} strong />
        </dl>
        {toNumber(rate) === 0 && <p className="mt-4 text-[13px] text-muted">Enter the interest rate to see the cost.</p>}
        <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
          Simple daily interest on the funded amount. Brokers may also charge brokerage, pledge charges and taxes, and some use interest slabs.
        </p>
      </div>
    </div>
  );
}
