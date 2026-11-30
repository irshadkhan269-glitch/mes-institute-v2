import Link from "next/link";
import { AdminPageHeader, EmptyState, FilterBar, FilterSearch, FilterSelect, Pagination, Table, Td, Th, Tr } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { cleanSearch, requestNow } from "@/lib/admin/format";
import { oneOf, paging, param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Students" };

export default async function StudentsPage(props: PageProps<"/admin/students">) {
  await requireStaff("students.view");
  const sp = (await props.searchParams) as SP;
  const q = cleanSearch(param(sp, "q"));
  const joined = oneOf(sp, "joined", ["7d", "30d"] as const);
  const { page, pageSize, from, to } = paging(sp, 25);

  const supabase = await createClient();
  let query = supabase
    .from("students")
    .select("id, full_name, email, mobile, created_at, course_access(count), enrolments(count)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,mobile.ilike.%${q}%`);
  if (joined) query = query.gte("created_at", new Date(requestNow() - (joined === "7d" ? 7 : 30) * 864e5).toISOString());
  const { data, count, error } = await query;

  return (
    <>
      <AdminPageHeader title="Students" description="Every learner account. Account creation is separate from course access — grant or revoke access from a student's page." />
      <FilterBar action="/admin/students" resetHref="/admin/students">
        <FilterSearch value={q} placeholder="Name, email or mobile" />
        <FilterSelect name="joined" label="Joined" value={joined} options={[{ value: "7d", label: "Last 7 days" }, { value: "30d", label: "Last 30 days" }]} />
      </FilterBar>
      {error ? (
        <EmptyState title="Could not load students" description="Please refresh. If it persists, check your permissions." />
      ) : !data?.length ? (
        <EmptyState title={q ? "No students match your search" : "No students yet"} description="Students appear here as soon as they create an account." />
      ) : (
        <>
          <Table caption="Students">
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Mobile</Th>
                <Th align="right">Course access</Th>
                <Th align="right">Batch enrolments</Th>
                <Th>Joined</Th>
              </tr>
            </thead>
            <tbody>
              {data.map((s) => (
                <Tr key={s.id}>
                  <Td>
                    <Link href={`/admin/students/${s.id}`} className="font-medium text-fg hover:text-brand">
                      {s.full_name || "Unnamed student"}
                    </Link>
                  </Td>
                  <Td className="text-muted">{s.email ?? "—"}</Td>
                  <Td className="mono text-[12.5px] text-muted">{s.mobile ?? "—"}</Td>
                  <Td align="right" className="mono">{(s.course_access as unknown as { count: number }[])[0]?.count ?? 0}</Td>
                  <Td align="right" className="mono">{(s.enrolments as unknown as { count: number }[])[0]?.count ?? 0}</Td>
                  <Td className="text-muted">{formatDate(s.created_at)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
          <Pagination base="/admin/students" sp={sp} page={page} pageSize={pageSize} total={count} />
        </>
      )}
    </>
  );
}
