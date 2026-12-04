"use client";

import { useEffect, useMemo, useReducer, useState } from "react";
import { ChevronRight, Download, Flag, Pause, Play, RotateCcw, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  START_CASH,
  equityAt,
  initialState,
  journalCsv,
  simReducer,
  stats,
  suggestQty,
  unrealized,
  validateExits,
  validateOrder,
  type SimState,
  type Side,
} from "./engine";
import { SCENARIOS, getScenario, scenarioBars, tick } from "./scenarios";
import { SimChart } from "./SimChart";

const STORE_KEY = "mes.sim.v1";
const SPEEDS = [
  { label: "1×", ms: 900 },
  { label: "2×", ms: 450 },
  { label: "4×", ms: 220 },
];

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const money = (n: number) => inr.format(n);
const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${inr.format(Math.abs(n))}`;
const num = (v: string) => {
  const n = Number(v);
  return v.trim() === "" || !Number.isFinite(n) ? null : n;
};

function loadSaved(): SimState | null {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as SimState;
    const sc = SCENARIOS.find((x) => x.id === s.scenarioId);
    if (!sc || typeof s.cursor !== "number" || !Array.isArray(s.trades) || !Array.isArray(s.equity)) return null;
    const length = sc.regimes.reduce((n, r) => n + r.bars, 0);
    if (s.cursor < sc.history - 1 || s.cursor >= length) return null;
    return s;
  } catch {
    return null;
  }
}

/** Client-only (rendered via next/dynamic with ssr: false), so saved progress can be read on first render. */
export default function TradingSimulator() {
  const [initial] = useState<SimState>(() => loadSaved() ?? initialState(SCENARIOS[0].id, SCENARIOS[0].history));
  const [scenarioId, setScenarioId] = useState(initial.scenarioId);
  const scenario = getScenario(scenarioId);
  const bars = useMemo(() => scenarioBars(scenario), [scenario]);
  const reducer = useMemo(() => simReducer(bars), [bars]);
  const [state, dispatch] = useReducer(reducer, initial);

  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [showSma, setShowSma] = useState(true);
  const [showEma, setShowEma] = useState(false);

  // Order ticket
  const [side, setSide] = useState<Side>("long");
  const [qty, setQty] = useState("");
  const [sl, setSl] = useState("");
  const [tp, setTp] = useState("");
  const [riskPct, setRiskPct] = useState("1");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  // Position exits editor
  const [editSl, setEditSl] = useState("");
  const [editTp, setEditTp] = useState("");
  const [exitErrors, setExitErrors] = useState<string[]>([]);

  const last = bars[state.cursor];
  const equity = equityAt(state, bars);
  const st = stats(state, equity);
  const open = unrealized(state.position, last.c);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable — progress just won't persist */
    }
  }, [state]);

  useEffect(() => {
    if (!playing || state.finished) return;
    const id = window.setInterval(() => dispatch({ type: "step" }), SPEEDS[speed].ms);
    return () => window.clearInterval(id);
  }, [playing, speed, state.finished]);

  const isPlaying = playing && !state.finished;

  const changeScenario = (id: string) => {
    const sc = getScenario(id);
    setPlaying(false);
    setScenarioId(sc.id);
    dispatch({ type: "reset", scenarioId: sc.id, history: sc.history });
    setErrors([]);
  };

  const reset = () => {
    if (state.trades.length && !window.confirm("Start this scenario again? Your trades in this run will be cleared.")) return;
    changeScenario(scenario.id);
  };

  const step = () => {
    setPlaying(false);
    dispatch({ type: "step" });
  };

  const order = { side, qty: Math.floor(Number(qty)), sl: num(sl), tp: num(tp), note };
  const suggested = order.sl != null ? suggestQty(equity, state.cash, Number(riskPct) || 0, last.c, order.sl) : 0;

  const place = () => {
    const errs = validateOrder(state, bars, order);
    setErrors(errs);
    if (errs.length) return;
    dispatch({ type: "place", order });
    setNote("");
  };

  const updateExits = () => {
    const nSl = num(editSl);
    const nTp = num(editTp);
    const errs = validateExits(state, bars, nSl, nTp);
    setExitErrors(errs);
    if (!errs.length) dispatch({ type: "exits", sl: nSl, tp: nTp });
  };

  // Keep the exits editor in step with the position (render-time adjustment, no effect needed).
  const posKey = state.position ? `${state.position.entryIndex}:${state.position.sl}:${state.position.tp}` : "none";
  const [seenPos, setSeenPos] = useState(posKey);
  if (seenPos !== posKey) {
    setSeenPos(posKey);
    setEditSl(state.position?.sl != null ? String(state.position.sl) : "");
    setEditTp(state.position?.tp != null ? String(state.position.tp) : "");
    setExitErrors([]);
  }

  const downloadJournal = () => {
    const blob = new Blob([journalCsv(state.trades)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mes-simulator-${scenario.id}-journal.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const tag = (e.target as HTMLElement).tagName;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
    if (e.key === "n" || e.key === "N" || e.key === "ArrowRight") {
      e.preventDefault();
      step();
    } else if (e.key === " " && tag !== "BUTTON") {
      e.preventDefault();
      setPlaying((p) => !p);
    }
  };

  const total = bars.length;
  const progress = ((state.cursor + 1) / total) * 100;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]" onKeyDown={onKeyDown}>
      {/* ─── Chart + replay controls ─── */}
      <section aria-label="Replay" className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 md:px-5">
          <label className="flex items-center gap-2 text-[13px] text-muted">
            <span className="sr-only sm:not-sr-only">Scenario</span>
            <select
              value={scenario.id}
              onChange={(e) => changeScenario(e.target.value)}
              className="h-9 rounded-full border border-line-strong bg-ink/[0.03] px-3 text-[13px] text-fg"
            >
              {SCENARIOS.map((s) => (
                <option key={s.id} value={s.id} className="bg-bg-deep">
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <p className="mono text-[11.5px] text-muted">
            {scenario.asset} · Session <span className="text-fg">{state.cursor + 1}</span> / {total}
          </p>
        </div>
        <p className="px-4 pt-3 text-[13px] text-muted md:px-5">{scenario.blurb}</p>

        <div className="px-2 pb-2 pt-1 md:px-3">
          <SimChart bars={bars} cursor={state.cursor} position={state.position} pending={state.pending} trades={state.trades} showSma={showSma} showEma={showEma} />
        </div>

        <div className="h-1 w-full bg-ink/[0.06]" aria-hidden>
          <div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${progress}%` }} />
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 py-3 md:px-5">
          <button
            type="button"
            onClick={step}
            disabled={state.finished}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent px-4 text-[13.5px] font-medium text-accent-ink hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)] disabled:opacity-50"
          >
            Next session <ChevronRight className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            disabled={state.finished}
            aria-pressed={isPlaying}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong px-4 text-[13.5px] text-fg hover:border-ink/25 disabled:opacity-50"
          >
            {isPlaying ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />} {isPlaying ? "Pause" : "Play"}
          </button>
          <div role="radiogroup" aria-label="Replay speed" className="flex rounded-full border border-line bg-ink/[0.03] p-0.5">
            {SPEEDS.map((s, k) => (
              <button
                key={s.label}
                type="button"
                role="radio"
                aria-checked={speed === k}
                onClick={() => setSpeed(k)}
                className={cn("h-8 rounded-full px-2.5 text-[12.5px]", speed === k ? "bg-fg text-bg-deep" : "text-muted hover:text-fg")}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-3 text-[12.5px] text-muted">
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={showSma} onChange={(e) => setShowSma(e.target.checked)} className="accent-[var(--brand)]" /> SMA 20
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={showEma} onChange={(e) => setShowEma(e.target.checked)} className="accent-[var(--brand)]" /> EMA 9
            </label>
            <button type="button" onClick={() => dispatch({ type: "finish" })} disabled={state.finished} className="inline-flex items-center gap-1 hover:text-fg disabled:opacity-40">
              <Flag className="size-3.5" aria-hidden /> Finish
            </button>
            <button type="button" onClick={reset} className="inline-flex items-center gap-1 hover:text-fg">
              <RotateCcw className="size-3.5" aria-hidden /> Reset
            </button>
          </div>
        </div>
        <p className="border-t border-line px-4 py-2.5 text-[12px] text-muted md:px-5">
          Keyboard: <span className="mono text-fg/80">N</span> or <span className="mono text-fg/80">→</span> next session ·{" "}
          <span className="mono text-fg/80">Space</span> play/pause. Progress is saved in this browser.
        </p>
      </section>

      {/* ─── Ticket, position, account ─── */}
      <div className="grid content-start gap-4">
        <section aria-labelledby="acct-title" className="panel p-5">
          <h2 id="acct-title" className="eyebrow">
            Virtual account
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
            <Stat label="Equity" value={money(equity)} />
            <Stat label="Return" value={`${st.returnPct > 0 ? "+" : ""}${st.returnPct.toFixed(2)}%`} tone={st.returnPct > 0 ? "up" : st.returnPct < 0 ? "down" : undefined} />
            <Stat label="Cash" value={money(state.cash)} />
            <Stat label="Open P&L" value={signed(open)} tone={open > 0 ? "up" : open < 0 ? "down" : undefined} />
          </dl>
          <p className="mt-3 text-[11.5px] text-muted">Starting balance {money(START_CASH)} — virtual money only.</p>
        </section>

        {state.finished ? (
          <section className="panel p-5" aria-live="polite">
            <h2 className="text-[17px] text-fg">Session complete</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              {st.trades ? `${st.trades} trade${st.trades > 1 ? "s" : ""}, ${st.returnPct >= 0 ? "+" : ""}${st.returnPct.toFixed(2)}% overall.` : "No trades this time — watching is practice too."}
            </p>
            <p className="mt-3 rounded-xl border border-accent/25 bg-accent/[0.05] px-4 py-3 text-[13.5px] leading-relaxed text-fg/90">{scenario.lesson}</p>
            <button type="button" onClick={reset} className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-fg px-4 text-[13.5px] font-medium text-bg-deep hover:bg-accent">
              <RotateCcw className="size-4" aria-hidden /> Practise again
            </button>
          </section>
        ) : state.position ? (
          <section aria-labelledby="pos-title" className="panel p-5">
            <div className="flex items-center justify-between">
              <h2 id="pos-title" className="eyebrow">
                Open position
              </h2>
              <span className={cn("mono rounded-full px-2 py-0.5 text-[10.5px] uppercase tracking-[0.14em]", state.position.side === "long" ? "bg-buy-soft text-buy" : "bg-sell-soft text-sell")}>
                {state.position.side === "long" ? "Long" : "Short"}
              </span>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
              <Stat label="Quantity" value={String(state.position.qty)} />
              <Stat label="Entry" value={state.position.entry.toFixed(2)} />
              <Stat label="Last" value={last.c.toFixed(2)} />
              <Stat
                label="P&L"
                value={`${signed(open)}${state.position.initialRisk ? ` · ${(((last.c - state.position.entry) * (state.position.side === "long" ? 1 : -1)) / state.position.initialRisk).toFixed(2)}R` : ""}`}
                tone={open > 0 ? "up" : open < 0 ? "down" : undefined}
              />
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <PriceInput id="edit-sl" label="Stop-loss" value={editSl} onChange={setEditSl} />
              <PriceInput id="edit-tp" label="Target" value={editTp} onChange={setEditTp} />
            </div>
            <Errors list={exitErrors} />
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={updateExits} className="inline-flex h-9 items-center rounded-full border border-line-strong px-4 text-[13px] text-fg hover:border-ink/25">
                Update exits
              </button>
              {state.pending?.kind === "close" ? (
                <button type="button" onClick={() => dispatch({ type: "cancel" })} className="inline-flex h-9 items-center rounded-full px-3 text-[13px] text-muted hover:text-fg">
                  Cancel close
                </button>
              ) : (
                <button type="button" onClick={() => dispatch({ type: "close" })} className="inline-flex h-9 items-center rounded-full bg-fg px-4 text-[13px] font-medium text-bg-deep hover:bg-accent">
                  Close at next open
                </button>
              )}
            </div>
            {state.pending?.kind === "close" && <p className="mt-2 text-[12.5px] text-warn">Closing at the next session&apos;s open.</p>}
            {state.position.note && <p className="mt-3 text-[12.5px] text-muted">Your reason: “{state.position.note}”</p>}
          </section>
        ) : state.pending?.kind === "open" ? (
          <section className="panel p-5" aria-live="polite">
            <h2 className="eyebrow">Order waiting</h2>
            <p className="mt-3 text-[14px] text-fg">
              {state.pending.side === "long" ? "Buy" : "Short"} {state.pending.qty} at the next session&apos;s open
            </p>
            <p className="mt-1 text-[12.5px] text-muted">
              {state.pending.sl != null ? `Stop ${state.pending.sl.toFixed(2)}` : "No stop"} · {state.pending.tp != null ? `Target ${state.pending.tp.toFixed(2)}` : "No target"}
            </p>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={step} className="inline-flex h-9 items-center gap-1 rounded-full bg-accent px-4 text-[13px] font-medium text-accent-ink hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]">
                Next session <ChevronRight className="size-4" aria-hidden />
              </button>
              <button type="button" onClick={() => dispatch({ type: "cancel" })} className="inline-flex h-9 items-center rounded-full px-3 text-[13px] text-muted hover:text-fg">
                Cancel order
              </button>
            </div>
          </section>
        ) : (
          <section aria-labelledby="ticket-title" className="panel p-5">
            <h2 id="ticket-title" className="eyebrow">
              Order ticket
            </h2>
            <div role="radiogroup" aria-label="Order side" className="mt-3 grid grid-cols-2 rounded-full border border-line bg-ink/[0.03] p-0.5">
              {(["long", "short"] as Side[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={side === s}
                  onClick={() => setSide(s)}
                  className={cn(
                    "h-9 rounded-full text-[13.5px]",
                    side === s ? (s === "long" ? "bg-buy font-medium text-white dark:text-bg-deep" : "bg-sell font-medium text-white dark:text-bg-deep") : "text-muted hover:text-fg",
                  )}
                >
                  {s === "long" ? "Buy" : "Short sell"}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[12.5px] text-muted">
              Last close <span className="mono text-fg">{last.c.toFixed(2)}</span> · fills at the next session&apos;s open
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <PriceInput id="t-sl" label="Stop-loss" value={sl} onChange={setSl} placeholder={tick(side === "long" ? last.c * 0.97 : last.c * 1.03).toFixed(2)} />
              <PriceInput id="t-tp" label="Target (optional)" value={tp} onChange={setTp} placeholder={tick(side === "long" ? last.c * 1.06 : last.c * 0.94).toFixed(2)} />
            </div>
            <div className="mt-3 grid grid-cols-[1fr_auto] items-end gap-3">
              <label htmlFor="t-qty" className="block text-[12.5px] text-muted">
                Quantity
                <input
                  id="t-qty"
                  inputMode="numeric"
                  value={qty}
                  onChange={(e) => setQty(e.target.value.replace(/[^\d]/g, ""))}
                  className="mono mt-1 h-10 w-full rounded-xl border border-line-strong bg-ink/[0.03] px-3 text-[14px] text-fg"
                />
              </label>
              <label htmlFor="t-risk" className="block text-[12.5px] text-muted">
                Risk %
                <input
                  id="t-risk"
                  inputMode="decimal"
                  value={riskPct}
                  onChange={(e) => setRiskPct(e.target.value.replace(/[^\d.]/g, ""))}
                  className="mono mt-1 h-10 w-20 rounded-xl border border-line-strong bg-ink/[0.03] px-3 text-[14px] text-fg"
                />
              </label>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-ink/[0.03] px-3 py-2 text-[12.5px]">
              {order.sl != null && suggested > 0 ? (
                <>
                  <span className="text-muted">
                    Risk-based size: <span className="mono text-fg">{suggested}</span> (≈ {money(suggested * Math.abs(last.c - order.sl))} at risk)
                  </span>
                  <button type="button" onClick={() => setQty(String(suggested))} className="text-brand hover:underline">
                    Use
                  </button>
                </>
              ) : (
                <span className="text-muted">Set a stop-loss to see a size that risks {riskPct || 0}% of equity.</span>
              )}
            </div>
            <label htmlFor="t-note" className="mt-3 block text-[12.5px] text-muted">
              Why this trade? <span className="text-muted">(goes in your journal)</span>
              <textarea
                id="t-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={280}
                rows={2}
                placeholder="e.g. Pullback to the 20-day average in an uptrend"
                className="mt-1 w-full rounded-xl border border-line-strong bg-ink/[0.03] px-3 py-2 text-[13.5px] text-fg"
              />
            </label>
            <Errors list={errors} />
            <button
              type="button"
              onClick={place}
              className={cn(
                "mt-3 inline-flex h-11 w-full items-center justify-center rounded-full text-[14px] font-medium",
                side === "long" ? "bg-buy text-white hover:opacity-90 dark:text-bg-deep" : "bg-sell text-white hover:opacity-90 dark:text-bg-deep",
              )}
            >
              Place {side === "long" ? "buy" : "short"} order
            </button>
          </section>
        )}

        <p className="flex gap-2 rounded-2xl border border-line px-4 py-3 text-[12px] leading-relaxed text-muted">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          Simulated prices and virtual money for practice. No real orders, no broker, no charges modelled. Results here don&apos;t predict real results.
        </p>
      </div>

      {/* ─── Results + journal ─── */}
      <section aria-labelledby="results-title" className="panel p-5 md:p-6 xl:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="results-title" className="text-[18px] tracking-[-0.02em] text-fg">
            Results &amp; journal
          </h2>
          <button
            type="button"
            onClick={downloadJournal}
            disabled={!state.trades.length}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-4 text-[13px] text-fg hover:border-ink/25 disabled:opacity-40"
          >
            <Download className="size-4" aria-hidden /> Download journal (CSV)
          </button>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="Trades" value={String(st.trades)} boxed />
            <Stat label="Win rate" value={st.winRate == null ? "—" : `${Math.round(st.winRate * 100)}%`} boxed />
            <Stat label="Average R" value={st.avgR == null ? "—" : `${st.avgR > 0 ? "+" : ""}${st.avgR.toFixed(2)}R`} boxed />
            <Stat label="Closed P&L" value={signed(st.totalPnl)} tone={st.totalPnl > 0 ? "up" : st.totalPnl < 0 ? "down" : undefined} boxed />
            <Stat label="Max drawdown" value={`${st.maxDrawdownPct.toFixed(2)}%`} boxed />
            <Stat label="Best / worst" value={st.best == null ? "—" : `${signed(st.best)} / ${signed(st.worst ?? 0)}`} boxed />
          </dl>
          <EquityCurve values={[...state.equity.slice(0, -1), equity]} start={state.startCash} />
        </div>
        {state.trades.length === 0 ? (
          <p className="mt-6 text-[14px] text-muted">No closed trades yet. Place an order, step through the sessions and watch how your stop and target behave.</p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <caption className="sr-only">Trade journal</caption>
              <thead className="text-[11px] uppercase tracking-[0.12em] text-muted">
                <tr className="border-b border-line">
                  <th className="py-2 pr-3 font-normal">#</th>
                  <th className="py-2 pr-3 font-normal">Side</th>
                  <th className="py-2 pr-3 text-right font-normal">Qty</th>
                  <th className="py-2 pr-3 font-normal">Entry</th>
                  <th className="py-2 pr-3 font-normal">Exit</th>
                  <th className="py-2 pr-3 text-right font-normal">P&amp;L</th>
                  <th className="py-2 pr-3 text-right font-normal">R</th>
                  <th className="py-2 pr-3 font-normal">Exit reason</th>
                  <th className="py-2 font-normal">Note</th>
                </tr>
              </thead>
              <tbody>
                {[...state.trades].reverse().map((t) => (
                  <tr key={t.id} className="border-b border-line/60">
                    <td className="mono py-2 pr-3 text-muted">{t.id}</td>
                    <td className="py-2 pr-3">{t.side === "long" ? "Long" : "Short"}</td>
                    <td className="mono py-2 pr-3 text-right">{t.qty}</td>
                    <td className="mono py-2 pr-3">
                      {t.entry.toFixed(2)} <span className="text-muted">S{t.entryIndex + 1}</span>
                    </td>
                    <td className="mono py-2 pr-3">
                      {t.exit.toFixed(2)} <span className="text-muted">S{t.exitIndex + 1}</span>
                    </td>
                    <td className={cn("mono py-2 pr-3 text-right", t.pnl >= 0 ? "text-brand" : "text-danger")}>{signed(t.pnl)}</td>
                    <td className="mono py-2 pr-3 text-right">{t.r == null ? "—" : `${t.r > 0 ? "+" : ""}${t.r.toFixed(2)}`}</td>
                    <td className="py-2 pr-3 capitalize text-muted">{t.reason === "end" ? "Session end" : t.reason}</td>
                    <td className="max-w-[260px] py-2 text-muted">{t.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, tone, boxed }: { label: string; value: string; tone?: "up" | "down"; boxed?: boolean }) {
  return (
    <div className={cn(boxed && "rounded-xl border border-line bg-card px-3 py-2.5")}>
      <dt className="text-[11.5px] text-muted">{label}</dt>
      <dd className={cn("mono mt-0.5 text-[15px] tabular-nums text-fg", tone === "up" && "text-brand", tone === "down" && "text-danger")}>{value}</dd>
    </div>
  );
}

function PriceInput({ id, label, value, onChange, placeholder }: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label htmlFor={id} className="block text-[12.5px] text-muted">
      {label}
      <input
        id={id}
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
        className="mono mt-1 h-10 w-full rounded-xl border border-line-strong bg-ink/[0.03] px-3 text-[14px] text-fg placeholder:text-muted/50"
      />
    </label>
  );
}

function Errors({ list }: { list: string[] }) {
  if (!list.length) return null;
  return (
    <ul role="alert" className="mt-3 space-y-1 text-[12.5px] text-danger">
      {list.map((e) => (
        <li key={e}>{e}</li>
      ))}
    </ul>
  );
}

function EquityCurve({ values, start }: { values: number[]; start: number }) {
  const w = 600;
  const h = 150;
  const lo = Math.min(start, ...values);
  const hi = Math.max(start, ...values);
  const span = hi - lo || 1;
  const pts = values.map((v, i) => `${(values.length > 1 ? (i / (values.length - 1)) * w : 0).toFixed(1)},${(h - 8 - ((v - lo) / span) * (h - 16)).toFixed(1)}`);
  const baseY = h - 8 - ((start - lo) / span) * (h - 16);
  const lastV = values.at(-1) ?? start;
  return (
    <figure className="rounded-xl border border-line bg-card p-3">
      <figcaption className="flex justify-between text-[11.5px] text-muted">
        <span>Equity curve</span>
        <span className="mono">{inr.format(lastV)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-2 h-[120px] w-full" preserveAspectRatio="none" role="img" aria-label={`Equity from ${inr.format(start)} to ${inr.format(lastV)}`}>
        <line x1="0" x2={w} y1={baseY} y2={baseY} stroke="color-mix(in srgb, var(--fg) 20%, transparent)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        {values.length > 1 && <polyline points={pts.join(" ")} fill="none" stroke={lastV >= start ? "var(--profit)" : "var(--loss)"} strokeWidth="2" vectorEffect="non-scaling-stroke" />}
      </svg>
    </figure>
  );
}
