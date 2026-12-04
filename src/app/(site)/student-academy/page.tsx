import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Award, BarChart3, CalendarDays, ClipboardCheck, Download, PlayCircle } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { AcademyMockup } from "@/components/public/AcademyMockup";

export const metadata: Metadata = {
  title: "Student Academy",
  description:
    "Your MES Institute learning space: courses, recorded lessons that resume where you stopped, live classes, assessments, progress and certificates.",
};

const FEATURES = [
  { icon: PlayCircle, title: "Lessons that remember", body: "Recorded lessons resume where you stopped, module by module. Mark lessons complete and watch your progress build." },
  { icon: CalendarDays, title: "Live classes, organised", body: "Your batch calendar, join links and attendance in one place — no searching through messages for a link." },
  { icon: ClipboardCheck, title: "Assessments with feedback", body: "Multiple-choice checks with clear pass marks and attempt limits, so you know exactly what to revisit." },
  { icon: BarChart3, title: "Progress you can see", body: "Course progress and completion criteria shown plainly, so the next step is always obvious." },
  { icon: Download, title: "Authorised resources", body: "Notes and worksheets for the courses you're enrolled in, downloaded through secure, time-limited links." },
  { icon: Award, title: "Verifiable certificates", body: "Meet the completion criteria and claim an MES Institute certificate with a unique, publicly verifiable number." },
];

export default function StudentAcademyPage() {
  return (
    <>
      <PageHero
        eyebrow="Student Academy"
        title={
          <>
            Your complete <span className="text-muted">learning experience.</span>
          </>
        }
        lede="One place for everything you're studying at MES Institute — lessons, live classes, assessments, progress and certificates."
      >
        <div className="flex flex-wrap gap-3">
          <Link href="/register" className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-medium text-accent-ink hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]">
            Create a free account <ArrowUpRight className="size-4" aria-hidden />
          </Link>
          <Link href="/login" className="glass inline-flex h-12 items-center rounded-full px-6 text-[15px] text-fg hover:border-ink/30">
            Student Login
          </Link>
        </div>
      </PageHero>

      <section className="relative bg-bg-deep py-16 md:py-24" aria-label="Academy preview">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-24 h-72 w-[50rem] -translate-x-1/2 rounded-full bg-accent/[0.06] blur-3xl" />
        <div className="container-x relative max-w-5xl">
          <AcademyMockup />
        </div>
      </section>

      <section className="border-t border-line bg-bg py-20 md:py-28" aria-labelledby="academy-features">
        <div className="container-x">
          <SectionHeading eyebrow="Inside the Academy" title={<span id="academy-features">Built around how people actually learn.</span>} />
          <Reveal className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="panel p-7">
                <f.icon className="size-5 text-brand" aria-hidden />
                <h3 className="mt-5 text-[19px]">{f.title}</h3>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted">{f.body}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="border-t border-line bg-bg-deep py-20 md:py-24">
        <div className="container-x grid gap-10 md:grid-cols-3">
          {[
            ["1", "Create your account", "Register with your email in under a minute. It's free, and it's yours from day one."],
            ["2", "Enrol in a course", "Free courses open instantly. Paid courses open as soon as your payment is verified. Eligibility conditions are shown before you enrol."],
            ["3", "Learn at your rhythm", "Recorded lessons when it suits you, live classes with your batch, and assessments when you're ready."],
          ].map(([n, t, d]) => (
            <div key={n}>
              <p className="mono text-[12px] text-brand">STEP {n}</p>
              <h3 className="mt-3 text-[22px]">{t}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
