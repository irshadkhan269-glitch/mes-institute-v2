import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { AdminPageHeader, EmptyState, Kpi, Panel, StatusBadge } from "@/components/admin/ui";
import { can, requireStaff } from "@/lib/auth";
import { getStaffDirectory } from "@/lib/admin/context";
import { humanize, requestNow } from "@/lib/admin/format";
import { param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatPaise } from "@/lib/utils";

export const metadata = { title: "Overview" };

type Overview = {
  students: number;
  students_7d: number;
  courses_published: number;
  courses_draft: number;
  active_access: number;
  enrolments_pending: number;
  enquiries_new: number;
  enquiries_7d: number;
  upcoming_sessions: number;
  orders_paid: number;
  revenue_paise: number;
  certificates: number;
  eligibility_pending: number;
};

export default async function AdminOverviewPage(props: PageProps<"/admin">) {
  const sp = (await props.searchParams) as SP;
  const access = await requireStaff();
  const denied = param(sp, "denied");

  if (!can(access, "overview.view")) {
    return (
      <>
        <AdminPageHeader title="Admin" description="Your account is active, but no admin modules are assigned to your role yet." />
        <Alert tone="info" title="Ask a Super Admin to grant permissions">
          Permissions are managed in Settings → Roles &amp; permissions.
        </Alert>
      </>
    );
  }

  const supabase = await createClient();
  const nowMs = requestNow();
  const now = new Date(nowMs).toISOString();
  const week = new Date(nowMs + 7 * 864e5).toISOString();

  const [overviewRes, leadsRes, enrolRes, sessionsRes, auditRes, staff] = await Promise.all([
    supabase.rpc("admin_overview"),
    can(access, "enquiries.view")
      ? supabase.from("leads").select("id, reference, full_name, interest, channel, status, created_at").order("created_at", { ascending: false }).limit(6)
      : Promise.resolve({ data: null }),
    can(access, "enrolments.manage")
      ? supabase
          .from("enrolments")
          .select("id, status, created_at, students(full_name, email), cohorts(name)")
          .in("status", ["requested", "awaiting_payment"])
          .order("created_at", { ascending: false })
          .limit(6)
      : Promise.resolve({ data: null }),
    supabase
      .from("cohort_sessions")
      .select("id, title, starts_at, duration_minutes, cohorts(name)")
      .gte("starts_at", now)
      .lte("starts_at", week)
      .order("starts_at")
      .limit(6),
    can(access, "audit.view")
      ? supabase.from("audit_logs").select("id, action, entity, entity_id, actor_id, created_at").order("created_at", { ascending: false }).limit(8)
      : Promise.resolve({ data: null }),
    getStaffDirectory(),
  ]);

  const o = (overviewRes.data ?? null) as Overview | null;
  const staffName = new Map(staff.map((s) => [s.id, s.full_name || "Staff"]));

  return (
    <>
      <AdminPageHeader title="Overview" description="Live numbers from the MES Institute database. Nothing here is estimated." />

      {denied && (
        <Alert tone="warn" className="mb-6" title="Access restricted">
          Your role doesn&apos;t include “{humanize(denied)}”. Ask a Super Admin if you need it.
        </Alert>
      )}

      {o ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          <Kpi label="Students" value={o.students} hint={`${o.students_7d} joined in the last 7 days`} href={can(access, "students.view") ? "/admin/students" : undefined} />
          <Kpi label="Active course access" value={o.active_access} hint="Current entitlements" />
          <Kpi label="Enrolments pending" value={o.enrolments_pending} hint={`${o.eligibility_pending} eligibility reviews`} href={can(access, "enrolments.manage") ? "/admin/enrolments" : undefined} />
          <Kpi label="New enquiries" value={o.enquiries_new} hint={`${o.enquiries_7d} in the last 7 days`} href={can(access, "enquiries.view") ? "/admin/enquiries?status=new" : undefined} />
          <Kpi label="Courses" value={o.courses_published} hint={`${o.courses_draft} in draft`} href={can(access, "courses.manage") ? "/admin/courses" : undefined} />
          <Kpi label="Live classes (7 days)" value={o.upcoming_sessions} href={can(access, "live_classes.manage") ? "/admin/live-classes" : undefined} />
          <Kpi label="Paid orders" value={o.orders_paid} hint={o.orders_paid ? `${formatPaise(o.revenue_paise)} collected` : "No online payments yet"} href={can(access, "payments.view") ? "/admin/payments" : undefined} />
          <Kpi label="Certificates issued" value={o.certificates} href={can(access, "certificates.manage") ? "/admin/certificates" : undefined} />
        </div>
      ) : (
        <Alert tone="danger" title="Could not load the overview">
          The database did not return overview numbers. Check your connection and permissions.
        </Alert>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {leadsRes.data && (
          <Panel title="Recent enquiries" actions={<Link href="/admin/enquiries" className="text-[12.5px] text-brand hover:underline">All enquiries</Link>} bodyClassName="p-0">
            {leadsRes.data.length ? (
              <ul className="divide-y divide-line">
                {leadsRes.data.map((l) => (
                  <li key={l.id}>
                    <Link href={`/admin/enquiries/${l.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-ink/[0.02]">
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] text-fg">{l.full_name}</span>
                        <span className="block text-[12px] text-muted">
                          {humanize(l.interest)} · {humanize(l.channel)} · {formatDateTime(l.created_at)}
                        </span>
                      </span>
                      <StatusBadge status={l.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-5">
                <EmptyState title="No enquiries yet" />
              </div>
            )}
          </Panel>
        )}

        {enrolRes.data && (
          <Panel title="Pending enrolment requests" actions={<Link href="/admin/enrolments" className="text-[12.5px] text-brand hover:underline">Review</Link>} bodyClassName="p-0">
            {enrolRes.data.length ? (
              <ul className="divide-y divide-line">
                {enrolRes.data.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] text-fg">{e.students?.full_name || e.students?.email || "Student"}</span>
                      <span className="block text-[12px] text-muted">
                        {e.cohorts?.name} · {formatDateTime(e.created_at)}
                      </span>
                    </span>
                    <StatusBadge status={e.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-5">
                <EmptyState title="Nothing waiting" description="New seat requests will appear here." />
              </div>
            )}
          </Panel>
        )}

        <Panel title="Live classes in the next 7 days" bodyClassName="p-0">
          {sessionsRes.data?.length ? (
            <ul className="divide-y divide-line">
              {sessionsRes.data.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] text-fg">{s.title}</span>
                    <span className="block text-[12px] text-muted">
                      {s.cohorts?.name} · {s.duration_minutes} min
                    </span>
                  </span>
                  <span className="mono shrink-0 text-[12px] text-fg/80">{formatDateTime(s.starts_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <EmptyState title="No live classes scheduled this week" />
            </div>
          )}
        </Panel>

        {auditRes.data && (
          <Panel title="Recent activity" actions={<Link href="/admin/audit" className="text-[12.5px] text-brand hover:underline">Audit log</Link>} bodyClassName="p-0">
            {auditRes.data.length ? (
              <ul className="divide-y divide-line">
                {auditRes.data.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13px]">
                    <span className="min-w-0 truncate">
                      <span className="text-fg">{a.actor_id ? staffName.get(a.actor_id) ?? "User" : "System"}</span>{" "}
                      <span className="text-muted">
                        {a.action} · {humanize(a.entity)}
                      </span>
                    </span>
                    <span className="mono shrink-0 text-[11.5px] text-muted">{formatDateTime(a.created_at)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-5">
                <EmptyState title="No audit events yet" />
              </div>
            )}
          </Panel>
        )}
      </div>
    </>
  );
}
