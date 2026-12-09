"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { submitBrokerReview } from "@/app/(site)/brokers/[slug]/actions";
import { cn } from "@/lib/utils";

const field =
  "w-full rounded-xl border border-line-strong bg-card px-4 text-[15px] text-fg outline-none transition-colors placeholder:text-muted/70 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25";

export function ReviewForm({ slug, brokerName }: { slug: string; brokerName: string }) {
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<{ text: string; login?: boolean } | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  if (done) {
    return (
      <div className="panel p-6 text-[15px] text-fg" role="status">
        Thank you. Your review has been sent to the MES team and will appear here once it is approved.
      </div>
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    start(async () => {
      const result = await submitBrokerReview({ slug, rating, name, body });
      if (result.ok) setDone(true);
      else setMessage({ text: result.message, login: result.reason === "login" });
    });
  }

  return (
    <form onSubmit={submit} className="panel grid gap-5 p-6 md:p-8">
      <h3 className="text-[19px] text-fg">Write a review of {brokerName}</h3>
      <fieldset>
        <legend className="text-[13.5px] text-muted">Your rating</legend>
        <div className="mt-2 flex gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="peer sr-only" />
              <Star className={cn("size-8 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40", n <= rating ? "fill-accent text-accent" : "text-line-strong")} aria-hidden />
              <span className="sr-only">
                {n} star{n > 1 ? "s" : ""}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="grid gap-1.5 text-[13.5px] text-muted">
        Name to show with your review
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="given-name" className={cn(field, "h-12")} />
      </label>
      <label className="grid gap-1.5 text-[13.5px] text-muted">
        Your experience
        <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1500} rows={5} placeholder="Account opening, app, charges, support…" className={cn(field, "py-3 leading-relaxed")} />
      </label>
      {message && (
        <p role="alert" className="text-[14px] text-loss">
          {message.text}{" "}
          {message.login && (
            <Link href={`/login?next=${encodeURIComponent(`/brokers/${slug}#reviews`)}`} className="text-brand underline underline-offset-4">
              Log in
            </Link>
          )}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-12 items-center rounded-[14px] bg-accent px-6 text-[15px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)] disabled:opacity-60"
        >
          {pending ? "Sending…" : "Submit review"}
        </button>
        <p className="text-[12.5px] text-muted">You need to be logged in. Reviews are checked by the MES team before they are shown.</p>
      </div>
    </form>
  );
}
