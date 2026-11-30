import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Target } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getFeatureFlags } from "@/lib/data/catalogue";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AcademyHeader, EmptyState, ProgressBar, SectionTitle, Stat } from "@/components/academy/ui";
import { DeleteEntryButton, LogDayForm, ReviewForm, StartChallengeForm } from "@/components/academy/ChallengeForms";
import { asEntryLike, EntryList } from "@/components/challenge/EntryList";
import { formatR, formatRR, istToday, num, summarise, type ChallengeRules, type Outcome } from "@/lib/challenge";
import { getMyCourseIds } from "../_lib/data";

export const metadata: Metadata = { title: "Challenge" };

function ruleList(rules: ChallengeRules) {
  return [
    "Plan before you trade: log the instrument, direction, entry, stop-loss, target and quantity before you enter.",
    "Every trade has a stop-loss and a target decided before entry. Never widen a stop-loss; you may tighten it.",
    rules.maxRiskPct != null ? `Risk at most ${rules.maxRiskPct}% of your challenge capital on any trade.` : null,
    rules.minRR != null ? `Plan a reward-to-risk of at least ${formatRR(rules.minRR)}: the target at least ${rules.minRR}× as far from your entry as the stop-loss.` : null,
    "Cash equity segment only: no futures and options, no margin or leverage.",
    "At most one new trade per day.",
    "Review every trade the same day: the outcome, whether you followed the plan, and one lesson.",
    "Only trade with money you can afford to lose.",
  ].filter(Boolean) as string[];
}

export default async function ChallengePage(props: PageProps<"/academy/challenge">) {
  const access = await requireStudent("/academy/challenge");
  const sp = await props.searchParams;
  const wanted = typeof sp.course === "string" ? sp.course : null;
  const supabase = await createClient();
  const [flags, { ids }] = await Promise.all([getFeatureFlags(), getMyCourseIds(supabase, access.userId)]);

  const header = (
    <AcademyHeader
      eyebrow="30-day SL & Target challenge"
      title="Challenge log"
      lede="Trade in your own broker account, log each plan before you enter, and review it the same day. Completion is about following the rules, not about profit."
    />
  );

  if (flags["module.challenge"] === false) {
    return (
      <div className="space-y-10">
        {header}
        <EmptyState icon={<Target className="size-5" aria-hidden />} title="The challenge log is unavailable right now">Please check back later.</EmptyState>
      </div>
    );
  }

  const { data: courses } = ids.length
    ? await supabase.from("courses").select("id, slug, title, challenge_days, challenge_max_risk_pct, challenge_min_rr, certificate_requires_challenge").in("id", ids).not("challenge_days", "is", null).order("is_flagship", { ascending: false }).order("sort_order")
    : { data: [] };

  if (!courses?.length) {
    const { data: offered } = await supabase.from("courses").select("slug, title").eq("status", "published").not("challenge_days", "is", null).order("is_flagship", { ascending: false }).limit(1).maybeSingle();
    return (
      <div className="space-y-10">
        {header}
        <EmptyState
          icon={<Target className="size-5" aria-hidden />}
          title="No challenge on your courses yet"
          action={offered ? <Button asChild variant="secondary"><Link href={`/courses/${offered.slug}`}>About the {offered.title}</Link></Button> : undefined}
        >
          The challenge log opens once you have access to a course that includes the trading challenge.
        </EmptyState>
      </div>
    );
  }

  const course = courses.find((c) => c.slug === wanted) ?? courses[0];
  const rules: ChallengeRules = { days: course.challenge_days!, maxRiskPct: num(course.challenge_max_risk_pct), minRR: num(course.challenge_min_rr) };
  const { data: challenge } = await supabase.from("trading_challenges").select("*").eq("student_id", access.userId).eq("course_id", course.id).maybeSingle();
  const { data: entryRows } = challenge
    ? await supabase.from("challenge_entries").select("*").eq("challenge_id", challenge.id).order("day_no", { ascending: false })
    : { data: [] };
  const entries = entryRows ?? [];
  const capital = num(challenge?.capital_inr);
  const s = summarise(entries.map(asEntryLike), rules, capital);
  const today = istToday();
  const todays = entries.find((e) => e.trade_date === today) ?? null;
  const complete = s.daysLogged >= rules.days;
  const awaiting = entries.filter((e) => !e.reviewed_at);
  const reviewedOrToday = entries.filter((e) => e.reviewed_at);

  return (
    <div className="space-y-10">
      {header}

      {courses.length > 1 && (
        <nav aria-label="Courses" className="flex flex-wrap gap-2">
          {courses.map((c) => (
            <Link key={c.id} href={`/academy/challenge?course=${c.slug}`} aria-current={c.id === course.id ? "page" : undefined} className={c.id === course.id ? "rounded-full border border-accent/50 bg-accent/10 px-3.5 py-1.5 text-[13px] text-fg" : "rounded-full border border-line-strong px-3.5 py-1.5 text-[13px] text-muted hover:text-fg"}>
              {c.title}
            </Link>
          ))}
        </nav>
      )}

      <Alert tone="warn">
        You trade with your own money in your own broker account. MES Institute does not place trades, manage accounts or give trade calls, and this log never connects to your broker. Losses are a normal part of trading: only use money you can afford to lose.
      </Alert>

      {challenge && (
        <section aria-label="Progress" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5">
            <p className="eyebrow">Days logged</p>
            <p className="mt-3 font-display text-[30px] leading-none tracking-[-0.03em] text-fg">
              {s.daysLogged}<span className="text-[18px] text-muted"> / {rules.days}</span>
            </p>
            <ProgressBar value={s.percent} label="Challenge progress" className="mt-4" />
          </div>
          <Stat label="Rules kept" value={s.adherencePct != null ? `${s.adherencePct}%` : "—"} hint={s.reviewed ? `${s.reviewed} reviewed day${s.reviewed === 1 ? "" : "s"}` : "Shown after your first review"} />
          <Stat label="Trades / no-trade days" value={`${s.trades} / ${s.noTradeDays}`} hint={s.awaitingReview ? `${s.awaitingReview} awaiting review` : undefined} />
          <Stat label="Average result" value={s.avgR != null ? formatR(s.avgR) : "—"} hint={s.closedTrades ? `Over ${s.closedTrades} closed trade${s.closedTrades === 1 ? "" : "s"}, before charges` : "In R: profit or loss ÷ planned risk"} />
        </section>
      )}

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="today">
          <SectionTitle title={!challenge ? "Start the challenge" : complete ? "Challenge complete" : todays ? "Today" : `Log day ${s.daysLogged + 1}`} />
          <div className="panel p-5 md:p-6" id="today">
            {!challenge ? (
              <StartChallengeForm courseId={course.id} capital={null} started={false} maxRiskPct={rules.maxRiskPct} />
            ) : complete ? (
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
                <div className="space-y-2 text-[14.5px] leading-relaxed">
                  <p className="text-fg">You&apos;ve logged all {rules.days} days of the challenge.</p>
                  <p className="text-muted">
                    {awaiting.length ? "Review any remaining days below, then read back through your log: which rules were hardest to keep, and why?" : "Read back through your log: which rules were hardest to keep, and why? Module 8 walks you through an honest review."}
                  </p>
                  {course.certificate_requires_challenge && <p className="text-muted">Your completed log counts toward your certificate.</p>}
                </div>
              </div>
            ) : todays ? (
              <div className="space-y-2 text-[14.5px] leading-relaxed">
                <p className="text-fg">Day {todays.day_no} is logged for today.</p>
                <p className="text-muted">{todays.reviewed_at ? "Reviewed. See you on your next trading day." : "Record the outcome and your review below once the trade is closed."}</p>
              </div>
            ) : (
              <LogDayForm courseId={course.id} dayNo={s.daysLogged + 1} rules={rules} capital={capital} />
            )}
          </div>
        </section>

        <section aria-labelledby="rules-title">
          <SectionTitle title="The rules" />
          <div className="panel p-5 md:p-6">
            <h3 id="rules-title" className="sr-only">Challenge rules</h3>
            <ol className="list-decimal space-y-2.5 pl-5 text-[14px] leading-relaxed text-fg/90 marker:text-muted">
              {ruleList(rules).map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ol>
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              Logged {rules.days} days completes the challenge. A no-trade day with a reason counts as a day.
              {course.certificate_requires_challenge ? " A completed log is part of the certificate criteria." : ""} Lessons in Module 1 explain each rule.
            </p>
            {challenge && s.daysLogged === 0 && (
              <div className="mt-5 border-t border-line pt-5">
                <StartChallengeForm courseId={course.id} capital={capital} started maxRiskPct={rules.maxRiskPct} />
              </div>
            )}
            {challenge && s.daysLogged > 0 && (
              <p className="mt-4 text-[13px] text-muted">Challenge capital: {capital ? `₹${capital.toLocaleString("en-IN")}` : "not set (risk % can't be checked)"}.</p>
            )}
          </div>
        </section>
      </div>

      {awaiting.length > 0 && (
        <section aria-labelledby="awaiting">
          <SectionTitle title="Awaiting review" />
          <h3 id="awaiting" className="sr-only">Days awaiting review</h3>
          <EntryList
            entries={awaiting}
            rules={rules}
            capital={capital}
            actions={(e) => (
              <div className="space-y-4">
                <ReviewForm entryId={e.id} kind={e.kind} initial={{ outcome: e.outcome as Outcome | null, exit: num(e.exit_price), followed: e.followed_plan, review: e.review_note }} />
                {e.trade_date === today && e.day_no === s.daysLogged && <DeleteEntryButton entryId={e.id} />}
              </div>
            )}
          />
        </section>
      )}

      {reviewedOrToday.length > 0 && (
        <section aria-labelledby="history">
          <SectionTitle title="Your log" />
          <h3 id="history" className="sr-only">Reviewed days</h3>
          <EntryList entries={reviewedOrToday} rules={rules} capital={capital} />
        </section>
      )}
    </div>
  );
}
