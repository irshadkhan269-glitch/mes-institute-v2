import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, EmptyState, FilterBar, FilterSearch, FilterSelect, Pagination, StatusBadge, Table, Td, TextField, Th, Tr } from "@/components/admin/ui";
import { can, requireStaff } from "@/lib/auth";
import { getFlags } from "@/lib/admin/context";
import { cleanSearch } from "@/lib/admin/format";
import { oneOf, paging, param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { setCertificateStatus } from "./actions";

export const metadata = { title: "Certificates" };

export default async function CertificatesPage(props: PageProps<"/admin/certificates">) {
  const access = await requireStaff("certificates.manage");
  const sp = (await props.searchParams) as SP;
  const q = cleanSearch(param(sp, "q"));
  const status = oneOf(sp, "status", ["issued", "revoked"] as const);
  const { page, pageSize, from, to } = paging(sp, 30);
  const supabase = await createClient();
  let query = supabase
    .from("certificates")
    .select("id, certificate_no, status, issued_at, revoked_at, revoke_reason, students(id, full_name, email), courses(title)", { count: "exact" })
    .order("issued_at", { ascending: false })
    .range(from, to);
  if (q) query = query.ilike("certificate_no", `%${q}%`);
  if (status) query = query.eq("status", status);
  const [{ data, count, error }, flags] = await Promise.all([query, getFlags()]);

  return (
    <>
      <AdminPageHeader
        title="Certificates"
        description="MES Institute completion certificates, issued automatically when a student meets the course's configured criteria. They are not SEBI or NISM certifications."
        actions={
          <Link href="/verify-certificate" target="_blank" className="inline-flex h-10 items-center rounded-full border border-line-strong px-4 text-[13px] text-fg hover:border-ink/30">
            Public verification page
          </Link>
        }
      />
      {flags["module.certificates"] === false && <Alert tone="warn" className="mb-4" title="Certificates module is switched off" />}
      <FilterBar action="/admin/certificates" resetHref="/admin/certificates">
        <FilterSearch value={q} placeholder="Certificate number" />
        <FilterSelect name="status" label="Status" value={status} options={[{ value: "issued", label: "Issued" }, { value: "revoked", label: "Revoked" }]} />
      </FilterBar>
      {error ? (
        <EmptyState title="Could not load certificates" />
      ) : !data?.length ? (
        <EmptyState title="No certificates issued yet" description="Students claim a certificate from their academy once they meet the completion criteria." />
      ) : (
        <>
          <Table caption="Certificates">
            <thead>
              <tr>
                <Th>Certificate</Th>
                <Th>Student</Th>
                <Th>Course</Th>
                <Th>Issued</Th>
                <Th>Status</Th>
                <Th align="right">Action</Th>
              </tr>
            </thead>
            <tbody>
              {data.map((c) => (
                <Tr key={c.id}>
                  <Td className="mono text-[12.5px]">{c.certificate_no}</Td>
                  <Td>
                    {can(access, "students.view") && c.students ? (
                      <Link href={`/admin/students/${c.students.id}`} className="text-fg hover:text-brand">
                        {c.students.full_name || c.students.email}
                      </Link>
                    ) : (
                      c.students?.full_name
                    )}
                  </Td>
                  <Td className="text-muted">{c.courses?.title}</Td>
                  <Td className="text-muted">{formatDate(c.issued_at)}</Td>
                  <Td>
                    <StatusBadge status={c.status} />
                    {c.revoke_reason && <span className="mt-1 block text-[11.5px] text-muted">{c.revoke_reason}</span>}
                  </Td>
                  <Td align="right">
                    <ActionForm action={setCertificateStatus} compact className="inline-block">
                      <input type="hidden" name="id" value={c.id} />
                      {c.status === "issued" ? (
                        <details className="text-left">
                          <summary className="cursor-pointer text-[12.5px] text-danger">Revoke…</summary>
                          <div className="mt-2 flex w-64 flex-col gap-2">
                            <TextField id={`rv-${c.id}`} name="reason" label="Reason" required maxLength={300} />
                            <SubmitButton size="xs" variant="danger" name="mode" value="revoke" confirm="Revoke this certificate?">
                              Revoke certificate
                            </SubmitButton>
                          </div>
                        </details>
                      ) : (
                        <SubmitButton size="xs" variant="secondary" name="mode" value="reinstate">
                          Reinstate
                        </SubmitButton>
                      )}
                    </ActionForm>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
          <Pagination base="/admin/certificates" sp={sp} page={page} pageSize={pageSize} total={count} />
        </>
      )}
    </>
  );
}
