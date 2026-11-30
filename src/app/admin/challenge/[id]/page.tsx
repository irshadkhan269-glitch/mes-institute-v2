import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, DetailList, EmptyState, Kpi, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime } from "@/lib/utils";
import { formatInr, formatR, formatRR, num, summarise, type ChallengeRules } from "@/lib/challenge";
import { asEntryLike, EntryList } from "@/components/challenge/EntryList";

export const metadata = { title: "Challenge log" };

export default async function ChallengeLogPage(props: PageProps<"/admin/challenge/[id]">) {
  await requireStaff("students.view");
  const { id } = await props.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: c } = await supabase
    .from("trading_challenges")
    .select("*, students(id, full_name, email, mobile), courses(id, title, challenge_days, challenge_max_risk_pct, challenge_min_rr, certificate_requires_challenge)")
    .eq("id", id)
    .maybeSingle();
  if (!c) notFound();
  const { data: entryRows } = await supabase.from("challenge_entries").select("*").eq("challenge_id", id).order("day_no", { ascending: false });
  const entries = entryRows ?? [];
  const rules: ChallengeRules = { days: c.courses?.challenge_days ?? 30, maxRiskPct: num(c.courses?.challenge_max_risk_pct), minRR: num(c.courses?.challenge_min_rr) };
  const capital = num(c.capital_inr);
  const s = summarise(entries.map(asEntryLike), rules, capital);
  const name = c.students?.full_name || c.students?.email || "Student";

  return (
    <>
      <AdminPageHeader
        title={`${name}: challenge log`}
        description={`${c.courses?.title ?? "Course"} · self-reported by the student. Trades happen in the student's own broker account.`}
        back={{ href: "/admin/challenge", label: "Challenge Logs" }}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Days logged" value={`${s.daysLogged}/${rules.days}`} hint={c.completed_at ? `Completed ${formatDate(c.completed_at)}` : "In progress"} />
        <Kpi label="Rules kept" value={s.adherencePct != null ? `${s.adherencePct}%` : "—"} hint={`${s.reviewed} reviewed · ${s.awaitingReview} awaiting`} />
        <Kpi label="Trades / no-trade days" value={`${s.trades} / ${s.noTradeDays}`} hint={`${s.wins} won · ${s.losses} lost`} />
        <Kpi label="Average result" value={s.avgR != null ? formatR(s.avgR) : "—"} hint={s.closedTrades ? `Total ${formatR(s.totalR)} · ${formatInr(s.totalPnlInr, true)} before charges` : "No closed trades yet"} />
      </div>
      <Panel title="Challenge" className="mb-6">
        <DetailList
          items={[
            { label: "Student", value: c.students ? <Link href={`/admin/students/${c.students.id}`} className="text-fg hover:text-brand">{name}</Link> : name },
            { label: "Started", value: formatDate(c.started_on + "T12:00:00+05:30") },
            { label: "Challenge capital", value: capital ? formatInr(capital) : "Not set (risk % not checked)" },
            { label: "Rules", value: [rules.maxRiskPct != null ? `Risk ≤ ${rules.maxRiskPct}%` : null, rules.minRR != null ? `Reward-to-risk ≥ ${formatRR(rules.minRR)}` : null].filter(Boolean).join(" · ") || "—" },
            { label: "Counts toward certificate", value: c.courses?.certificate_requires_challenge ? "Yes" : "No" },
            { label: "Last updated", value: formatDateTime(c.updated_at) },
          ]}
        />
      </Panel>
      {entries.length ? <EntryList entries={entries} rules={rules} capital={capital} /> : <EmptyState title="No days logged yet" />}
    </>
  );
}
