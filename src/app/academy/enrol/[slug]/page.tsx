import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getFeatureFlags, primaryPricing, type Pricing } from "@/lib/data/catalogue";
import { DELIVERY_LABEL, LEVEL_LABEL, cn, formatDate, formatPaise } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { AcademyHeader } from "@/components/academy/ui";
import { CancelSeatButton, EligibilityForm, FreeEnrolButton, PayButton, SeatRequestButton } from "@/components/academy/EnrolActions";
import * as razorpay from "@/lib/integrations/payments/razorpay";
import { getMyCourseIds } from "../../_lib/data";

export const metadata: Metadata = { title: "Enrol" };

const MODEL_LABEL: Record<Pricing["model"], string> = { free: "Free", one_time: "One-time fee", subscription: "Subscription", eligibility: "Eligibility-based" };
const SEAT_STATUS: Record<string, string> = { requested: "Seat requested", awaiting_payment: "Awaiting payment", active: "Confirmed", completed: "Completed", cancelled: "Cancelled", rejected: "Not approved" };

export default async function EnrolPage({ params, searchParams }: PageProps<"/academy/enrol/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const access = await requireStudent(`/academy/enrol/${slug}`);
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("*, course_pricing(*), course_eligibility_rules(*)")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (!course) notFound();

  const { ids, enrolments } = await getMyCourseIds(supabase, access.userId);
  if (ids.includes(course.id)) redirect(`/academy/courses/${course.slug}`);

  const [cohortsRes, eligRes, flags] = await Promise.all([
    supabase.from("cohorts").select("id, name, starts_on, ends_on, delivery_mode, schedule_note, location, capacity, status, accepting_requests").eq("course_id", course.id).in("status", ["planned", "open"]).order("starts_on"),
    supabase.from("eligibility_requests").select("id, status, review_note").eq("course_id", course.id).eq("student_id", access.userId).maybeSingle(),
    getFeatureFlags(),
  ]);

  const pricing = primaryPricing(course.course_pricing ?? []);
  const promos = (course.course_pricing ?? []).filter((p) => p.is_active && p.promo_label);
  const rules = (course.course_eligibility_rules ?? []).filter((r) => r.is_active).sort((a, b) => a.sort_order - b.sort_order);
  const elig = eligRes.data;
  const eligibilityCleared = rules.length === 0 || elig?.status === "approved";
  const cohorts = (cohortsRes.data ?? []).filter((c) => c.accepting_requests);
  const myEnrolByCohort = new Map(enrolments.map((e) => [e.cohort_id, e]));
  const paymentsEnabled = razorpay.isConfigured() && Boolean(flags["module.payments"]);
  const preselect = typeof sp.batch === "string" ? sp.batch : null;

  let action: React.ReactNode;
  if (!eligibilityCleared) {
    action = (
      <div className="space-y-4">
        <p className="text-[14.5px] leading-relaxed text-muted">This course has eligibility requirements. Apply for a review first — enrolment opens once you&apos;re approved.</p>
        <EligibilityForm courseId={course.id} slug={course.slug} status={elig?.status === "pending" ? "pending" : elig?.status === "rejected" ? "rejected" : null} />
        {elig?.status === "rejected" && elig.review_note && <p className="text-[13px] text-muted">Reviewer note: {elig.review_note}</p>}
      </div>
    );
  } else if (pricing?.model === "free") {
    action = <FreeEnrolButton courseId={course.id} slug={course.slug} />;
  } else if (pricing?.model === "one_time") {
    action = paymentsEnabled ? (
      <PayButton
        courseId={course.id}
        slug={course.slug}
        pricingId={pricing.id}
        amountPaise={pricing.amount_paise ?? 0}
        currency={pricing.currency}
        testMode={razorpay.isTestMode()}
        magic={Boolean(flags["payments.magic_checkout"])}
      />
    ) : (
      <div className="space-y-4">
        <Alert tone="info" title="Online payment is not enabled yet">Our admissions team will help you enrol and share payment options.</Alert>
        <Button asChild size="lg"><Link href={`/contact?course=${encodeURIComponent(course.slug)}`}>Talk to admissions <ArrowRight className="size-4" aria-hidden /></Link></Button>
      </div>
    );
  } else if (pricing?.model === "subscription") {
    action = (
      <div className="space-y-4">
        <Alert tone="info" title="Subscriptions are coming soon">For now, our admissions team can help you join.</Alert>
        <Button asChild size="lg"><Link href={`/contact?course=${encodeURIComponent(course.slug)}`}>Talk to admissions</Link></Button>
      </div>
    );
  } else if (pricing?.model === "eligibility" && elig?.status === "approved") {
    action = <Alert tone="success" title="Eligibility approved">Your access is being set up. If the course doesn&apos;t appear in My Courses shortly, contact admissions.</Alert>;
  } else if (cohorts.length > 0) {
    action = (
      <ul className="space-y-3">
        {cohorts.map((c) => {
          const mine = myEnrolByCohort.get(c.id);
          return (
            <li key={c.id} className={cn("rounded-2xl border p-5", preselect === c.id ? "border-accent/50 bg-accent/[0.05]" : "border-line")}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-medium text-fg">{c.name}</p>
                  <p className="mt-1 text-[13.5px] text-muted">
                    {c.starts_on ? `Starts ${formatDate(c.starts_on)}` : "Start date to be announced"}
                    {c.schedule_note ? ` · ${c.schedule_note}` : ""}
                    {c.delivery_mode ? ` · ${c.delivery_mode === "in_person" ? "In person" : c.delivery_mode === "online" ? "Online" : "Hybrid"}` : ""}
                    {c.location ? ` · ${c.location}` : ""}
                  </p>
                </div>
                {mine && mine.status !== "cancelled" ? (
                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <Badge variant={mine.status === "active" ? "accent" : "warn"}>{SEAT_STATUS[mine.status] ?? mine.status}</Badge>
                    {mine.status === "requested" && <CancelSeatButton enrolmentId={mine.id} slug={course.slug} />}
                  </div>
                ) : (
                  <SeatRequestButton cohortId={c.id} slug={course.slug} label={mine?.status === "cancelled" ? "Request again" : "Request a seat"} />
                )}
              </div>
            </li>
          );
        })}
        <li className="text-[13px] leading-relaxed text-muted">A seat request isn&apos;t a payment. Admissions confirms seats and shares fees and next steps before anything is charged.</li>
      </ul>
    );
  } else {
    action = (
      <div className="space-y-4">
        <Alert tone="info" title="Enrolment opens soon">There&apos;s no open batch or online enrolment for this course right now.</Alert>
        <Button asChild size="lg"><Link href={`/contact?course=${encodeURIComponent(course.slug)}`}>Get notified by admissions</Link></Button>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <AcademyHeader eyebrow="Enrolment" title={course.title} lede={course.summary ?? undefined} />
      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <section aria-labelledby="disclosure" className="panel p-6 md:p-8">
          <h2 id="disclosure" className="flex items-center gap-2 font-display text-[19px] tracking-[-0.02em]"><ShieldCheck className="size-5 text-brand" aria-hidden />Before you enrol</h2>
          <dl className="mt-6 divide-y divide-line">
            <div className="grid gap-1 py-4 sm:grid-cols-[150px_1fr]">
              <dt className="eyebrow pt-0.5">Fee</dt>
              <dd className="text-[14.5px] text-fg">
                {pricing ? (
                  <>
                    {MODEL_LABEL[pricing.model]}
                    {pricing.model === "one_time" || pricing.model === "subscription" ? ` · ${formatPaise(pricing.amount_paise, pricing.currency)}${pricing.billing_interval ? ` / ${pricing.billing_interval}` : ""}` : ""}
                    {pricing.compare_at_paise && pricing.amount_paise && pricing.compare_at_paise > pricing.amount_paise ? <span className="ml-2 text-muted line-through">{formatPaise(pricing.compare_at_paise, pricing.currency)}</span> : null}
                  </>
                ) : (
                  <span className="text-muted">Shared by admissions before you confirm a seat</span>
                )}
                {promos.length > 0 && (
                  <span className="mt-1 block text-[13px] text-muted">
                    Offer: {promos.map((p) => `${p.promo_label}${p.valid_until ? ` (until ${formatDate(p.valid_until)})` : ""}`).join(" · ")}
                  </span>
                )}
              </dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[150px_1fr]">
              <dt className="eyebrow pt-0.5">Eligibility</dt>
              <dd className="text-[14.5px] text-fg">
                {rules.length === 0 ? (
                  "Open to all learners"
                ) : (
                  <ul className="space-y-1.5">
                    {rules.map((r) => <li key={r.id} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{r.description}</li>)}
                  </ul>
                )}
                {course.eligibility_summary && <p className="mt-2 text-[13.5px] text-muted">{course.eligibility_summary}</p>}
              </dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[150px_1fr]">
              <dt className="eyebrow pt-0.5">Delivery</dt>
              <dd className="text-[14.5px] text-fg">{[course.delivery && DELIVERY_LABEL[course.delivery], course.duration_label, course.level && LEVEL_LABEL[course.level]].filter(Boolean).join(" · ") || "To be announced"}</dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[150px_1fr]">
              <dt className="eyebrow pt-0.5">Access period</dt>
              <dd className="text-[14.5px] text-fg">{course.access_days ? `${course.access_days} days from enrolment` : "Confirmed at enrolment"}</dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[150px_1fr]">
              <dt className="eyebrow pt-0.5">Certificate</dt>
              <dd className="text-[14.5px] text-fg">
                Complete {course.certificate_min_progress}% of lessons{course.certificate_requires_challenge && course.challenge_days ? `, log all ${course.challenge_days} days of the trading challenge` : ""}{course.certificate_requires_assessment ? " and pass the final assessment" : ""}. MES Institute certificate — not a SEBI or NISM certification.
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-[12.5px] leading-relaxed text-muted">MES Institute provides education only — no tips, advice or guaranteed outcomes. See our <Link href="/legal#refunds" className="text-fg underline underline-offset-4">refund policy</Link>.</p>
        </section>
        <section aria-labelledby="enrol-action" className="space-y-5">
          <h2 id="enrol-action" className="font-display text-[19px] tracking-[-0.02em]">{cohorts.length > 0 && !pricing && eligibilityCleared ? "Choose a batch" : "Enrol"}</h2>
          {action}
        </section>
      </div>
    </div>
  );
}
