"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState, useTransition } from "react";
import { Bell, BellOff, BellRing, CheckCircle2, Loader2, MailWarning, XCircle } from "lucide-react";
import { saveDailyIpoAlert, setIpoReminder } from "@/app/(site)/ipo/actions";
import type { IpoMe } from "@/lib/ipo/me";
import { cn } from "@/lib/utils";

type Ctx = {
  me: IpoMe | null;
  loading: boolean;
  watching: (ipoId: string) => boolean;
  setWatched: (ipoId: string, ipoName: string, on: boolean) => void;
  setDaily: (daily: { enabled: boolean; includeSme: boolean }) => void;
};

const IpoAlertsContext = createContext<Ctx | null>(null);

/** Loads the visitor's own alert settings once per page (the page itself stays static for everyone). */
export function IpoAlertsProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<IpoMe | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/ipo/me", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<IpoMe>) : null))
      .then((data) => live && setMe(data ?? { signedIn: false, alertsEnabled: true }))
      .catch(() => live && setMe({ signedIn: false, alertsEnabled: true }));
    return () => {
      live = false;
    };
  }, []);

  const watching = useCallback((id: string) => Boolean(me?.signedIn && me.watched.some((w) => w.ipoId === id)), [me]);
  const setWatched = useCallback((ipoId: string, ipoName: string, on: boolean) => {
    setMe((m) => {
      if (!m?.signedIn) return m;
      const rest = m.watched.filter((w) => w.ipoId !== ipoId);
      return { ...m, watched: on ? [{ ipoId, ipoName }, ...rest] : rest };
    });
  }, []);
  const setDaily = useCallback((daily: { enabled: boolean; includeSme: boolean }) => setMe((m) => (m?.signedIn ? { ...m, daily } : m)), []);

  return <IpoAlertsContext.Provider value={{ me, loading: me === null, watching, setWatched, setDaily }}>{children}</IpoAlertsContext.Provider>;
}

function useIpoAlerts() {
  const ctx = useContext(IpoAlertsContext);
  if (!ctx) throw new Error("useIpoAlerts must be used inside <IpoAlertsProvider>");
  return ctx;
}

function Notice({ result }: { result: { ok: boolean; message: string } | null }) {
  return (
    <p aria-live="polite" className={cn("min-h-5 text-[13px]", result?.ok ? "text-brand" : "text-danger")}>
      {result && (
        <span className="inline-flex items-center gap-1.5">
          {result.ok ? <CheckCircle2 className="size-3.5" aria-hidden /> : <XCircle className="size-3.5" aria-hidden />}
          {result.message}
        </span>
      )}
    </p>
  );
}

/** The daily "opens today" email switch, shown near the top of /ipo. */
export function IpoAlertPanel({ signInNext = "/ipo" }: { signInNext?: string }) {
  const { me, loading, setDaily } = useIpoAlerts();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const next = encodeURIComponent(signInNext);

  if (me && !me.alertsEnabled) return null;

  const enabled = Boolean(me?.signedIn && me.daily?.enabled);
  const includeSme = Boolean(me?.signedIn && me.daily?.includeSme);
  const save = (v: { enabled: boolean; includeSme: boolean }) =>
    start(async () => {
      const r = await saveDailyIpoAlert(v);
      setResult(r);
      if (r.ok) setDaily(v);
    });

  return (
    <section id="alerts" aria-labelledby="ipo-alerts-title" className="panel scroll-mt-28 p-6 md:p-8">
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xl">
          <p className="eyebrow flex items-center gap-2">
            <BellRing className="size-3.5 text-brand" aria-hidden /> Email alerts
          </p>
          <h2 id="ipo-alerts-title" className="mt-3 font-display text-[24px] tracking-[-0.02em] md:text-[28px]">
            Hear about an IPO the morning it opens.
          </h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
            One short email at about 8 AM IST on days an IPO opens: price band, lot size and bidding dates. Set a reminder on any IPO below to
            also get an email on its last bidding day. Free, and you can switch it off any time.
          </p>
        </div>

        <div className="w-full shrink-0 md:w-[320px]">
          {loading ? (
            <div className="flex h-24 items-center justify-center text-muted" aria-busy>
              <Loader2 className="size-5 animate-spin" aria-hidden />
              <span className="sr-only">Loading your alert settings</span>
            </div>
          ) : !me?.signedIn ? (
            <div className="space-y-3">
              <Link
                href={`/register?next=${next}`}
                className="flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 text-[14px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]"
              >
                <Bell className="size-4" aria-hidden /> Create a free account
              </Link>
              <Link
                href={`/login?next=${next}`}
                className="flex h-11 items-center justify-center rounded-full border border-line-strong px-5 text-[14px] text-fg transition-colors hover:border-accent/60"
              >
                I have an account: sign in
              </Link>
              <p className="text-center text-[12.5px] text-muted">Alerts go to the email on your MES Institute account.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-accent/40">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--accent)]"
                  checked={enabled}
                  disabled={pending}
                  onChange={(e) => save({ enabled: e.target.checked, includeSme })}
                />
                <span>
                  <span className="block text-[14px] font-medium text-fg">Email me when an IPO opens</span>
                  <span className="block text-[12.5px] text-muted">Mainboard IPOs</span>
                </span>
              </label>
              <label className={cn("flex cursor-pointer items-start gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-accent/40", !enabled && "opacity-60")}>
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--accent)]"
                  checked={includeSme}
                  disabled={pending || !enabled}
                  onChange={(e) => save({ enabled, includeSme: e.target.checked })}
                />
                <span>
                  <span className="block text-[14px] font-medium text-fg">Include SME IPOs</span>
                  <span className="block text-[12.5px] text-muted">Smaller companies on NSE Emerge and BSE SME</span>
                </span>
              </label>
              {me.email && (
                <p className="text-[12.5px] text-muted">
                  Sent to <span className="text-fg/85">{me.email}</span>
                </p>
              )}
              {!me.emailConfirmed && (
                <p className="flex items-start gap-1.5 text-[12.5px] text-gold-text">
                  <MailWarning className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  Confirm your email address first: alerts are only sent to confirmed addresses.
                </p>
              )}
              {pending ? <p className="min-h-5 text-[13px] text-muted">Saving…</p> : <Notice result={result} />}
            </div>
          )}
        </div>
      </div>

      {me?.signedIn && me.watched.length > 0 && (
        <div className="mt-6 border-t border-line pt-5">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">Your reminders</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {me.watched.map((w) => (
              <li key={w.ipoId}>
                <Link href={`/ipo/${w.ipoId}`} className="inline-flex h-8 items-center rounded-full border border-line px-3 text-[12.5px] text-fg/85 hover:border-accent/50 hover:text-fg">
                  {w.ipoName}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** "Remind me" toggle for one IPO (opening-day and last-day emails). */
export function IpoReminderButton({ ipoId, ipoName, size = "sm", className }: { ipoId: string; ipoName: string; size?: "sm" | "md"; className?: string }) {
  const { me, loading, watching, setWatched } = useIpoAlerts();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  if (loading || (me && !me.alertsEnabled)) return null;
  const on = watching(ipoId);
  const cls = cn(
    "inline-flex items-center justify-center gap-1.5 rounded-full border font-medium transition-colors disabled:opacity-60",
    size === "sm" ? "h-9 px-3.5 text-[13px]" : "h-11 px-5 text-[14px]",
    on ? "border-accent/50 bg-accent/10 text-brand hover:bg-accent/15" : "border-line-strong text-fg hover:border-accent/60 hover:text-brand",
    className,
  );

  if (!me?.signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(`/ipo/${ipoId}`)}`} className={cls}>
        <Bell className="size-3.5" aria-hidden /> Remind me
      </Link>
    );
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        className={cls}
        aria-pressed={on}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await setIpoReminder({ ipoId, on: !on });
            setResult(r);
            if (r.ok) setWatched(ipoId, ipoName, !on);
          })
        }
      >
        {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : on ? <BellOff className="size-3.5" aria-hidden /> : <Bell className="size-3.5" aria-hidden />}
        {on ? "Reminder on" : "Remind me"}
        <span className="sr-only"> for {ipoName}</span>
      </button>
      {result && !result.ok && <Notice result={result} />}
      {result?.ok && <span className="sr-only" role="status">{result.message}</span>}
    </span>
  );
}
