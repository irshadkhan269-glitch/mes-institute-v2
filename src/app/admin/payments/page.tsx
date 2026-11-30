import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, EmptyState, FilterBar, FilterSearch, FilterSelect, Pagination, StatusBadge, Table, Td, TextField, Th, Tr } from "@/components/admin/ui";
import { can, requireStaff } from "@/lib/auth";
import { getFlags } from "@/lib/admin/context";
import { cleanSearch, humanize } from "@/lib/admin/format";
import { oneOf, paging, param, type SP } from "@/lib/admin/params";
import * as razorpay from "@/lib/integrations/payments/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDateTime, formatPaise } from "@/lib/utils";
import { requestRefund, resolveRefund } from "./actions";

export const metadata = { title: "Payments" };
const ORDER_STATUSES = ["created", "pending", "paid", "failed", "cancelled", "refunded"] as const;

export default async function PaymentsPage(props: PageProps<"/admin/payments">) {
  const access = await requireStaff("payments.view");
  const sp = (await props.searchParams) as SP;
  const tab = oneOf(sp, "tab", ["orders", "payments", "refunds"] as const) ?? "orders";
  const canRefund = can(access, "payments.refund");
  const supabase = await createClient();
  const flags = await getFlags();
  const gateway = razorpay.isConfigured();
  const serverKey = Boolean(createAdminClient());

  const tabCls = (active: boolean) =>
    cn("inline-flex h-9 items-center rounded-full px-4 text-[13px] transition-colors", active ? "bg-fg text-bg-deep" : "border border-line-strong text-fg/80 hover:text-fg");

  return (
    <>
      <AdminPageHeader title="Payments" description="Orders, verified payments and refunds. Course access is granted only after the server verifies the gateway signature." />
      <div className="mb-6 grid gap-3 md:grid-cols-3">
        <StatusTile label="Gateway (Razorpay)" ok={gateway} detail={gateway ? (razorpay.isTestMode() ? "Configured · test mode" : "Configured · live mode") : "Not configured — checkout is disabled"} />
        <StatusTile label="Webhooks" ok={razorpay.isWebhookConfigured()} detail={razorpay.isWebhookConfigured() ? "Signature-verified, idempotent" : "Not configured"} />
        <StatusTile label="Checkout module" ok={flags["module.payments"] === true} detail={flags["module.payments"] ? "Enabled for students" : "Switched off in Settings"} />
      </div>

      <div className="mb-6 flex gap-2" role="tablist" aria-label="Payment views">
        {(["orders", "payments", "refunds"] as const).map((t) => (
          <Link key={t} href={`/admin/payments${t === "orders" ? "" : `?tab=${t}`}`} role="tab" aria-selected={tab === t} className={tabCls(tab === t)}>
            {humanize(t)}
          </Link>
        ))}
      </div>

      {tab === "orders" && <Orders />}
      {tab === "payments" && <Payments />}
      {tab === "refunds" && <Refunds />}
    </>
  );

  async function Orders() {
    const status = oneOf(sp, "status", ORDER_STATUSES);
    const q = cleanSearch(param(sp, "q"));
    const { page, pageSize, from, to } = paging(sp, 30);
    let query = supabase
      .from("orders")
      .select("id, order_no, amount_paise, list_amount_paise, discount_paise, currency, status, provider_order_id, created_at, paid_at, students(id, full_name, email), courses(title), promo_codes(code)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    if (status) query = query.eq("status", status);
    if (q) query = query.or(`order_no.ilike.%${q}%,provider_order_id.ilike.%${q}%`);
    const { data, count, error } = await query;
    return (
      <>
        <FilterBar action="/admin/payments" resetHref="/admin/payments">
          <FilterSearch value={q} placeholder="Order no. or gateway order ID" />
          <FilterSelect name="status" label="Status" value={status} options={ORDER_STATUSES.map((s) => ({ value: s, label: humanize(s) }))} />
        </FilterBar>
        {error ? (
          <EmptyState title="Could not load orders" />
        ) : !data?.length ? (
          <EmptyState title="No orders yet" description={gateway ? "Orders appear when students start checkout." : "Online checkout is disabled until payment keys are configured."} />
        ) : (
          <>
            <Table caption="Orders">
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Student</Th>
                  <Th>Course</Th>
                  <Th align="right">Amount</Th>
                  <Th>Status</Th>
                  <Th>Created</Th>
                </tr>
              </thead>
              <tbody>
                {data.map((o) => (
                  <Tr key={o.id}>
                    <Td className="mono text-[12.5px]">
                      {o.order_no}
                      {o.provider_order_id && <span className="block text-[11px] text-muted">{o.provider_order_id}</span>}
                    </Td>
                    <Td>
                      {can(access, "students.view") && o.students ? (
                        <Link href={`/admin/students/${o.students.id}`} className="text-fg hover:text-brand">
                          {o.students.full_name || o.students.email}
                        </Link>
                      ) : (
                        o.students?.full_name || "Student"
                      )}
                    </Td>
                    <Td className="text-muted">{o.courses?.title}</Td>
                    <Td align="right" className="mono">
                      {formatPaise(o.amount_paise, o.currency)}
                      {o.discount_paise > 0 && (
                        <span className="block text-[11px] text-muted">
                          {o.promo_codes?.code ?? "Promo"} −{formatPaise(o.discount_paise, o.currency)}
                        </span>
                      )}
                    </Td>
                    <Td>
                      <StatusBadge status={o.status} />
                    </Td>
                    <Td className="text-muted">
                      {formatDateTime(o.created_at)}
                      {o.paid_at && <span className="block text-[11.5px]">Paid {formatDateTime(o.paid_at)}</span>}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination base="/admin/payments" sp={sp} page={page} pageSize={pageSize} total={count} />
          </>
        )}
      </>
    );
  }

  async function Payments() {
    const { page, pageSize, from, to } = paging(sp, 30);
    const { data, count, error } = await supabase
      .from("payments")
      .select("id, provider_payment_id, amount_paise, currency, status, method, signature_verified, captured_at, created_at, orders(order_no, students(full_name, email), courses(title)), refunds(amount_paise, status)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    if (error) return <EmptyState title="Could not load payments" />;
    if (!data?.length) return <EmptyState title="No payments recorded" />;
    return (
      <>
        {canRefund && !serverKey && <Alert tone="warn" className="mb-4" title="Refunds unavailable">Refund records need SUPABASE_SERVICE_ROLE_KEY on the server.</Alert>}
        <ul className="space-y-3">
          {data.map((pay) => {
            const refunded = pay.refunds.filter((r) => r.status !== "failed").reduce((s, r) => s + r.amount_paise, 0);
            const refundable = pay.amount_paise - refunded;
            return (
              <li key={pay.id} className="rounded-2xl border border-line bg-card/70 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[14.5px] text-fg">
                      {pay.orders?.students?.full_name || pay.orders?.students?.email} · <span className="text-muted">{pay.orders?.courses?.title}</span>
                    </p>
                    <p className="mono mt-1 text-[11.5px] text-muted">
                      {pay.orders?.order_no} · {pay.provider_payment_id} · {pay.method ?? "—"} · {formatDateTime(pay.captured_at ?? pay.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="mono text-[14px]">{formatPaise(pay.amount_paise, pay.currency)}</span>
                    <StatusBadge status={pay.status} />
                    <StatusBadge status={pay.signature_verified ? "approved" : "pending"} label={pay.signature_verified ? "Signature verified" : "Webhook only"} />
                  </div>
                </div>
                {refunded > 0 && <p className="mt-2 text-[12.5px] text-muted">Refunds requested/processed: {formatPaise(refunded)}</p>}
                {canRefund && serverKey && pay.status === "captured" && refundable > 0 && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-[12.5px] text-brand">Request a refund</summary>
                    <ActionForm action={requestRefund} resetOnSuccess className="mt-3">
                      <input type="hidden" name="payment_id" value={pay.id} />
                      <div className="grid gap-3 md:grid-cols-[160px_1fr_auto] md:items-end">
                        <TextField id={`ra-${pay.id}`} name="amount" type="number" min={1} step="0.01" max={refundable / 100} label="Amount (₹)" defaultValue={refundable / 100} required />
                        <TextField id={`rr-${pay.id}`} name="reason" label="Reason" required minLength={4} maxLength={500} />
                        <SubmitButton size="sm" variant="danger" confirm="Record this refund request?">
                          Record request
                        </SubmitButton>
                      </div>
                    </ActionForm>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
        <Pagination base="/admin/payments" sp={sp} page={page} pageSize={pageSize} total={count} />
      </>
    );
  }

  async function Refunds() {
    const { data, error } = await supabase
      .from("refunds")
      .select("id, amount_paise, status, reason, provider_refund_id, created_at, processed_at, payments(provider_payment_id, orders(order_no, students(full_name, email)))")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return <EmptyState title="Could not load refunds" />;
    if (!data?.length) return <EmptyState title="No refunds" />;
    return (
      <>
        <Alert tone="info" className="mb-4" title="How refunds work in this release">
          Requests are recorded here for audit. Issue the refund in the Razorpay dashboard, then mark it processed with the rfnd_ ID. Revoke course access from the student&apos;s page if appropriate.
        </Alert>
        <ul className="space-y-3">
          {data.map((r) => (
            <li key={r.id} className="rounded-2xl border border-line bg-card/70 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[14.5px] text-fg">{r.payments?.orders?.students?.full_name || r.payments?.orders?.students?.email}</p>
                  <p className="mono mt-1 text-[11.5px] text-muted">
                    {r.payments?.orders?.order_no} · {r.payments?.provider_payment_id} · requested {formatDateTime(r.created_at)}
                    {r.provider_refund_id ? ` · ${r.provider_refund_id}` : ""}
                  </p>
                  {r.reason && <p className="mt-2 text-[13px] text-muted">{r.reason}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="mono text-[14px]">{formatPaise(r.amount_paise)}</span>
                  <StatusBadge status={r.status} />
                </div>
              </div>
              {canRefund && serverKey && r.status === "requested" && (
                <ActionForm action={resolveRefund} className="mt-3">
                  <input type="hidden" name="id" value={r.id} />
                  <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                    <TextField id={`rf-${r.id}`} name="provider_refund_id" label="Razorpay refund ID" placeholder="rfnd_…" />
                    <div className="flex gap-2">
                      <SubmitButton size="sm" name="outcome" value="processed">
                        Mark processed
                      </SubmitButton>
                      <SubmitButton size="sm" variant="danger" name="outcome" value="failed" confirm="Mark this refund as failed?">
                        Mark failed
                      </SubmitButton>
                    </div>
                  </div>
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
      </>
    );
  }
}

function StatusTile({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card/70 p-4">
      <p className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">
        <span className={cn("size-1.5 rounded-full", ok ? "bg-accent" : "bg-warn")} aria-hidden />
        {label}
      </p>
      <p className="mt-2 text-[13.5px] text-fg/90">{detail}</p>
    </div>
  );
}
