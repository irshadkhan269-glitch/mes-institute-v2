import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Ban, BookOpen, Cpu, LineChart, Scale, ShieldCheck } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";

export const metadata: Metadata = {
  title: "About MES Institute",
  description:
    "MES Institute is a premium, technology-driven stock market education institute for learners from beginner to advanced. Education — never advice.",
};

const PILLARS = [
  {
    icon: BookOpen,
    n: "01",
    title: "Practical learning",
    body: "Concepts are taught the way they're used: on real chart structures, with worked examples and exercises after every idea. You leave each module able to do something, not just define it.",
  },
  {
    icon: LineChart,
    n: "02",
    title: "Market analysis",
    body: "A repeatable framework — trend, levels, confirmation, risk — applied step by step. We teach how analysts reason, including when the answer is ‘not enough evidence’.",
  },
  {
    icon: Cpu,
    n: "03",
    title: "Technology",
    body: "A Student Academy that remembers where you stopped, a Trading Practice Lab on simulated data, and assessments that show exactly what to revisit.",
  },
];

const PRINCIPLES = [
  { icon: ShieldCheck, title: "Education, not advice", body: "We teach how markets work and how to analyse them. We don't give buy or sell calls, tips, research recommendations or portfolio advice." },
  { icon: Ban, title: "No profit promises", body: "No one can guarantee returns in securities markets. You will never see guaranteed-profit claims or cherry-picked results from us." },
  { icon: Scale, title: "Risk before reward", body: "Every strategy discussion starts with what happens if it's wrong. Position sizing and discipline are core modules, not footnotes." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About MES Institute"
        title={
          <>
            We teach the logic <span className="text-muted">behind the market.</span>
          </>
        }
        lede="MES Institute is a technology-driven stock market education institute for learners at every stage — from the first candlestick to a structured, disciplined analysis process."
      />

      <section className="bg-bg-deep py-20 md:py-28" aria-labelledby="approach">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <SectionHeading
            eyebrow="Our approach"
            title={<span id="approach">Understanding first. Then practice. Then discipline.</span>}
            lede="Markets reward people who can explain their decisions. Our curriculum is built so that every idea is understood, tested and practised before the next one arrives."
          />
          <Reveal className="grid gap-4">
            {PILLARS.map((p) => (
              <div key={p.n} className="panel flex gap-6 p-6 md:p-8">
                <span className="mono pt-1 text-[12px] text-brand">{p.n}</span>
                <div>
                  <h3 className="flex items-center gap-2.5 text-[22px]">
                    <p.icon className="size-5 text-muted" aria-hidden /> {p.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{p.body}</p>
                </div>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="border-t border-line bg-bg py-20 md:py-28" aria-labelledby="academy-model">
        <div className="container-x">
          <SectionHeading
            eyebrow="Hybrid Learning Academy"
            title={<span id="academy-model">Live, recorded or both — chosen per course.</span>}
            lede="Some topics are best learned live, in a batch, with questions in the moment. Others are best absorbed at your own pace. Each MES course is set up in the format that suits it."
          />
          <Reveal className="mt-12 grid gap-px overflow-hidden rounded-[28px] border border-line bg-line md:grid-cols-3">
            {[
              ["Live", "Scheduled sessions, batch calendar, instructor interaction and recorded attendance."],
              ["Recorded", "Structured video lessons with resume, progress tracking and downloadable resources."],
              ["Hybrid", "Recorded foundations plus live sessions for review, application and practice."],
            ].map(([k, d]) => (
              <div key={k} className="bg-bg p-7 md:p-9">
                <p className="font-display text-[28px] tracking-[-0.03em]">{k}</p>
                <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{d}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="border-t border-line bg-bg-deep py-20 md:py-28" aria-labelledby="principles">
        <div className="container-x">
          <SectionHeading eyebrow="Principles" title={<span id="principles">What we will — and won&apos;t — do.</span>} />
          <Reveal className="mt-12 grid gap-4 md:grid-cols-3">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="panel p-7">
                <p.icon className="size-5 text-brand" aria-hidden />
                <h3 className="mt-5 text-[20px]">{p.title}</h3>
                <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{p.body}</p>
              </div>
            ))}
          </Reveal>
          <p className="mt-10 max-w-3xl text-[13.5px] leading-relaxed text-muted">
            MES Institute is an education provider. Unless registration documentation is published on this website, MES Institute is not
            registered with SEBI as an investment adviser or research analyst, and its courses and certificates are not SEBI or NISM
            certifications.
          </p>
        </div>
      </section>

      <section className="border-t border-line bg-bg py-20 md:py-24">
        <div className="container-x flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <h2 className="display-3 max-w-2xl">Start with the flagship: thirty days, one framework.</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/courses/30-day-bootcamp" className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-medium text-accent-ink hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]">
              Explore the Bootcamp <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            <Link href="/contact" className="glass inline-flex h-12 items-center rounded-full px-6 text-[15px] text-fg hover:border-ink/30">
              Talk to admissions
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
