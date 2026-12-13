import Link from "next/link";
import { ArrowRight, ArrowUpRight, Ban, BadgeCheck, FlaskConical, LineChart, MonitorPlay, ShieldCheck, Sparkles } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/PageHero";
import type { CatalogueCourse, Cohort, Pricing } from "@/lib/data/catalogue";
import { DELIVERY_LABEL, LEVEL_LABEL, formatDate, formatPaise } from "@/lib/utils";

const PILLARS = [
  {
    n: "01",
    icon: Sparkles,
    title: "Practical learning",
    body: "Every concept is shown on a chart, practised in the Lab and checked with an assessment — not left as theory.",
  },
  {
    n: "02",
    icon: LineChart,
    title: "Market analysis",
    body: "A repeatable framework for trend, levels, volume and risk, so you know why a chart looks the way it does.",
  },
  {
    n: "03",
    icon: MonitorPlay,
    title: "Technology-led practice",
    body: "Live classes, recorded lessons that remember where you stopped, a simulated terminal and progress you can see.",
  },
];

export function ApproachSection() {
  return (
    <section aria-labelledby="approach-heading" className="relative bg-bg-deep py-24 md:py-36">
      <div className="container-x">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <SectionHeading
              eyebrow="How we teach"
              title={
                <span id="approach-heading">
                  Logic first. <span className="text-muted">Then practice. Then confidence.</span>
                </span>
              }
              lede="MES Institute is built for learners who want to understand markets, not chase them. The method is the same from your first candle to your last assessment."
            />
          </div>
          <Reveal className="grid gap-4 sm:grid-cols-1" x={80} y={0} stagger={0.15} duration={1.0} ease="power3.out">
            {PILLARS.map(({ n, icon: Icon, title, body }) => (
              <div key={n} className="panel group relative flex gap-6 overflow-hidden p-7 md:p-9 will-change-[transform,opacity]">
                <span className="mono text-[12px] text-brand">{n}</span>
                <div>
                  <h3 className="flex items-center gap-3 text-[24px] tracking-[-0.03em] md:text-[28px]">
                    {title}
                    <Icon className="size-5 text-muted transition-colors group-hover:text-brand" aria-hidden />
                  </h3>
                  <p className="mt-3 max-w-xl text-[15.5px] leading-relaxed text-muted">{body}</p>
                </div>
              </div>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function priceLabel(p: Pricing | null) {
  if (!p) return { value: "On enquiry", note: "Fee shared by our admissions team" };
  if (p.model === "free") return { value: "Free", note: p.label };
  if (p.model === "eligibility") return { value: "Eligibility-based", note: "Conditions disclosed before enrolment" };
  return { value: formatPaise(p.amount_paise, p.currency), note: p.model === "subscription" ? `per ${p.billing_interval}` : "One-time fee" };
}

export function FlagshipSection({
  course,
  pricing,
  moduleCount,
  nextBatch,
}: {
  course: CatalogueCourse;
  pricing: Pricing | null;
  moduleCount: number;
  nextBatch: Cohort | null;
}) {
  const price = priceLabel(pricing);
  const facts = [
    ["Delivery", course.delivery ? DELIVERY_LABEL[course.delivery] : "To be announced"],
    ["Duration", course.duration_label ?? "To be announced"],
    ["Level", course.level ? LEVEL_LABEL[course.level] : "All levels"],
    ["Curriculum", `${moduleCount} modules`],
  ];
  return (
    <section aria-labelledby="flagship-heading" className="relative overflow-hidden border-y border-line bg-bg py-24 md:py-32">
      <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_65%)]" />
      <div className="container-x relative">
        <div className="grid items-end gap-12 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden /> Flagship programme
            </p>
            <h2 id="flagship-heading" className="display-2 mt-5 max-w-[14ch]">
              {course.title}
            </h2>
            {course.summary && <p className="lede mt-6 max-w-xl">{course.summary}</p>}
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/courses/${course.slug}`}
                className="group inline-flex h-[52px] items-center justify-center gap-3 rounded-full bg-accent pl-7 pr-2 text-[15px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]"
              >
                View the programme
                <span className="flex size-9 items-center justify-center rounded-full bg-accent-ink text-brand transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="size-4" aria-hidden />
                </span>
              </Link>
              <Link href={`/contact?course=${course.slug}`} className="glass inline-flex h-[52px] items-center justify-center gap-2 rounded-full px-7 text-[15px] text-fg hover:border-ink/30">
                Ask admissions <ArrowUpRight className="size-4 text-muted" aria-hidden />
              </Link>
            </div>
          </div>

          <Reveal className="glass rounded-[28px] p-6 md:p-8" stagger={0.05}>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-6">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="eyebrow">{k}</dt>
                  <dd className="mt-2 font-display text-[20px] tracking-[-0.02em] text-fg">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-7 flex items-end justify-between gap-4 border-t border-line pt-6">
              <div>
                <p className="eyebrow">Fee</p>
                <p className="mt-2 font-display text-[28px] tracking-[-0.03em] text-fg">{price.value}</p>
                <p className="text-[12.5px] text-muted">{price.note}</p>
              </div>
              {nextBatch && (
                <div className="text-right">
                  <p className="eyebrow">Next open batch</p>
                  <p className="mt-2 text-[14.5px] text-fg">{nextBatch.name}</p>
                  <p className="mono text-[11.5px] text-muted">
                    {nextBatch.starts_on ? `Starts ${formatDate(nextBatch.starts_on)}` : "Dates to be announced"}
                  </p>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

const COMMITMENTS = [
  { icon: Ban, title: "No tips. No calls.", body: "We teach how to analyse — we never tell you what to buy or sell." },
  { icon: ShieldCheck, title: "No profit promises", body: "Markets carry risk. We teach risk management, not guaranteed returns." },
  { icon: FlaskConical, title: "Practice is simulated", body: "The Trading Lab uses simulated data and never places real orders." },
  { icon: BadgeCheck, title: "Honest credentials", body: "MES Institute certificates recognise our courses — they are not SEBI or NISM certifications." },
];

export function TrustSection() {
  return (
    <section aria-labelledby="trust-heading" className="bg-bg-deep py-24 md:py-36">
      <div className="container-x">
        <SectionHeading
          align="center"
          eyebrow="Education, not advice"
          title={<span id="trust-heading">A clear line between learning and advice.</span>}
          lede="Stock market education should make you more careful, not more reckless. These commitments apply to every course, class and page."
        />
        <Reveal className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" stagger={0.08}>
          {COMMITMENTS.map(({ icon: Icon, title, body }) => (
            <div key={title} className="panel p-7">
              <span className="flex size-11 items-center justify-center rounded-2xl border border-accent/25 bg-accent/[0.07] text-brand">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-6 text-[20px] tracking-[-0.02em]">{title}</h3>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

export function ClosingCta() {
  return (
    <section aria-labelledby="cta-heading" className="relative overflow-hidden bg-bg-deep pb-28 md:pb-36">
      <div className="container-x">
        <div data-theme="dark" className="relative overflow-hidden rounded-[36px] border border-ink/[0.09] bg-[linear-gradient(135deg,var(--card-2)_0%,var(--card)_55%,var(--bg-deep)_100%)] px-6 py-16 md:px-16 md:py-24">
          <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_85%_20%,black,transparent_60%)]" />
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full bg-accent/[0.12] blur-[90px]" />
          {/* Neon rupee: the outline artwork on a clear background, with a green glow added around it. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- decorative artwork */}
          <img
            src="/media/rupee-neon.png"
            alt=""
            aria-hidden
            width={753}
            height={1143}
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute right-[4%] top-1/2 hidden h-[78%] w-auto -translate-y-1/2 select-none [filter:brightness(1.12)_drop-shadow(0_0_6px_rgba(57,226,122,0.85))_drop-shadow(0_0_26px_rgba(57,226,122,0.45))_drop-shadow(0_0_70px_rgba(57,226,122,0.28))] md:block lg:right-[9%]"
          />
          <div className="relative max-w-2xl">
            <h2 id="cta-heading" className="display-2">
              Start with the fundamentals. <span className="text-muted">Build from there.</span>
            </h2>
            <p className="lede mt-6 max-w-lg">
              Create your free Student Academy account in under a minute, then choose the programme that fits where you
              are today.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="group inline-flex h-[52px] items-center justify-center gap-3 rounded-full bg-accent pl-7 pr-2 text-[15px] font-medium text-accent-ink hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]"
              >
                Create free account
                <span className="flex size-9 items-center justify-center rounded-full bg-accent-ink text-brand transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="size-4" aria-hidden />
                </span>
              </Link>
              <Link href="/contact" className="glass inline-flex h-[52px] items-center justify-center gap-2 rounded-full px-7 text-[15px] text-fg hover:border-ink/30">
                Talk to admissions <ArrowUpRight className="size-4 text-muted" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
