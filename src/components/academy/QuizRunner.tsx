"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { submitAssessmentAction, type SubmitResult } from "@/app/academy/_lib/actions";

export type QuizQuestion = { id: string; position: number; prompt: string; options: string[]; points: number };
export type QuizData = {
  id: string;
  title: string;
  description: string | null;
  pass_percent: number;
  max_attempts: number;
  time_limit_minutes: number | null;
  attempts_used: number;
  best_percent: number | null;
  passed: boolean;
  questions: QuizQuestion[];
};

export function QuizRunner({ quiz, backHref }: { quiz: QuizData; backHref: string }) {
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [remaining, setRemaining] = useState<number | null>(null);
  const submitted = useRef(false);
  const attemptsLeft = quiz.max_attempts - quiz.attempts_used;

  const submit = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    setError(null);
    start(async () => {
      const res = await submitAssessmentAction(quiz.id, answers);
      if (!res.ok) {
        submitted.current = false;
        setError(res.error);
        return;
      }
      setResult(res.data ?? null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }, [answers, quiz.id]);

  // Countdown with auto-submit
  useEffect(() => {
    if (!started || !quiz.time_limit_minutes || result) return;
    const endAt = Date.now() + quiz.time_limit_minutes * 60_000;
    const tick = () => {
      const left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) submit();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [started, quiz.time_limit_minutes, result, submit]);

  if (quiz.questions.length === 0) {
    return <Alert tone="info" title="Questions coming soon">This assessment doesn&apos;t have questions yet. Check back later.</Alert>;
  }

  if (result) {
    const reviewById = new Map((result.review ?? []).map((r) => [r.question_id, r]));
    return (
      <div className="space-y-8">
        <div className={cn("rounded-3xl border p-6 md:p-8", result.passed ? "border-accent/40 bg-accent/[0.06]" : "border-warn/40 bg-warn/[0.06]")} role="status">
          <div className="flex items-center gap-3">
            {result.passed ? <CheckCircle2 className="size-6 text-brand" aria-hidden /> : <XCircle className="size-6 text-warn" aria-hidden />}
            <p className="font-display text-[22px] tracking-[-0.02em]">{result.passed ? "Passed" : "Not passed yet"}</p>
          </div>
          <p className="mt-4 font-display text-[44px] leading-none tracking-[-0.04em]">{Math.round(result.percent)}%</p>
          <p className="mt-2 text-[14px] text-muted">
            {result.score} / {result.max_score} points · pass mark {result.pass_percent}% · attempt {result.attempt_no} of {quiz.max_attempts}
            {result.attempts_left > 0 ? ` · ${result.attempts_left} attempt${result.attempts_left === 1 ? "" : "s"} left` : ""}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild variant="secondary"><Link href={backHref}>Back to assessments</Link></Button>
            {!result.passed && result.attempts_left > 0 && (
              <Button onClick={() => window.location.reload()}>Try again</Button>
            )}
          </div>
          {!result.review && <p className="mt-4 text-[13px] text-muted">Answers are shown once you pass or use all attempts.</p>}
        </div>
        {result.review && (
          <ol className="space-y-4">
            {quiz.questions.map((q, i) => {
              const r = reviewById.get(q.id);
              return (
                <li key={q.id} className="panel p-5 md:p-6">
                  <p className="text-[15px] font-medium text-fg"><span className="mono mr-2 text-muted">{String(i + 1).padStart(2, "0")}</span>{q.prompt}</p>
                  <ul className="mt-4 space-y-2">
                    {q.options.map((opt, oi) => (
                      <li key={oi} className={cn("rounded-xl border px-4 py-2.5 text-[14px]", r?.correct_index === oi ? "border-accent/50 bg-accent/10 text-fg" : answers[q.id] === oi ? "border-danger/40 bg-danger/10 text-fg" : "border-line text-muted")}>
                        {opt}
                        {r?.correct_index === oi && <span className="sr-only"> (correct answer)</span>}
                        {answers[q.id] === oi && <span className="sr-only"> (your answer)</span>}
                      </li>
                    ))}
                  </ul>
                  {r?.explanation && <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{r.explanation}</p>}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    );
  }

  if (!started) {
    return (
      <div className="panel p-6 md:p-8">
        <dl className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          {[
            ["Questions", quiz.questions.length],
            ["Pass mark", `${quiz.pass_percent}%`],
            ["Attempts left", Math.max(0, attemptsLeft)],
            ["Time limit", quiz.time_limit_minutes ? `${quiz.time_limit_minutes} min` : "None"],
          ].map(([k, v]) => (
            <div key={String(k)}>
              <dt className="eyebrow">{k}</dt>
              <dd className="mt-2 font-display text-[24px] tracking-[-0.03em]">{v}</dd>
            </div>
          ))}
        </dl>
        {quiz.best_percent != null && <p className="mt-6 text-[14px] text-muted">Best score so far: <span className="text-fg">{Math.round(quiz.best_percent)}%</span>{quiz.passed ? " · passed" : ""}</p>}
        <div className="mt-8">
          {attemptsLeft > 0 ? (
            <Button size="lg" onClick={() => setStarted(true)}>{quiz.attempts_used > 0 ? "Start a new attempt" : "Start assessment"}</Button>
          ) : (
            <Alert tone="info" title="No attempts left">You&apos;ve used all {quiz.max_attempts} attempts for this assessment.</Alert>
          )}
        </div>
      </div>
    );
  }

  const answered = Object.keys(answers).length;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-5"
    >
      <div className="sticky top-16 z-10 flex items-center justify-between rounded-2xl border border-line bg-bg-deep/90 px-5 py-3 backdrop-blur lg:top-4">
        <p className="text-[13.5px] text-muted"><span className="text-fg">{answered}</span> of {quiz.questions.length} answered</p>
        {remaining != null && (
          <p className={cn("mono flex items-center gap-2 text-[13px]", remaining < 60 ? "text-warn" : "text-fg")} aria-live="polite">
            <Clock className="size-4" aria-hidden /> {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
          </p>
        )}
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      <ol className="space-y-4">
        {quiz.questions.map((q, i) => (
          <li key={q.id} className="panel p-5 md:p-6">
            <fieldset>
              <legend className="text-[15.5px] font-medium leading-relaxed text-fg">
                <span className="mono mr-2 text-muted">{String(i + 1).padStart(2, "0")}</span>
                {q.prompt}
              </legend>
              <div className="mt-4 grid gap-2">
                {q.options.map((opt, oi) => {
                  const checked = answers[q.id] === oi;
                  return (
                    <label key={oi} htmlFor={`${q.id}-opt-${oi}`} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-[14.5px] transition-colors", checked ? "border-accent/60 bg-accent/[0.08] text-fg" : "border-line text-fg/85 hover:border-line-strong")}>
                      <input id={`${q.id}-opt-${oi}`} type="radio" name={q.id} value={oi} checked={checked} onChange={() => setAnswers((a) => ({ ...a, [q.id]: oi }))} className="size-4 accent-[var(--brand)]" />
                      {opt}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Submit answers
        </Button>
        {answered < quiz.questions.length && <p className="text-[13px] text-muted">Unanswered questions count as incorrect.</p>}
      </div>
    </form>
  );
}
