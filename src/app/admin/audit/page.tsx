import { AdminPageHeader, EmptyState, FilterBar, FilterSelect, Pagination, Table, Td, Th, Tr } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { getStaffDirectory } from "@/lib/admin/context";
import { humanize } from "@/lib/admin/format";
import { oneOf, paging, param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Audit Log" };

const ENTITIES = [
  "courses",
  "course_pricing",
  "course_eligibility_rules",
  "course_access",
  "enrolments",
  "eligibility_requests",
  "orders",
  "payments",
  "refunds",
  "certificates",
  "assessments",
  "role_permissions",
  "user_roles",
  "feature_flags",
] as const;

export default async function AuditPage(props: PageProps<"/admin/audit">) {
  await requireStaff("audit.view");
  const sp = (await props.searchParams) as SP;
  const entity = oneOf(sp, "entity", ENTITIES);
  const action = oneOf(sp, "action", ["insert", "update", "delete"] as const);
  const actor = param(sp, "actor");
  const { page, pageSize, from, to } = paging(sp, 50);
  const supabase = await createClient();
  let q = supabase.from("audit_logs").select("id, actor_id, action, entity, entity_id, meta, created_at", { count: "exact" }).order("created_at", { ascending: false }).range(from, to);
  if (entity) q = q.eq("entity", entity);
  if (action) q = q.eq("action", action);
  if (actor === "system") q = q.is("actor_id", null);
  else if (actor && /^[0-9a-f-]{36}$/i.test(actor)) q = q.eq("actor_id", actor);
  const [{ data, count, error }, staff] = await Promise.all([q, getStaffDirectory()]);
  const staffName = new Map(staff.map((s) => [s.id, s.full_name || "Staff"]));

  return (
    <>
      <AdminPageHeader title="Audit Log" description="Append-only record of changes to courses, access, enrolments, payments, certificates, permissions and settings. Written by database triggers; it can't be edited." />
      <FilterBar action="/admin/audit" resetHref="/admin/audit">
        <FilterSelect name="entity" label="Record type" value={entity} options={ENTITIES.map((e) => ({ value: e, label: humanize(e) }))} />
        <FilterSelect name="action" label="Action" value={action} options={["insert", "update", "delete"].map((a) => ({ value: a, label: humanize(a) }))} />
        <FilterSelect name="actor" label="Actor" value={actor} options={[{ value: "system", label: "System / student" }, ...staff.map((s) => ({ value: s.id, label: s.full_name || "Staff" }))]} />
      </FilterBar>
      {error ? (
        <EmptyState title="Could not load the audit log" />
      ) : !data?.length ? (
        <EmptyState title="No audit events match" />
      ) : (
        <>
          <Table caption="Audit log">
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Actor</Th>
                <Th>Action</Th>
                <Th>Record</Th>
                <Th>Changed fields</Th>
              </tr>
            </thead>
            <tbody>
              {data.map((a) => {
                const changed = ((a.meta as { changed?: string[] } | null)?.changed ?? []).join(", ");
                return (
                  <Tr key={a.id}>
                    <Td className="mono whitespace-nowrap text-[12px] text-muted">{formatDateTime(a.created_at)}</Td>
                    <Td>{a.actor_id ? staffName.get(a.actor_id) ?? <span className="text-muted">Student / non-staff user</span> : <span className="text-muted">System</span>}</Td>
                    <Td className="capitalize">{a.action}</Td>
                    <Td>
                      {humanize(a.entity)}
                      <span className="mono block text-[11px] text-muted">{a.entity_id}</span>
                    </Td>
                    <Td className="text-[12.5px] text-muted">{changed || "—"}</Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
          <Pagination base="/admin/audit" sp={sp} page={page} pageSize={pageSize} total={count} />
        </>
      )}
    </>
  );
}
