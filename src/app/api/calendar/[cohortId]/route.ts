import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildIcs } from "@/lib/integrations/calendar/ics";
import { normaliseJoinUrl } from "@/lib/integrations/live/provider";

/** ICS export of a batch's classes for an enrolled student (RLS limits sessions to their batches). */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/calendar/[cohortId]">) {
  const { cohortId } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(cohortId)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: enrolment } = await supabase
    .from("enrolments")
    .select("id, status, cohorts(id, name)")
    .eq("student_id", auth.user.id)
    .eq("cohort_id", cohortId)
    .in("status", ["active", "completed"])
    .maybeSingle();
  if (!enrolment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const cohortName = (enrolment.cohorts as { name: string } | null)?.name ?? "MES Institute batch";

  const { data: sessions } = await supabase
    .from("cohort_sessions")
    .select("id, title, starts_at, duration_minutes, join_url, location, notes")
    .eq("cohort_id", cohortId)
    .order("starts_at");

  const ics = buildIcs(
    `MES Institute · ${cohortName}`,
    (sessions ?? []).map((s) => {
      const link = normaliseJoinUrl(s.join_url);
      return {
        uid: `${s.id}@mesinstitute.com`,
        title: `${s.title} · MES Institute`,
        start: new Date(s.starts_at),
        durationMinutes: s.duration_minutes,
        description: [s.notes, link ? `Join: ${link.url}` : null, "Education only — not investment advice."].filter(Boolean).join("\n"),
        location: s.location ?? (link ? "Online" : undefined),
        url: link?.url,
      };
    }),
  );
  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="mes-${cohortId.slice(0, 8)}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
