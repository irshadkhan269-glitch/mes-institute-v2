"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Pencil, RotateCcw } from "lucide-react";
import { saveFinderRun } from "@/app/(site)/brokers/finder/actions";
import { FINDER_QUESTIONS, rankBrokers, TRAITS, type FinderAnswers, type FinderBroker, type FinderResult } from "@/lib/brokers/finder";
import { cn } from "@/lib/utils";

type Stage = "questions" | "matching" | "results";

const TOTAL = FINDER_QUESTIONS.length;

export function BrokerFinder({ brokers, draft }: { brokers: FinderBroker[]; draft: boolean }) {
  const [answers, setAnswers] = useState<FinderAnswers>({});
  const [step, setStep] = useState(0);
  const [stage, setStage] = useState<Stage>("questions");
  const savedFor = useRef<string | null>(null);

  const question = FINDER_QUESTIONS[step];
  const picked = answers[question.id] ?? [];
  const results = useMemo(() => rankBrokers(brokers, answers), [brokers, answers]);

  // Short pause before the shortlist appears, then save this run once per distinct set of answers.
  useEffect(() => {
    if (stage !== "matching") return;
    const timer = window.setTimeout(() => setStage("results"), 900);
    const key = JSON.stringify(answers);
    if (savedFor.current !== key) {
      savedFor.current = key;
      void saveFinderRun({ answers, shortlist: results.map((r) => ({ slug: r.broker.slug, score: r.score })) }).catch(() => undefined);
    }
    return () => window.clearTimeout(timer);
  }, [stage, answers, results]);

  function choose(optionId: string) {
    setAnswers((prev) => {
      const current = prev[question.id] ?? [];
      if (!question.multi) return { ...prev, [question.id]: [optionId] };
      // "None of these" cannot be combined with another choice.
      if (optionId === "none") return { ...prev, [question.id]: current.includes("none") ? [] : ["none"] };
      const without = current.filter((id) => id !== "none");
      return { ...prev, [question.id]: without.includes(optionId) ? without.filter((id) => id !== optionId) : [...without, optionId] };
    });
  }

  function next() {
    if (picked.length === 0) return;
    if (step < TOTAL - 1) setStep(step + 1);
    else setStage("matching");
  }

  function startAgain() {
    setAnswers({});
    setStep(0);
    setStage("questions");
  }

  if (stage === "matching") {
    return (
      <div className="panel grid min-h-[320px] place-items-center p-8 text-center" role="status" aria-live="polite">
        <div>
          <span className="mx-auto block size-10 animate-spin rounded-full border-2 border-line-strong border-t-accent" aria-hidden />
          <p className="mt-5 text-[17px] text-fg">Matching your preferences…</p>
        </div>
      </div>
    );
  }

  if (stage === "results") {
    const noSignal = results.every((r) => r.score === null || r.score === 0);
    return (
      <div>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-[26px] leading-tight tracking-[-0.02em] text-fg md:text-[30px]">Your shortlist</h2>
            <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-muted">
              {noSignal
                ? "Your answers did not separate these brokers on the features we have confirmed so far, so they are shown in the usual order."
                : "Ranked by how many of the things you asked for each broker offers. The best match is first."}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <button type="button" onClick={() => { setStep(0); setStage("questions"); }} className="glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] text-fg hover:border-ink/30">
              <Pencil className="size-4" aria-hidden /> Edit my answers
            </button>
            <button type="button" onClick={startAgain} className="glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] text-fg hover:border-ink/30">
              <RotateCcw className="size-4" aria-hidden /> Start again
            </button>
          </div>
        </div>
        {draft && (
          <p className="mono mt-4 inline-block rounded-full border border-line-strong px-3 py-1 text-[10.5px] uppercase tracking-[0.12em] text-muted">
            Draft matching · broker features are still being verified
          </p>
        )}
        <ol className="mt-6 grid gap-4">
          {results.map((r, i) => (
            <ResultCard key={r.broker.slug} result={r} rank={i + 1} best={i === 0 && !noSignal} />
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="panel p-6 md:p-9">
      <div className="flex items-center justify-between gap-4">
        <p className="mono text-[11.5px] uppercase tracking-[0.16em] text-brand">
          Question {step + 1} of {TOTAL}
        </p>
        <p className="text-[13px] text-muted">{Math.round((step / TOTAL) * 100)}% done</p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${((step + 1) / TOTAL) * 100}%` }} />
      </div>

      <fieldset className="mt-8">
        <legend className="text-[22px] leading-snug tracking-[-0.01em] text-fg md:text-[26px]">{question.title}</legend>
        {question.help && <p className="mt-2 text-[14px] text-muted">{question.help}</p>}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {question.options.map((o) => {
            const on = picked.includes(o.id);
            return (
              <label
                key={o.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3.5 rounded-[16px] border p-4 transition-colors md:p-5",
                  on ? "border-accent bg-accent/[0.07]" : "border-line-strong bg-card hover:border-accent/50",
                )}
              >
                <input
                  type={question.multi ? "checkbox" : "radio"}
                  name={question.id}
                  value={o.id}
                  checked={on}
                  onChange={() => choose(o.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 grid size-5 shrink-0 place-items-center border",
                    question.multi ? "rounded-[6px]" : "rounded-full",
                    on ? "border-accent bg-accent text-accent-ink" : "border-line-strong",
                  )}
                >
                  {on && <Check className="size-3.5" />}
                </span>
                <span>
                  <span className="block text-[15.5px] text-fg">{o.label}</span>
                  {o.hint && <span className="mt-1 block text-[13px] text-muted">{o.hint}</span>}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-8 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setStep(Math.max(0, step - 1))}
          disabled={step === 0}
          className="glass inline-flex h-12 items-center gap-2 rounded-full px-5 text-[15px] text-fg hover:border-ink/30 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft className="size-4" aria-hidden /> Previous
        </button>
        <button
          type="button"
          onClick={next}
          disabled={picked.length === 0}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {step === TOTAL - 1 ? "See my shortlist" : "Next"} <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

function ResultCard({ result, rank, best }: { result: FinderResult; rank: number; best: boolean }) {
  const { broker, score, matched, missing, unconfirmed } = result;
  return (
    <li className={cn("panel p-6 md:p-7", best && "border-accent/60")}>
      <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <span className="mono mt-1 text-[12px] text-muted">{String(rank).padStart(2, "0")}</span>
          <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-[12px] border border-line bg-card text-[18px] font-medium text-muted">
            {broker.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- small static logo
              <img src={broker.logo_url} alt="" className="size-full bg-white object-contain p-1" loading="lazy" referrerPolicy="no-referrer" />
            ) : (
              broker.name.charAt(0)
            )}
          </span>
          <div>
            <h3 className="flex flex-wrap items-center gap-3 text-[22px] leading-tight text-fg">
              {broker.name}
              {best && <span className="mono rounded-full bg-accent px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-accent-ink">Best match</span>}
            </h3>
            {broker.tagline && <p className="mt-1.5 text-[14px] text-muted">{broker.tagline}</p>}
          </div>
        </div>
        {score !== null && (
          <div className="shrink-0 md:text-right">
            <p className="text-[30px] leading-none tracking-[-0.02em] text-fg">{score}%</p>
            <p className="mt-1 text-[12.5px] text-muted">match with your answers</p>
          </div>
        )}
      </div>

      <div className="mt-5 grid gap-4 border-t border-line pt-5 text-[14px] md:grid-cols-2">
        <TraitList title="Offers what you asked for" keys={matched} tone="good" empty="Nothing you asked for is confirmed here yet." />
        <div className="grid gap-4">
          {missing.length > 0 && <TraitList title="Does not offer" keys={missing} tone="bad" />}
          {unconfirmed.length > 0 && <TraitList title="Not confirmed yet" keys={unconfirmed} tone="muted" />}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <a
          href={`/brokers/go/${broker.slug}`}
          rel="nofollow"
          className="inline-flex h-12 items-center gap-2 rounded-[14px] bg-accent px-5 text-[15px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]"
        >
          Open Demat <ArrowRight className="size-4" aria-hidden />
        </a>
        <Link href={`/brokers/${broker.slug}`} className="inline-flex h-12 items-center rounded-[14px] border border-line-strong bg-card px-5 text-[15px] text-fg hover:border-accent/60">
          Full details
        </Link>
      </div>
    </li>
  );
}

function TraitList({ title, keys, tone, empty }: { title: string; keys: (keyof typeof TRAITS)[]; tone: "good" | "bad" | "muted"; empty?: string }) {
  return (
    <div>
      <p className="mono text-[11px] uppercase tracking-[0.14em] text-muted">{title}</p>
      {keys.length === 0 ? (
        <p className="mt-2 text-muted">{empty}</p>
      ) : (
        <ul className="mt-2 grid gap-1.5">
          {keys.map((k) => (
            <li key={k} className={cn("flex items-start gap-2", tone === "good" ? "text-fg" : "text-muted")}>
              <span aria-hidden className={cn("mt-[7px] size-1.5 shrink-0 rounded-full", tone === "good" ? "bg-profit" : tone === "bad" ? "bg-loss" : "bg-line-strong")} />
              {TRAITS[k]}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
