import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { AdminPageHeader, EmptyState, FilterBar, FilterSelect, Pagination, Table, Td, Th, Tr } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { getFlags } from "@/lib/admin/context";
import { oneOf, paging, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { formatR, num, summarise } from "@/lib/challenge";
import { asEntryLike } from "@/components/challenge/EntryList";

export const metadata = { title: "Challenge Logs" };

export default async function ChallengeLogsPage(props: PageProps<"/admin/challenge">) {
  await requireStaff("students.view");
  const sp = (await props.searchParams) as SP;
  const state = oneOf(sp, "state", ["active", "completed"] as const);
  const { page, pageSize, from, to } = paging(sp, 30);
  const supabase = await createClient();
  let query = supabase
    .from("trading_challenges")
    .select("id, started_on, completed_at, capital_inr, students(id, full_name, email), courses(id, title, challenge_days, challenge_max_risk_pct, challenge_min_rr)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);
  if (state === "active") query = query.is("completed_at", null);
  if (state === "completed") query = query.not("completed_at", "is", null);
  const [{ data, count, error }, flags] = await Promise.all([query, getFlags()]);

  const ids = (data ?? []).map((c) => c.id);
  const { data: entries } = ids.length ? await supabase.from("challenge_entries").select("*").in("challenge_id", ids) : { data: [] };

  return (
    <>
      <AdminPageHeader
        title="Challenge Logs"
        description="Students' 30-day SL & Target challenge logs. Trades are placed by students in their own broker accounts; this is their self-reported plan, outcome and review. Use it to coach discipline, never to suggest trades."
      />
      {flags["module.challenge"] === false && <Alert tone="warn" className="mb-4" title="The challenge module is switched off for students" />}
      <FilterBar action="/admin/challenge" resetHref="/admin/challenge">
        <FilterSelect name="state" label="Status" value={state} options={[{ value: "active", label: "In progress" }, { value: "completed", label: "Completed" }]} />
      </FilterBar>
      {error ? (
        <EmptyState title="Could not load challenge logs" />
      ) : !data?.length ? (
        <EmptyState title="No challenges started yet" description="A student's log appears here once they start the challenge from Academy → Challenge." />
      ) : (
        <>
          <Table caption="Challenge logs">
            <thead>
              <tr>
                <Th>Student</Th>
                <Th>Course</Th>
                <Th>Started</Th>
                <Th align="right">Days</Th>
                <Th align="right">Rules kept</Th>
                <Th align="right">Awaiting review</Th>
                <Th align="right">Avg result</Th>
                <Th>Last entry</Th>
              </tr>
            </thead>
            <tbody>
              {data.map((c) => {
                const mine = (entries ?? []).filter((e) => e.challenge_id === c.id);
                const rules = { days: c.courses?.challenge_days ?? 30, maxRiskPct: num(c.courses?.challenge_max_risk_pct), minRR: num(c.courses?.challenge_min_rr) };
                const s = summarise(mine.map(asEntryLike), rules, num(c.capital_inr));
                const last = mine.reduce<string | null>((acc, e) => (!acc || e.trade_date > acc ? e.trade_date : acc), null);
                return (
                  <Tr key={c.id}>
                    <Td>
                      <Link href={`/admin/challenge/${c.id}`} className="text-fg hover:text-brand">
                        {c.students?.full_name || c.students?.email || "Student"}
                      </Link>
                    </Td>
                    <Td className="text-muted">{c.courses?.title}</Td>
                    <Td className="text-muted">{formatDate(c.started_on + "T12:00:00+05:30")}</Td>
                    <Td align="right" className="mono">{s.daysLogged}/{rules.days}</Td>
                    <Td align="right" className="mono">{s.adherencePct != null ? `${s.adherencePct}%` : "—"}</Td>
                    <Td align="right" className="mono">{s.awaitingReview}</Td>
                    <Td align="right" className="mono">{s.avgR != null ? formatR(s.avgR) : "—"}</Td>
                    <Td className="text-muted">{last ? formatDate(last + "T12:00:00+05:30") : "—"}</Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
          <Pagination base="/admin/challenge" sp={sp} page={page} pageSize={pageSize} total={count} />
        </>
      )}
    </>
  );
}
