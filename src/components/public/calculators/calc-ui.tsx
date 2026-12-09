"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

const field =
  "h-12 w-full rounded-xl border border-line-strong bg-card px-4 text-[15px] text-fg outline-none transition-colors focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25";

/** Labelled number box. Keeps the typed text so a half-typed value is never rewritten. */
export function NumberField({
  label,
  value,
  onChange,
  prefix,
  suffix,
  hint,
  step = "any",
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  prefix?: string;
  suffix?: string;
  hint?: string;
  step?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[13.5px] text-muted">
        {label}
      </label>
      <div className="relative mt-1.5">
        {prefix && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] text-muted">{prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min="0"
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={cn(field, prefix && "pl-9", suffix && "pr-14")}
        />
        {suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[13px] text-muted">{suffix}</span>}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-[12.5px] text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { key: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-[16px] border border-line p-1">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={value === o.key}
          onClick={() => onChange(o.key)}
          className={cn(
            "h-10 flex-1 whitespace-nowrap rounded-[12px] px-4 text-[14px] transition-colors",
            value === o.key ? "bg-accent text-accent-ink" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ResultRow({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: "profit" | "loss" }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-6 py-2.5", strong && "border-t border-line pt-4")}>
      <dt className={cn("text-[14px]", strong ? "text-fg" : "text-muted")}>{label}</dt>
      <dd className={cn("mono text-right", strong ? "text-[19px]" : "text-[14.5px]", tone === "profit" ? "text-profit" : tone === "loss" ? "text-loss" : "text-fg")}>{value}</dd>
    </div>
  );
}

export const toNumber = (v: string) => {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
