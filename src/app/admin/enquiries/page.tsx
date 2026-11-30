import Link from "next/link";
import { AdminPageHeader, EmptyState, FilterBar, FilterSearch, FilterSelect, Pagination, StatusBadge, Table, Td, Th, Tr } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { getStaffDirectory } from "@/lib/admin/context";
import { cleanSearch, humanize, requestNow } from "@/lib/admin/format";
import { oneOf, paging, param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Enquiries" };
const STATUSES = ["new", "contacted", "follow_up", "qualified", "enrolled", "not_interested", "invalid"] as const;
const CHANNELS = ["website", "phone", "walk_in", "referral", "social", "other"] as const;

export default async function EnquiriesPage(props: PageProps<"/admin/enquiries">) {
  const access = await requireStaff("enquiries.view");
  const sp = (await props.searchParams) as SP;
  const q = cleanSearch(param(sp, "q"));
  const status = oneOf(sp, "status", STATUSES);
  const channel = oneOf(sp, "channel", CHANNELS);
  const assigned = param(sp, "assigned");
  const due = param(sp, "due") === "1";
  const { page, pageSize, from, to } = paging(sp, 30);

  const supabase = await createClient();
  let query = supabase
    .from("leads")
    .select("id, reference, full_name, mobile, email, interest, channel, status, assigned_to, next_follow_up_at, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,mobile.ilike.%${q}%,reference.ilike.%${q}%`);
  if (status) query = query.eq("status", status);
  if (channel) query = query.eq("channel", channel);
  if (assigned === "me") query = query.eq("assigned_to", access.userId);
  else if (assigned === "none") query = query.is("assigned_to", null);
  else if (assigned && /^[0-9a-f-]{36}$/i.test(assigned)) query = query.eq("assigned_to", assigned);
  if (due) query = query.lte("next_follow_up_at", new Date().toISOString()).in("status", ["new", "contacted", "follow_up", "qualified"]);
  const [{ data, count, error }, staff] = await Promise.all([query, getStaffDirectory()]);
  const staffName = new Map(staff.map((s) => [s.id, s.full_name || "Staff"]));
  const now = requestNow();

  return (
    <>
      <AdminPageHeader title="Enquiries" description="Website enquiries flow into the built-in CRM with consent recorded. Leads you can see depend on your team scope." />
      <FilterBar action="/admin/enquiries" resetHref="/admin/enquiries">
        <FilterSearch value={q} placeholder="Name, email, mobile or reference" />
        <FilterSelect name="status" label="Status" value={status} options={STATUSES.map((s) => ({ value: s, label: humanize(s) }))} />
        <FilterSelect name="channel" label="Channel" value={channel} options={CHANNELS.map((s) => ({ value: s, label: humanize(s) }))} />
        <FilterSelect
          name="assigned"
          label="Assigned"
          value={assigned}
          options={[{ value: "me", label: "Me" }, { value: "none", label: "Unassigned" }, ...staff.filter((s) => s.is_active).map((s) => ({ value: s.id, label: s.full_name || "Staff" }))]}
        />
        <FilterSelect name="due" label="Follow-up" value={due ? "1" : undefined} options={[{ value: "1", label: "Due now" }]} />
      </FilterBar>
      {error ? (
        <EmptyState title="Could not load enquiries" />
      ) : !data?.length ? (
        <EmptyState title="No enquiries match" />
      ) : (
        <>
          <Table caption="Enquiries">
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Interest</Th>
                <Th>Channel</Th>
                <Th>Assigned</Th>
                <Th>Follow-up</Th>
                <Th>Status</Th>
                <Th>Received</Th>
              </tr>
            </thead>
            <tbody>
              {data.map((l) => {
                const overdue = l.next_follow_up_at && new Date(l.next_follow_up_at).getTime() <= now;
                return (
                  <Tr key={l.id}>
                    <Td>
                      <Link href={`/admin/enquiries/${l.id}`} className="font-medium text-fg hover:text-brand">
                        {l.full_name}
                      </Link>
                      <span className="block text-[12px] text-muted">{l.email ?? l.mobile ?? l.reference}</span>
                    </Td>
                    <Td className="text-muted">{humanize(l.interest)}</Td>
                    <Td className="text-muted">{humanize(l.channel)}</Td>
                    <Td className="text-muted">{l.assigned_to ? staffName.get(l.assigned_to) ?? "Staff" : <span className="text-warn">Unassigned</span>}</Td>
                    <Td className={cn("text-[12.5px]", overdue ? "text-warn" : "text-muted")}>{l.next_follow_up_at ? formatDateTime(l.next_follow_up_at) : "—"}</Td>
                    <Td>
                      <StatusBadge status={l.status} />
                    </Td>
                    <Td className="text-muted">{formatDateTime(l.created_at)}</Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
          <Pagination base="/admin/enquiries" sp={sp} page={page} pageSize={pageSize} total={count} />
        </>
      )}
    </>
  );
}
