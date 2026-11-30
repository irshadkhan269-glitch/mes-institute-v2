import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, Disclosure, EmptyState, FilterBar, FilterSearch, FilterSelect, FormRow, StatusBadge, Table, Td, TextAreaField, TextField, Th, Tr } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { cleanSearch, humanize } from "@/lib/admin/format";
import { oneOf, param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatPaise } from "@/lib/utils";
import { createCourse } from "./actions";

export const metadata = { title: "Courses" };

export default async function CoursesAdminPage(props: PageProps<"/admin/courses">) {
  await requireStaff("courses.manage");
  const sp = (await props.searchParams) as SP;
  const q = cleanSearch(param(sp, "q"));
  const status = oneOf(sp, "status", ["draft", "published", "archived"] as const);
  const supabase = await createClient();
  let query = supabase
    .from("courses")
    .select("id, slug, title, status, delivery, level, is_flagship, sort_order, updated_at, course_modules(count), course_pricing(model, amount_paise, is_active), cohorts(count)")
    .order("sort_order")
    .order("created_at");
  if (q) query = query.or(`title.ilike.%${q}%,slug.ilike.%${q}%`);
  if (status) query = query.eq("status", status);
  const { data, error } = await query;

  return (
    <>
      <AdminPageHeader title="Courses" description="Catalogue, curriculum structure, pricing and eligibility. Published courses appear on the public website." />
      {param(sp, "deleted") && <Alert tone="success" className="mb-4" title="Course deleted" />}

      <Disclosure summary="Create a course">
        <ActionForm action={createCourse}>
          <div className="grid gap-4">
            <FormRow>
              <TextField id="c-title" name="title" label="Title" required maxLength={120} />
              <TextField id="c-slug" name="slug" label="URL slug" required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" hint="e.g. technical-analysis-foundations → /courses/technical-analysis-foundations" />
            </FormRow>
            <TextAreaField id="c-summary" name="summary" label="Summary (optional)" maxLength={1000} />
            <p className="text-[12.5px] text-muted">New courses start as drafts. Add modules, pricing and eligibility before publishing.</p>
            <div>
              <SubmitButton>Create draft course</SubmitButton>
            </div>
          </div>
        </ActionForm>
      </Disclosure>

      <FilterBar action="/admin/courses" resetHref="/admin/courses">
        <FilterSearch value={q} placeholder="Title or slug" />
        <FilterSelect name="status" label="Status" value={status} options={["draft", "published", "archived"].map((s) => ({ value: s, label: humanize(s) }))} />
      </FilterBar>

      {error ? (
        <EmptyState title="Could not load courses" />
      ) : !data?.length ? (
        <EmptyState title="No courses found" />
      ) : (
        <Table caption="Courses">
          <thead>
            <tr>
              <Th>Course</Th>
              <Th>Status</Th>
              <Th>Delivery</Th>
              <Th align="right">Modules</Th>
              <Th align="right">Batches</Th>
              <Th>Active pricing</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((c) => {
              const active = c.course_pricing.filter((p) => p.is_active);
              return (
                <Tr key={c.id}>
                  <Td>
                    <Link href={`/admin/courses/${c.id}`} className="font-medium text-fg hover:text-brand">
                      {c.title}
                    </Link>
                    <span className="mono block text-[11.5px] text-muted">
                      /{c.slug}
                      {c.is_flagship && <span className="ml-2 text-brand">FLAGSHIP</span>}
                    </span>
                  </Td>
                  <Td>
                    <StatusBadge status={c.status} />
                  </Td>
                  <Td className="text-muted">{c.delivery ? humanize(c.delivery) : "Not set"}</Td>
                  <Td align="right" className="mono">{(c.course_modules as unknown as { count: number }[])[0]?.count ?? 0}</Td>
                  <Td align="right" className="mono">{(c.cohorts as unknown as { count: number }[])[0]?.count ?? 0}</Td>
                  <Td className="text-muted">
                    {active.length
                      ? active.map((p) => (p.model === "free" || p.model === "eligibility" ? humanize(p.model) : formatPaise(p.amount_paise))).join(", ")
                      : "None (fee on enquiry)"}
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
