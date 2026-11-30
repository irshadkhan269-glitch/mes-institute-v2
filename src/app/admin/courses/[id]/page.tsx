import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUp, ExternalLink } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, CheckboxField, EmptyState, FormRow, Panel, SelectField, StatusBadge, Table, Td, TextAreaField, TextField, Th, Tr } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { humanize, toIstLocalInput } from "@/lib/admin/format";
import { param, type SP } from "@/lib/admin/params";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatPaise } from "@/lib/utils";
import {
  createModule,
  createPricing,
  createRule,
  deleteCourse,
  deleteModule,
  deletePricing,
  deleteRule,
  moveModule,
  setPricingActive,
  setRuleActive,
  updateCourse,
  updateModule,
} from "../actions";

export const metadata = { title: "Edit course" };

const opt = (vals: string[]) => vals.map((v) => ({ value: v, label: humanize(v) }));

export default async function CourseEditPage(props: PageProps<"/admin/courses/[id]">) {
  await requireStaff("courses.manage");
  const { id } = await props.params;
  const sp = (await props.searchParams) as SP;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: course }, modulesRes, pricingRes, rulesRes, lessonsRes] = await Promise.all([
    supabase.from("courses").select("*").eq("id", id).maybeSingle(),
    supabase.from("course_modules").select("id, position, title, summary").eq("course_id", id).order("position"),
    supabase.from("course_pricing").select("*").eq("course_id", id).order("created_at"),
    supabase.from("course_eligibility_rules").select("*").eq("course_id", id).order("sort_order"),
    supabase.from("lessons").select("module_id, status").eq("course_id", id),
  ]);
  if (!course) notFound();
  const modules = modulesRes.data ?? [];
  const lessonCount = (moduleId: string) => (lessonsRes.data ?? []).filter((l) => l.module_id === moduleId).length;

  return (
    <>
      <AdminPageHeader
        title={course.title}
        description={
          <span className="flex items-center gap-2">
            <StatusBadge status={course.status} /> <span className="mono text-[12px]">/courses/{course.slug}</span>
          </span>
        }
        back={{ href: "/admin/courses", label: "Courses" }}
        actions={
          <>
            <Link href={`/admin/lessons?course=${course.id}`} className="inline-flex h-10 items-center rounded-full border border-line-strong px-4 text-[13px] text-fg hover:border-ink/30">
              Manage lessons
            </Link>
            {course.status === "published" && (
              <Link href={`/courses/${course.slug}`} target="_blank" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong px-4 text-[13px] text-fg hover:border-ink/30">
                Public page <ExternalLink className="size-3.5" aria-hidden />
              </Link>
            )}
          </>
        }
      />
      {param(sp, "created") && <Alert tone="success" className="mb-6" title="Draft created">Add details, modules and pricing, then publish when ready.</Alert>}

      <nav aria-label="Sections" className="mb-6 flex flex-wrap gap-2 text-[12.5px]">
        {[
          ["#details", "Details"],
          ["#modules", `Modules (${modules.length})`],
          ["#pricing", "Pricing"],
          ["#eligibility", "Eligibility"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="rounded-full border border-line-strong px-3 py-1.5 text-fg/80 hover:text-fg">
            {label}
          </a>
        ))}
      </nav>

      <Panel id="details" title="Course details" description="Never publish prices, instructors, accreditation or outcomes that aren't confirmed.">
        <ActionForm action={updateCourse}>
          <input type="hidden" name="id" value={course.id} />
          <div className="grid gap-4">
            <FormRow>
              <TextField id="title" name="title" label="Title" defaultValue={course.title} required maxLength={120} />
              <TextField id="slug" name="slug" label="URL slug" defaultValue={course.slug} required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" />
            </FormRow>
            <TextAreaField id="summary" name="summary" label="Summary" defaultValue={course.summary ?? ""} maxLength={1000} />
            <TextAreaField id="description" name="description" label="Description" defaultValue={course.description ?? ""} maxLength={5000} className="[&_textarea]:min-h-40" />
            <FormRow className="lg:grid-cols-4">
              <SelectField id="status" name="status" label="Status" defaultValue={course.status} options={opt(["draft", "published", "archived"])} />
              <SelectField id="delivery" name="delivery" label="Delivery mode" defaultValue={course.delivery ?? ""} placeholder="Not set" options={opt(["live", "recorded", "hybrid"])} />
              <SelectField id="level" name="level" label="Level" defaultValue={course.level ?? ""} placeholder="Not set" options={opt(["beginner", "intermediate", "advanced", "all_levels"])} />
              <TextField id="sort_order" name="sort_order" type="number" min={0} max={10000} label="Sort order" defaultValue={course.sort_order} />
            </FormRow>
            <FormRow className="lg:grid-cols-3">
              <TextField id="category" name="category" label="Category" defaultValue={course.category ?? ""} maxLength={60} placeholder="e.g. bootcamp" />
              <TextField id="duration_label" name="duration_label" label="Duration" defaultValue={course.duration_label ?? ""} maxLength={60} placeholder="e.g. 30 days" />
              <TextField id="access_days" name="access_days" type="number" min={1} max={3650} label="Access period (days)" defaultValue={course.access_days ?? ""} hint="Empty = no fixed end date." />
            </FormRow>
            <TextAreaField id="eligibility_summary" name="eligibility_summary" label="Eligibility summary (shown publicly)" defaultValue={course.eligibility_summary ?? ""} maxLength={1000} />
            <FormRow>
              <TextField id="instructor_name" name="instructor_name" label="Instructor name" defaultValue={course.instructor_name ?? ""} maxLength={120} hint="Only add a confirmed instructor." />
              <TextField id="certificate_min_progress" name="certificate_min_progress" type="number" min={0} max={100} label="Certificate: minimum lesson completion %" defaultValue={course.certificate_min_progress} />
            </FormRow>
            <TextAreaField id="instructor_bio" name="instructor_bio" label="Instructor bio" defaultValue={course.instructor_bio ?? ""} maxLength={1000} />
            <FormRow className="lg:grid-cols-3">
              <TextField id="challenge_days" name="challenge_days" type="number" min={1} max={90} label="Trading challenge: days" defaultValue={course.challenge_days ?? ""} hint="Empty = no challenge log for this course." />
              <TextField id="challenge_max_risk_pct" name="challenge_max_risk_pct" type="number" min={0.1} max={10} step={0.1} label="Challenge: max risk per trade (%)" defaultValue={course.challenge_max_risk_pct ?? ""} hint="Of the student's challenge capital." />
              <TextField id="challenge_min_rr" name="challenge_min_rr" type="number" min={0.5} max={10} step={0.1} label="Challenge: min reward-to-risk (1:x)" defaultValue={course.challenge_min_rr ?? ""} hint="2 means a 1:2 target." />
            </FormRow>
            <div className="flex flex-wrap gap-6">
              <CheckboxField id="certificate_requires_challenge" name="certificate_requires_challenge" label="Certificate requires a completed challenge log" defaultChecked={course.certificate_requires_challenge} />
              <CheckboxField id="certificate_requires_assessment" name="certificate_requires_assessment" label="Certificate requires passing all final assessments" defaultChecked={course.certificate_requires_assessment} />
              <CheckboxField id="is_flagship" name="is_flagship" label="Flagship course (featured first)" defaultChecked={course.is_flagship} />
            </div>
            <p className="text-[12px] text-muted">
              Last updated {formatDateTime(course.updated_at)}
              {course.published_at ? ` · first published ${formatDateTime(course.published_at)}` : ""}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SubmitButton>Save course</SubmitButton>
            </div>
          </div>
        </ActionForm>
        {course.status === "draft" && (
          <ActionForm action={deleteCourse} className="mt-4 border-t border-line pt-4">
            <input type="hidden" name="id" value={course.id} />
            <SubmitButton variant="danger" size="sm" confirm="Delete this draft course permanently? This cannot be undone.">
              Delete draft
            </SubmitButton>
          </ActionForm>
        )}
      </Panel>

      <Panel id="modules" title="Modules" description="The curriculum outline shown on the course page. Lessons are managed in Lessons." className="mt-6">
        {modules.length ? (
          <ol className="space-y-3">
            {modules.map((m, i) => (
              <li key={m.id} className="rounded-xl border border-line bg-bg-deep/40 p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <span className="mono mt-2 w-8 shrink-0 text-[12px] text-brand">{String(m.position).padStart(2, "0")}</span>
                  <ActionForm action={updateModule} compact className="min-w-0 flex-1">
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="course_id" value={course.id} />
                    <div className="grid gap-2 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
                      <TextField id={`mt-${m.id}`} name="title" label="Title" defaultValue={m.title} required maxLength={120} />
                      <TextField id={`ms-${m.id}`} name="summary" label="Summary" defaultValue={m.summary ?? ""} maxLength={1000} />
                      <SubmitButton size="sm" variant="secondary">
                        Save
                      </SubmitButton>
                    </div>
                  </ActionForm>
                  <div className="flex items-center gap-1 pt-6">
                    <ActionForm action={moveModule} compact>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="course_id" value={course.id} />
                      <div className="flex gap-1">
                        <SubmitButton size="xs" variant="ghost" name="dir" value="up" disabled={i === 0} title="Move up">
                          <ArrowUp className="size-3.5" aria-hidden />
                          <span className="sr-only">Move up</span>
                        </SubmitButton>
                        <SubmitButton size="xs" variant="ghost" name="dir" value="down" disabled={i === modules.length - 1} title="Move down">
                          <ArrowDown className="size-3.5" aria-hidden />
                          <span className="sr-only">Move down</span>
                        </SubmitButton>
                      </div>
                    </ActionForm>
                    <ActionForm action={deleteModule} compact>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="course_id" value={course.id} />
                      <SubmitButton size="xs" variant="danger" confirm={`Delete module “${m.title}”?`} disabled={lessonCount(m.id) > 0} title={lessonCount(m.id) > 0 ? "Remove its lessons first" : "Delete module"}>
                        Delete
                      </SubmitButton>
                    </ActionForm>
                  </div>
                </div>
                <p className="mt-1 pl-11 text-[12px] text-muted">{lessonCount(m.id)} lessons</p>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState title="No modules yet" />
        )}
        <ActionForm action={createModule} resetOnSuccess className="mt-5 border-t border-line pt-5">
          <input type="hidden" name="course_id" value={course.id} />
          <div className="grid gap-3 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
            <TextField id="new-module-title" name="title" label="New module title" required maxLength={120} />
            <TextField id="new-module-summary" name="summary" label="Summary (optional)" maxLength={1000} />
            <SubmitButton size="sm">Add module</SubmitButton>
          </div>
        </ActionForm>
      </Panel>

      <Panel id="pricing" title="Pricing" description="Phase 1 supports free and one-time purchase checkout. Subscriptions and eligibility pricing are stored and displayed; checkout for subscriptions is planned." className="mt-6">
        {pricingRes.data?.length ? (
          <Table caption="Pricing" className="mb-5">
            <thead>
              <tr>
                <Th>Label</Th>
                <Th>Model</Th>
                <Th align="right">Amount</Th>
                <Th>Validity</Th>
                <Th>Status</Th>
                <Th align="right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {pricingRes.data.map((p) => (
                <Tr key={p.id}>
                  <Td>
                    {p.label}
                    {p.promo_label && <span className="block text-[12px] text-brand">{p.promo_label}</span>}
                  </Td>
                  <Td className="text-muted">
                    {humanize(p.model)}
                    {p.billing_interval ? ` / ${p.billing_interval}` : ""}
                  </Td>
                  <Td align="right" className="mono">
                    {p.model === "one_time" || p.model === "subscription" ? formatPaise(p.amount_paise) : "—"}
                    {p.compare_at_paise ? <span className="block text-[11.5px] text-muted line-through">{formatPaise(p.compare_at_paise)}</span> : null}
                  </Td>
                  <Td className="text-[12.5px] text-muted">
                    {p.valid_from || p.valid_until ? `${p.valid_from ? formatDateTime(p.valid_from) : "Now"} → ${p.valid_until ? formatDateTime(p.valid_until) : "open"}` : "Always"}
                  </Td>
                  <Td>
                    <StatusBadge status={p.is_active ? "active" : "inactive"} />
                  </Td>
                  <Td align="right">
                    <div className="flex justify-end gap-1">
                      <ActionForm action={setPricingActive} compact>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="course_id" value={course.id} />
                        <SubmitButton size="xs" variant="secondary" name="active" value={p.is_active ? "false" : "true"}>
                          {p.is_active ? "Deactivate" : "Activate"}
                        </SubmitButton>
                      </ActionForm>
                      <ActionForm action={deletePricing} compact>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="course_id" value={course.id} />
                        <SubmitButton size="xs" variant="danger" confirm="Remove this price?">
                          Remove
                        </SubmitButton>
                      </ActionForm>
                    </div>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <Alert tone="info" className="mb-5" title="No pricing">
            The public page shows “Fee shared on enquiry” and enrolment goes through batch requests or enquiries.
          </Alert>
        )}
        <ActionForm action={createPricing} resetOnSuccess className="border-t border-line pt-5">
          <input type="hidden" name="course_id" value={course.id} />
          <p className="mb-3 text-[13px] font-medium text-fg">Add pricing</p>
          <div className="grid gap-4">
            <FormRow className="lg:grid-cols-4">
              <SelectField id="p-model" name="model" label="Model" required options={opt(["free", "one_time", "subscription", "eligibility"])} />
              <TextField id="p-label" name="label" label="Label" defaultValue="Standard" required maxLength={80} />
              <TextField id="p-amount" name="amount_paise" type="number" min={0} step="1" label="Price (₹)" hint="Paid models only." />
              <TextField id="p-compare" name="compare_at_paise" type="number" min={0} step="1" label="Compare-at (₹, optional)" />
            </FormRow>
            <FormRow className="lg:grid-cols-4">
              <SelectField id="p-interval" name="billing_interval" label="Billing interval" placeholder="—" options={opt(["month", "quarter", "year"])} hint="Subscriptions only." />
              <TextField id="p-promo" name="promo_label" label="Promo label (optional)" maxLength={80} />
              <TextField id="p-from" name="valid_from" type="datetime-local" label="Valid from (IST)" defaultValue="" />
              <TextField id="p-until" name="valid_until" type="datetime-local" label="Valid until (IST)" defaultValue={toIstLocalInput(null)} />
            </FormRow>
            <CheckboxField id="p-active" name="is_active" label="Active" defaultChecked />
            <div>
              <SubmitButton size="sm">Add pricing</SubmitButton>
            </div>
          </div>
        </ActionForm>
      </Panel>

      <Panel id="eligibility" title="Eligibility rules" description="Every active rule is disclosed on the course page before enrolment. Students apply; staff review in Enrolments." className="mt-6">
        {rulesRes.data?.length ? (
          <ul className="mb-5 divide-y divide-line rounded-xl border border-line">
            {rulesRes.data.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <span className="min-w-0">
                  <span className="mono block text-[11px] uppercase tracking-[0.14em] text-muted">{humanize(r.rule_type)}</span>
                  <span className="block text-[14px] text-fg">{r.description}</span>
                </span>
                <span className="flex items-center gap-2">
                  <StatusBadge status={r.is_active ? "active" : "inactive"} />
                  <ActionForm action={setRuleActive} compact>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="course_id" value={course.id} />
                    <SubmitButton size="xs" variant="secondary" name="active" value={r.is_active ? "false" : "true"}>
                      {r.is_active ? "Disable" : "Enable"}
                    </SubmitButton>
                  </ActionForm>
                  <ActionForm action={deleteRule} compact>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="course_id" value={course.id} />
                    <SubmitButton size="xs" variant="danger" confirm="Remove this eligibility rule?">
                      Remove
                    </SubmitButton>
                  </ActionForm>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-5 text-[13.5px] text-muted">No eligibility rules — any registered student can enrol (subject to pricing).</p>
        )}
        <ActionForm action={createRule} resetOnSuccess className="border-t border-line pt-5">
          <input type="hidden" name="course_id" value={course.id} />
          <div className="grid gap-3 md:grid-cols-[200px_1fr_110px_auto] md:items-end">
            <SelectField id="r-type" name="rule_type" label="Rule type" options={opt(["min_age", "prior_course", "document_verification", "staff_approval", "custom"])} />
            <TextField id="r-desc" name="description" label="Description (shown to students)" required minLength={4} maxLength={500} />
            <TextField id="r-order" name="sort_order" type="number" min={0} max={1000} label="Order" defaultValue={0} />
            <SubmitButton size="sm">Add rule</SubmitButton>
          </div>
        </ActionForm>
      </Panel>
    </>
  );
}
