import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3, Layers, MapPin, Radio, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CatalogueCourse, Cohort, Pricing } from "@/lib/data/catalogue";
import { primaryPricing } from "@/lib/data/catalogue";
import { mulberry32 } from "@/components/home/hero/market-data";
import { DELIVERY_LABEL, LEVEL_LABEL, cn, formatDate, formatPaise } from "@/lib/utils";

export type PriceView = { label: string; detail: string; model: Pricing["model"] | "enquire" };

/** Honest price display: shows only what is configured in the database. */
export function priceView(pricing: Pricing[]): PriceView {
  const p = primaryPricing(pricing);
  if (!p) return { label: "Fee shared on enquiry", detail: "The fee hasn't been published online yet — ask admissions.", model: "enquire" };
  switch (p.model) {
    case "free":
      return { label: "Free", detail: p.promo_label ?? "Free to join with a student account", model: "free" };
    case "eligibility":
      return { label: "Eligibility-based", detail: "Access is granted once eligibility is verified", model: "eligibility" };
    case "subscription":
      return {
        label: `${formatPaise(p.amount_paise, p.currency)} / ${p.billing_interval ?? "period"}`,
        detail: p.promo_label ?? "Subscription",
        model: "subscription",
      };
    default:
      return { label: formatPaise(p.amount_paise, p.currency), detail: p.promo_label ?? "One-time payment", model: "one_time" };
  }
}

const DELIVERY_COPY: Record<string, string> = {
  live: "Scheduled live sessions with a batch",
  recorded: "Self-paced recorded lessons",
  hybrid: "Recorded lessons + live sessions",
};

export function deliveryCopy(d: string | null) {
  return d ? DELIVERY_COPY[d] ?? DELIVERY_LABEL[d] : "Delivery mode to be announced";
}

export function CourseCard({ course, featured = false }: { course: CatalogueCourse; featured?: boolean }) {
  const price = priceView(course.course_pricing);
  const rules = course.course_eligibility_rules.filter((r) => r.is_active);
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[28px] border border-line bg-card transition-colors hover:border-accent/40",
        featured && "lg:flex-row",
      )}
    >
      <div className={cn("relative overflow-hidden border-b border-line bg-bg-deep", featured ? "lg:w-[46%] lg:border-b-0 lg:border-r" : "")}>
        <CourseArt seed={course.slug} featured={featured} />
        <div className="absolute left-5 top-5 flex flex-wrap gap-2">
          {course.is_flagship && <Badge variant="accent">Flagship</Badge>}
          {course.delivery && <Badge className="bg-bg-deep/70 backdrop-blur">{DELIVERY_LABEL[course.delivery]}</Badge>}
        </div>
      </div>
      <div className={cn("flex flex-1 flex-col p-6 md:p-8", featured && "lg:p-10")}>
        <p className="eyebrow">{course.category ? course.category.replace(/[-_]/g, " ") : "Course"}</p>
        <h3 className={cn("mt-3 font-display tracking-[-0.03em] text-fg", featured ? "text-[30px] leading-[1.05] md:text-[40px]" : "text-[24px] leading-tight")}>
          {course.title}
        </h3>
        {course.summary && <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">{course.summary}</p>}

        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-6 text-[13.5px] sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          <Fact icon={Radio} label="Delivery" value={course.delivery ? DELIVERY_LABEL[course.delivery] : "TBA"} />
          <Fact icon={Clock3} label="Duration" value={course.duration_label ?? "TBA"} />
          <Fact icon={Layers} label="Modules" value={String(course.course_modules.length)} />
          <Fact icon={Users} label="Level" value={course.level ? LEVEL_LABEL[course.level] : "All learners"} />
        </dl>

        <p className="mt-6 text-[13px] leading-relaxed text-muted">
          <span className="text-fg/85">Eligibility: </span>
          {rules.length > 0
            ? `${rules.length} condition${rules.length > 1 ? "s" : ""} — listed on the course page before you enrol.`
            : course.eligibility_summary ?? "Open to all learners. No prior experience required unless stated on the course page."}
        </p>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-8">
          <div>
            <p className="eyebrow">Fee</p>
            <p className="mt-1 font-display text-[22px] tracking-[-0.02em] text-fg">{price.label}</p>
          </div>
          <Link
            href={`/courses/${course.slug}`}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-fg px-5 text-[14px] font-medium text-bg-deep transition-colors hover:bg-accent"
          >
            View course <ArrowUpRight className="size-4" aria-hidden />
            <span className="absolute inset-0" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}

function Fact({ icon: Icon, label, value }: { icon: typeof Clock3; label: string; value: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-muted">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="mt-1 text-fg">{value}</dd>
    </div>
  );
}

/** Generative course artwork: a candlestick strip unique to each course slug. */
/** Deterministic candle path for a slug (pure, so it renders identically on server and client). */
function artCandles(seed: string, n: number) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = mulberry32(h >>> 0);
  const out: { i: number; o: number; c: number; hi: number; lo: number }[] = [];
  let v = 50;
  for (let i = 0; i < n; i++) {
    const o = v;
    v = Math.max(15, Math.min(85, v + (rand() - 0.38) * 9));
    out.push({ i, o, c: v, hi: Math.max(o, v) + rand() * 6, lo: Math.min(o, v) - rand() * 6 });
  }
  return out;
}

export function CourseArt({ seed, featured = false }: { seed: string; featured?: boolean }) {
  const n = featured ? 26 : 18;
  const candles = artCandles(seed, n);
  const W = 400;
  const H = featured ? 300 : 200;
  const step = W / (n + 1);
  const y = (p: number) => H - 24 - (p / 100) * (H - 48);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn("block w-full", featured ? "aspect-[4/3] lg:h-full" : "aspect-[2/1]")} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <pattern id={`g-${seed}`} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="color-mix(in srgb, var(--accent) 7%, transparent)" />
        </pattern>
        <linearGradient id={`f-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--brand)" stopOpacity="0.18" />
          <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#g-${seed})`} />
      <path
        d={`M${step},${y(candles[0].c)} ${candles.map((k) => `L${step * (k.i + 1)},${y(k.c)}`).join(" ")} L${step * n},${H} L${step},${H} Z`}
        fill={`url(#f-${seed})`}
      />
      {candles.map((k) => {
        const up = k.c >= k.o;
        const x = step * (k.i + 1);
        return (
          <g key={k.i} className="transition-transform duration-500 group-hover:-translate-y-0.5">
            <line x1={x} x2={x} y1={y(k.hi)} y2={y(k.lo)} stroke="var(--muted)" strokeOpacity="0.5" />
            <rect x={x - step * 0.28} y={y(Math.max(k.o, k.c))} width={step * 0.56} height={Math.max(2, Math.abs(y(k.o) - y(k.c)))} rx="1.5" fill={up ? "var(--profit)" : "var(--loss)"} />
          </g>
        );
      })}
    </svg>
  );
}

export function BatchList({ cohorts, courseSlug, showCourseCta = true }: { cohorts: Cohort[]; courseSlug?: string; showCourseCta?: boolean }) {
  if (cohorts.length === 0) {
    return (
      <div className="panel p-6 text-[14.5px] text-muted md:p-8">
        No batch is taking seat requests right now. New batches are announced here first —{" "}
        <Link href={courseSlug ? `/contact?course=${courseSlug}` : "/contact"} className="text-brand underline underline-offset-2">
          ask admissions to notify you
        </Link>
        .
      </div>
    );
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {cohorts.map((b) => (
        <li key={b.id} className="panel flex flex-col p-6 md:p-7">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-[20px] tracking-[-0.02em]">{b.name}</h3>
            <Badge variant={b.status === "open" ? "accent" : "default"}>{b.status === "open" ? "Open" : "Planned"}</Badge>
          </div>
          <dl className="mt-5 grid gap-3 text-[14px]">
            <div className="flex items-center gap-2.5 text-fg/85">
              <CalendarDays className="size-4 text-muted" aria-hidden />
              <dt className="sr-only">Dates</dt>
              <dd>
                {b.starts_on ? formatDate(b.starts_on) : "Start date TBA"}
                {b.ends_on ? ` – ${formatDate(b.ends_on)}` : ""}
              </dd>
            </div>
            {b.schedule_note && (
              <div className="flex items-center gap-2.5 text-fg/85">
                <Clock3 className="size-4 text-muted" aria-hidden />
                <dt className="sr-only">Schedule</dt>
                <dd>{b.schedule_note}</dd>
              </div>
            )}
            <div className="flex items-center gap-2.5 text-fg/85">
              <MapPin className="size-4 text-muted" aria-hidden />
              <dt className="sr-only">Mode</dt>
              <dd>
                {b.delivery_mode === "in_person" ? "In person" : b.delivery_mode === "online" ? "Online" : "Hybrid"}
                {b.location ? ` · ${b.location}` : ""}
              </dd>
            </div>
            {b.capacity && (
              <div className="flex items-center gap-2.5 text-fg/85">
                <Users className="size-4 text-muted" aria-hidden />
                <dt className="sr-only">Capacity</dt>
                <dd>{b.capacity} seats in the batch</dd>
              </div>
            )}
          </dl>
          {showCourseCta && courseSlug && (
            <Link
              href={`/academy/enrol/${courseSlug}?batch=${b.id}`}
              className="mt-6 inline-flex h-11 w-fit items-center gap-2 rounded-full border border-line-strong px-5 text-[14px] text-fg transition-colors hover:border-accent/60 hover:text-brand"
            >
              Request a seat <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
