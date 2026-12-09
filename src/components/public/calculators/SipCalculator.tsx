"use client";

import { useState } from "react";
import { inr, lumpsumGrowth, sipGrowth } from "@/lib/calculators";
import { NumberField, ResultRow, Segmented, toNumber } from "./calc-ui";

type Mode = "sip" | "lumpsum";
const MODES: { key: Mode; label: string }[] = [
  { key: "sip", label: "Monthly SIP" },
  { key: "lumpsum", label: "Lumpsum" },
];

export function SipCalculator() {
  const [mode, setMode] = useState<Mode>("sip");
  const [amount, setAmount] = useState("5000");
  const [lump, setLump] = useState("100000");
  const [rate, setRate] = useState("12");
  const [years, setYears] = useState("10");
  const r = mode === "sip" ? sipGrowth(toNumber(amount), toNumber(rate), toNumber(years)) : lumpsumGrowth(toNumber(lump), toNumber(rate), toNumber(years));
  const share = r.value > 0 ? Math.round((r.invested / r.value) * 100) : 100;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="panel p-6 md:p-8">
        <Segmented label="Investment type" value={mode} options={MODES} onChange={setMode} />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {mode === "sip" ? (
            <NumberField label="Monthly investment" prefix="₹" value={amount} onChange={setAmount} className="sm:col-span-2" />
          ) : (
            <NumberField label="One-time investment" prefix="₹" value={lump} onChange={setLump} className="sm:col-span-2" />
          )}
          <NumberField label="Assumed yearly return" suffix="% p.a." value={rate} onChange={setRate} hint="An assumption you choose, not a prediction." />
          <NumberField label="Time period" suffix="years" value={years} onChange={setYears} />
        </div>
      </div>
      <div className="panel h-fit p-6 md:p-8" aria-live="polite">
        <p className="mono text-[11.5px] uppercase tracking-[0.16em] text-brand">{mode === "sip" ? "Monthly SIP" : "Lumpsum"}</p>
        <dl className="mt-4">
          <ResultRow label="Amount invested" value={inr(r.invested, 0)} />
          <ResultRow label="Estimated gain" value={inr(r.gain, 0)} />
          <ResultRow label="Estimated value" value={inr(r.value, 0)} strong />
        </dl>
        <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-accent/25" role="img" aria-label={`${share}% of the estimated value is the amount you invest`}>
          <div className="h-full rounded-full bg-accent" style={{ width: `${share}%` }} />
        </div>
        <p className="mt-2 flex justify-between text-[12.5px] text-muted">
          <span>Invested {share}%</span>
          <span>Gain {100 - share}%</span>
        </p>
        <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
          An illustration at a constant return. Real returns vary from year to year and can be negative. Mutual fund investments are subject to market risks.
        </p>
      </div>
    </div>
  );
}
