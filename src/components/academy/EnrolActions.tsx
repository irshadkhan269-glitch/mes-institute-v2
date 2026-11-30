"use client";

import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CreditCard, Loader2, Lock, TicketPercent, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { cancelSeatAction, enrolFreeAction, quotePromoAction, requestEligibilityAction, requestSeatAction } from "@/app/academy/_lib/actions";
import type { PromoQuoteOk } from "@/lib/promo";
import { formatPaise } from "@/lib/utils";

export function FreeEnrolButton({ courseId, slug }: { courseId: string; slug: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      {error && <Alert tone="danger">{error}</Alert>}
      <Button
        size="lg"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await enrolFreeAction(courseId, slug);
            if (!res.ok) return setError(res.error);
            router.push(res.data?.redirectTo ?? "/academy/courses");
          })
        }
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Enrol for free
      </Button>
    </div>
  );
}

export function EligibilityForm({ courseId, slug, status }: { courseId: string; slug: string; status: "pending" | "rejected" | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  if (status === "pending")
    return <Alert tone="info" title="Application under review">Our team is reviewing your eligibility. You&apos;ll see the result here and we&apos;ll contact you.</Alert>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await requestEligibilityAction(courseId, note, slug);
          setMsg(res.ok ? { tone: "success", text: res.message ?? "Submitted." } : { tone: "danger", text: res.error });
          if (res.ok) router.refresh();
        });
      }}
      className="space-y-4"
    >
      {status === "rejected" && <Alert tone="warn" title="Previous application not approved">You can share more details and apply again.</Alert>}
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <Field id="eligibility-note" label="Tell us how you meet the requirements" hint="Optional. Our team may contact you for documents.">
        <Textarea id="eligibility-note" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Apply for eligibility review</Button>
    </form>
  );
}

export function SeatRequestButton({ cohortId, slug, label = "Request a seat" }: { cohortId: string; slug: string; label?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  return (
    <div className="space-y-3">
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <Button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await requestSeatAction(cohortId, slug);
            setMsg(res.ok ? { tone: "success", text: res.message ?? "Requested." } : { tone: "danger", text: res.error });
            if (res.ok) router.refresh();
          })
        }
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} {label}
      </Button>
    </div>
  );
}

export function CancelSeatButton({ enrolmentId, slug }: { enrolmentId: string; slug: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Cancel your seat request for this batch?")) return;
          start(async () => {
            const res = await cancelSeatAction(enrolmentId, slug);
            if (!res.ok) return setError(res.error);
            router.refresh();
          });
        }}
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Cancel request
      </Button>
      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
    </div>
  );
}

type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayCtor = new (opts: Record<string, unknown>) => { open: () => void; on: (ev: string, cb: (r: unknown) => void) => void };

export function PayButton({
  courseId,
  slug,
  pricingId,
  amountPaise,
  currency,
  testMode,
  magic = false,
}: {
  courseId: string;
  slug: string;
  pricingId: string;
  amountPaise: number;
  currency: string;
  testMode: boolean;
  magic?: boolean;
}) {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "info" | "danger" | "success"; text: string } | null>(null);
  const [promo, setPromo] = useState<PromoQuoteOk | null>(null);
  const payable = promo ? promo.final_paise : amountPaise;

  const pay = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/payments/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, ...(promo ? { promoCode: promo.code } : {}) }),
      });
      const order = await res.json();
      if (!res.ok) throw new Error(order.error ?? "Couldn't start the payment.");
      const Razorpay = (window as unknown as { Razorpay?: RazorpayCtor }).Razorpay;
      if (!Razorpay) throw new Error("The payment window couldn't load. Check your connection and try again.");
      const oneClick = order.checkout === "magic";
      const rzp = new Razorpay({
        key: order.keyId,
        // Razorpay Magic Checkout (1-click): saved details across merchants. Razorpay's own coupon UI stays
        // hidden — MES promo codes are applied before checkout, on this page.
        ...(oneClick ? { one_click_checkout: true, show_coupons: false } : {}),
        amount: order.amount,
        currency: order.currency,
        order_id: order.razorpayOrderId,
        name: "MES Institute",
        description: order.description,
        prefill: order.prefill,
        notes: { mes_order: order.orderNo },
        theme: { color: "var(--brand)" },
        modal: {
          ondismiss: () => {
            setBusy(false);
            setMsg({ tone: "info", text: "Payment window closed. No money was taken unless you completed the payment." });
          },
        },
        handler: async (r: RazorpayResponse) => {
          setMsg({ tone: "info", text: "Confirming your payment…" });
          const v = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: order.orderId, ...r }),
          });
          const body = await v.json().catch(() => ({}));
          if (!v.ok) {
            setBusy(false);
            setMsg({ tone: "danger", text: body.error ?? "We couldn't confirm the payment yet. If money was debited, access will be granted automatically once the gateway confirms it." });
            return;
          }
          setMsg({ tone: "success", text: "Payment confirmed. Opening your course…" });
          router.push(body.redirectTo ?? `/academy/courses/${slug}`);
        },
      });
      rzp.on("payment.failed", () => {
        setBusy(false);
        setMsg({ tone: "danger", text: "The payment didn't go through. You can try again." });
      });
      rzp.open();
    } catch (e) {
      setBusy(false);
      setMsg({ tone: "danger", text: e instanceof Error ? e.message : "Couldn't start the payment." });
    }
  };

  return (
    <div className="space-y-3">
      <Script
        src={magic ? "https://checkout.razorpay.com/v1/magic-checkout.js" : "https://checkout.razorpay.com/v1/checkout.js"}
        strategy="lazyOnload"
        onLoad={() => setLoaded(true)}
      />
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <PromoCodeBox pricingId={pricingId} currency={currency} applied={promo} onApplied={setPromo} disabled={busy} />
      <Button size="lg" onClick={pay} disabled={busy || !loaded}>
        {busy || !loaded ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <CreditCard className="size-4" aria-hidden />} Pay{" "}
        {formatPaise(payable, currency)} &amp; enrol
      </Button>
      <p className="flex items-center gap-2 text-[12.5px] text-muted">
        <Lock className="size-3.5" aria-hidden /> Secure {magic ? "1-click " : ""}checkout by Razorpay. Access is granted only after the payment is verified.
        {testMode && <span className="mono rounded-full border border-warn/40 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-warn">Test mode</span>}
      </p>
      <p className="text-[12.5px] text-muted">
        Questions before paying? <Link href={`/contact?course=${encodeURIComponent(slug)}`} className="text-fg underline underline-offset-4">Talk to admissions</Link>.
      </p>
    </div>
  );
}

/** "Have a promo code?" — previews the discount (computed by the database) before payment. */
function PromoCodeBox({
  pricingId,
  currency,
  applied,
  onApplied,
  disabled,
}: {
  pricingId: string;
  currency: string;
  applied: PromoQuoteOk | null;
  onApplied: (q: PromoQuoteOk | null) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, start] = useTransition();

  if (applied) {
    return (
      <div className="flex items-start justify-between gap-3 rounded-xl border border-accent/30 bg-accent/[0.06] px-4 py-3 text-[13.5px]" role="status">
        <p>
          <span className="flex items-center gap-2 font-medium text-fg">
            <TicketPercent className="size-4 text-brand" aria-hidden />
            <span className="mono">{applied.code}</span> applied — {formatPaise(applied.discount_paise, currency)} off
          </span>
          <span className="mt-1 block text-muted">
            <span className="line-through">{formatPaise(applied.list_paise, currency)}</span>{" "}
            <span className="text-fg">{formatPaise(applied.final_paise, currency)}</span>
            {applied.description ? ` · ${applied.description}` : ""}
          </span>
        </p>
        <button
          type="button"
          onClick={() => onApplied(null)}
          disabled={disabled}
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12.5px] text-muted hover:bg-ink/5 hover:text-fg"
        >
          <X className="size-3.5" aria-hidden /> Remove
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-[13.5px] text-fg/85 underline underline-offset-4 hover:text-brand">
        Have a promo code?
      </button>
    );
  }

  const apply = () => {
    setError(null);
    start(async () => {
      const res = await quotePromoAction(code, pricingId);
      if (!res.ok) return setError(res.error);
      if (res.data) onApplied(res.data);
    });
  };

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
    >
      <label htmlFor="promo-code" className="block text-[13px] text-fg/85">
        Promo code
      </label>
      <div className="flex gap-2">
        <Input
          id="promo-code"
          name="promo"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={32}
          autoComplete="off"
          spellCheck={false}
          placeholder="e.g. WELCOME10"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "promo-error" : undefined}
          className="mono uppercase"
        />
        <Button type="submit" variant="secondary" disabled={checking || code.trim().length < 3 || disabled}>
          {checking && <Loader2 className="size-4 animate-spin" aria-hidden />} Apply
        </Button>
      </div>
      {error && (
        <p id="promo-error" role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
