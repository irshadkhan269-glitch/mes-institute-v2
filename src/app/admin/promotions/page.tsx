import { ActionForm, SubmitButton } from "@/components/admin/forms";
import {
  AdminPageHeader,
  CheckboxField,
  Disclosure,
  EmptyState,
  FilterBar,
  FilterSelect,
  FormRow,
  Kpi,
  SelectField,
  StatusBadge,
  Table,
  Td,
  TextField,
  Th,
  Tr,
} from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { requestNow } from "@/lib/admin/format";
import { oneOf, type SP } from "@/lib/admin/params";
import { describeDiscount, promoStatus } from "@/lib/promo";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatPaise } from "@/lib/utils";
import { createPromo, deletePromo, setPromoActive } from "./actions";

export const metadata = { title: "Promotions" };
const STATUSES = ["active", "scheduled", "expired", "used_up", "inactive"] as const;
const STATUS_LABEL: Record<(typeof STATUSES)[number], string> = {
  active: "Active",
  scheduled: "Scheduled",
  expired: "Expired",
  used_up: "Used up",
  inactive: "Inactive",
};

export default async function PromotionsPage(props: PageProps<"/admin/promotions">) {
  await requireStaff("promotions.manage");
  const sp = (await props.searchParams) as SP;
  const filter = oneOf(sp, "status", STATUSES);
  const supabase = await createClient();
  const [{ data: courses }, { data: codes, error }] = await Promise.all([
    supabase.from("courses").select("id, title").order("sort_order"),
    supabase
      .from("promo_codes")
      .select("*, courses(title), promo_redemptions(discount_paise)")
      .order("created_at", { ascending: false }),
  ]);

  const now = requestNow();
  const rows = (codes ?? []).map((c) => {
    const redemptions = c.promo_redemptions ?? [];
    const redeemed = redemptions.length;
    const given = redemptions.reduce((s, r) => s + Number(r.discount_paise), 0);
    return { ...c, redeemed, given, status: promoStatus(c, redeemed, now) };
  });
  const shown = filter ? rows.filter((r) => r.status === filter) : rows;
  const activeCount = rows.filter((r) => r.status === "active").length;
  const totalRedeemed = rows.reduce((s, r) => s + r.redeemed, 0);
  const totalGiven = rows.reduce((s, r) => s + r.given, 0);

  return (
    <>
      <AdminPageHeader
        title="Promotions"
        description="Promo codes students can apply at checkout for one-time course purchases. The discount is always calculated on the server; a code is counted as used only when the payment is confirmed."
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Kpi label="Active codes" value={activeCount} />
        <Kpi label="Paid orders with a code" value={totalRedeemed} />
        <Kpi label="Discount given" value={formatPaise(totalGiven)} />
      </div>

      <Disclosure summary="Create a promo code" defaultOpen={rows.length === 0}>
        <ActionForm action={createPromo} resetOnSuccess className="grid gap-4">
          <FormRow className="lg:grid-cols-3">
            <TextField id="p-code" name="code" label="Code" required maxLength={32} placeholder="e.g. WELCOME10" hint="Letters, numbers, - and _. Not case-sensitive for students." className="mono uppercase" />
            <TextField id="p-desc" name="description" label="Description (shown to the student)" maxLength={200} placeholder="e.g. Early-bird offer" />
            <SelectField
              id="p-course"
              name="course_id"
              label="Applies to"
              defaultValue=""
              options={[{ value: "", label: "All courses" }, ...(courses ?? []).map((c) => ({ value: c.id, label: c.title }))]}
            />
          </FormRow>
          <FormRow className="lg:grid-cols-3">
            <SelectField
              id="p-type"
              name="discount_type"
              label="Discount type"
              defaultValue="percent"
              options={[
                { value: "percent", label: "Percentage" },
                { value: "amount", label: "Fixed amount (₹)" },
              ]}
            />
            <TextField id="p-pct" name="percent_off" type="number" min={1} max={99} step="0.01" label="Percent off" hint="For percentage codes (1–99)" />
            <TextField id="p-amt" name="amount_off" type="number" min={1} step="1" label="Amount off (₹)" hint="For fixed-amount codes" />
          </FormRow>
          <FormRow className="lg:grid-cols-4">
            <TextField id="p-from" name="valid_from" type="datetime-local" label="Starts (IST)" hint="Empty = immediately" />
            <TextField id="p-until" name="valid_until" type="datetime-local" label="Ends (IST)" hint="Empty = no end date" />
            <TextField id="p-max" name="max_redemptions" type="number" min={1} label="Total uses" hint="Empty = unlimited" />
            <TextField id="p-per" name="per_student_limit" type="number" min={1} max={100} defaultValue={1} required label="Uses per student" />
          </FormRow>
          <FormRow className="lg:grid-cols-3">
            <TextField id="p-min" name="min_amount" type="number" min={0} step="1" label="Minimum course price (₹)" hint="Optional" />
          </FormRow>
          <CheckboxField id="p-active" name="is_active" label="Active" hint="Students can use the code as soon as it's active and within its dates." defaultChecked />
          <p className="text-[12.5px] leading-relaxed text-muted">
            At least ₹1 always stays payable. Only state discounts you actually offer — codes are shown to students exactly as written here.
          </p>
          <div>
            <SubmitButton>Create code</SubmitButton>
          </div>
        </ActionForm>
      </Disclosure>

      <div className="mt-8">
        <FilterBar action="/admin/promotions" resetHref="/admin/promotions">
          <FilterSelect name="status" label="Status" value={filter} options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
        </FilterBar>
        {error ? (
          <EmptyState title="Could not load promo codes" />
        ) : !shown.length ? (
          <EmptyState title={rows.length ? "No codes match this filter" : "No promo codes yet"} description={rows.length ? undefined : "Create a code above. It works at checkout once online payments are enabled."} />
        ) : (
          <Table caption="Promo codes">
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Discount</Th>
                <Th>Applies to</Th>
                <Th>Valid</Th>
                <Th align="right">Uses</Th>
                <Th align="right">Given</Th>
                <Th>Status</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => (
                <Tr key={c.id}>
                  <Td>
                    <span className="mono text-[13px] text-fg">{c.code}</span>
                    {c.description && <span className="block text-[12px] text-muted">{c.description}</span>}
                  </Td>
                  <Td>
                    {describeDiscount(c)}
                    {c.min_amount_paise ? <span className="block text-[11.5px] text-muted">Min {formatPaise(c.min_amount_paise)}</span> : null}
                  </Td>
                  <Td className="text-muted">{c.courses?.title ?? "All courses"}</Td>
                  <Td className="text-[12.5px] text-muted">
                    {c.valid_from ? `From ${formatDateTime(c.valid_from)}` : "Now"}
                    <span className="block">{c.valid_until ? `Until ${formatDateTime(c.valid_until)}` : "No end date"}</span>
                  </Td>
                  <Td align="right" className="mono">
                    {c.redeemed}
                    {c.max_redemptions ? ` / ${c.max_redemptions}` : ""}
                    <span className="block text-[11px] text-muted">{c.per_student_limit}× per student</span>
                  </Td>
                  <Td align="right" className="mono">{formatPaise(c.given)}</Td>
                  <Td>
                    <StatusBadge status={c.status === "used_up" ? "completed" : c.status === "scheduled" ? "planned" : c.status} label={STATUS_LABEL[c.status]} />
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1.5">
                      <ActionForm action={setPromoActive} compact>
                        <input type="hidden" name="id" value={c.id} />
                        <input type="hidden" name="active" value={c.is_active ? "false" : "true"} />
                        <SubmitButton size="xs" variant="secondary">
                          {c.is_active ? "Deactivate" : "Activate"}
                        </SubmitButton>
                      </ActionForm>
                      {c.redeemed === 0 && (
                        <ActionForm action={deletePromo} compact>
                          <input type="hidden" name="id" value={c.id} />
                          <SubmitButton size="xs" variant="ghost" confirm={`Delete ${c.code}? This can't be undone.`}>
                            Delete
                          </SubmitButton>
                        </ActionForm>
                      )}
                    </div>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>
    </>
  );
}
