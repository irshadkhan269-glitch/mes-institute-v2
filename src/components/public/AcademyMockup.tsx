import { Award, CalendarDays, CheckCircle2, ClipboardCheck, PlayCircle } from "lucide-react";

/**
 * In-page product mockup of the Student Academy. Illustrative UI only — the names, progress and
 * dates are sample states, labelled as such.
 */
export function AcademyMockup() {
  const progress = 42;
  const ring = 2 * Math.PI * 34;
  return (
    <figure className="relative">
      <div className="glass overflow-hidden rounded-[28px] shadow-[0_40px_120px_-40px_hsl(var(--shadow-color)/calc(0.9*var(--shadow-k)))]">
        {/* window chrome */}
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <div className="flex gap-1.5" aria-hidden>
            <span className="size-2.5 rounded-full bg-ink/15" />
            <span className="size-2.5 rounded-full bg-ink/15" />
            <span className="size-2.5 rounded-full bg-ink/15" />
          </div>
          <p className="mono text-[10.5px] uppercase tracking-[0.16em] text-muted">mesinstitute.com/academy</p>
          <span className="w-10" />
        </div>

        <div className="grid gap-4 p-4 md:grid-cols-[1.35fr_1fr] md:p-6">
          {/* continue learning */}
          <div className="rounded-2xl border border-line bg-bg-deep/70 p-5">
            <p className="eyebrow">Continue learning</p>
            <div className="mt-4 flex items-center gap-5">
              <svg viewBox="0 0 80 80" className="size-20 shrink-0 -rotate-90" aria-hidden>
                <circle cx="40" cy="40" r="34" fill="none" stroke="color-mix(in srgb, var(--fg) 8%, transparent)" strokeWidth="7" />
                <circle cx="40" cy="40" r="34" fill="none" stroke="var(--brand)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(ring * progress) / 100} ${ring}`} />
              </svg>
              <div className="min-w-0">
                <p className="truncate font-display text-[18px] tracking-[-0.02em]">30-Day Practical Bootcamp</p>
                <p className="mt-1 text-[13px] text-muted">Module 04 · Technical Analysis</p>
                <p className="mono mt-2 text-[12px] text-brand">{progress}% complete</p>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-line bg-card/60 p-3">
              <PlayCircle className="size-8 shrink-0 text-brand" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] text-fg">Trend structure &amp; swing points</p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink/10">
                  <div className="h-full w-[58%] rounded-full bg-accent" />
                </div>
              </div>
              <span className="mono text-[11px] text-muted">Resume 12:40</span>
            </div>
          </div>

          {/* upcoming */}
          <div className="rounded-2xl border border-line bg-bg-deep/70 p-5">
            <p className="eyebrow">Upcoming live class</p>
            <div className="mt-4 flex items-start gap-3">
              <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-accent/12 text-brand">
                <CalendarDays className="size-4" aria-hidden />
              </span>
              <div>
                <p className="text-[14.5px] text-fg">Support &amp; resistance workshop</p>
                <p className="mt-1 text-[12.5px] text-muted">Evening batch · 7:00 pm IST</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-accent px-4 py-2.5 text-center text-[13px] font-medium text-accent-ink">Join link opens 15 min before</div>
          </div>

          {/* assessments */}
          <div className="rounded-2xl border border-line bg-bg-deep/70 p-5">
            <p className="eyebrow">Assessments</p>
            <ul className="mt-4 space-y-2.5 text-[13.5px]">
              {[
                ["Candlestick basics", "Passed · 80%", true],
                ["Technical analysis check", "2 attempts left", false],
              ].map(([t, s, ok]) => (
                <li key={String(t)} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-fg/90">
                    {ok ? <CheckCircle2 className="size-4 text-brand" aria-hidden /> : <ClipboardCheck className="size-4 text-muted" aria-hidden />}
                    {t}
                  </span>
                  <span className="mono text-[11px] text-muted">{s}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* certificate */}
          <div className="relative overflow-hidden rounded-2xl border border-accent/30 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_12%,transparent),color-mix(in_srgb,var(--card)_60%,transparent))] p-5">
            <Award className="size-5 text-brand" aria-hidden />
            <p className="mt-3 text-[14.5px] text-fg">Certificate of completion</p>
            <p className="mt-1 text-[12.5px] text-muted">Unlocks at 100% lessons + final assessment</p>
            <p className="mono mt-3 text-[10.5px] tracking-[0.14em] text-brand/80">MES-C-•••••••••</p>
          </div>
        </div>
      </div>
      <figcaption className="mono mt-3 text-center text-[10.5px] uppercase tracking-[0.16em] text-muted">Interface preview · sample learner data</figcaption>
    </figure>
  );
}
