import type { Metadata } from "next";
import { Receipt } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatPaise } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { AcademyHeader, EmptyState } from "@/components/academy/ui";

export const metadata: Metadata = { title: "Orders" };

const STATUS: Record<string, "accent" | "warn" | "danger" | "default"> = { paid: "accent", created: "warn", pending: "warn", failed: "danger", cancelled: "default", refunded: "default" };

export default async function OrdersPage() {
  const access = await requireStudent("/academy/orders");
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("id, order_no, amount_paise, currency, status, created_at, paid_at, courses(title), payments(provider_payment_id, status, method, captured_at)")
    .eq("student_id", access.userId)
    .order("created_at", { ascending: false });
  return (
    <div className="space-y-10">
      <AcademyHeader eyebrow="Billing" title="Orders & payments" lede="Your course purchases and payment receipts." />
      {(data ?? []).length === 0 ? (
        <EmptyState icon={<Receipt className="size-5" aria-hidden />} title="No orders yet">Paid enrolments will appear here with their payment reference.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-line">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead className="border-b border-line text-[12px] uppercase tracking-[0.12em] text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Order</th>
                <th className="px-5 py-3 font-medium">Course</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Payment</th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((o) => {
                const pay = (o.payments as { provider_payment_id: string; method: string | null }[] | null)?.[0];
                return (
                  <tr key={o.id} className="border-b border-line last:border-0">
                    <td className="px-5 py-4"><span className="mono text-[12.5px] text-fg">{o.order_no}</span><span className="block text-[12px] text-muted">{formatDateTime(o.created_at)}</span></td>
                    <td className="px-5 py-4 text-fg">{(o.courses as { title: string } | null)?.title}</td>
                    <td className="mono px-5 py-4 text-fg">{formatPaise(o.amount_paise, o.currency)}</td>
                    <td className="px-5 py-4"><Badge variant={STATUS[o.status] ?? "default"}>{o.status}</Badge></td>
                    <td className="px-5 py-4 text-[12.5px] text-muted">{pay ? <><span className="mono">{pay.provider_payment_id}</span>{pay.method ? ` · ${pay.method}` : ""}</> : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
