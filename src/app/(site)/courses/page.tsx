import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { CourseCard } from "@/components/public/course-ui";
import { listCourses } from "@/lib/data/catalogue";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Courses & Bootcamps",
  description:
    "MES Institute courses and bootcamps — delivery mode, duration, eligibility and fees shown up front, before you enrol.",
};

const MODES = [
  { k: "Live", d: "Scheduled sessions with an instructor and a batch. Ask questions in the moment, practise together." },
  { k: "Recorded", d: "Self-paced video lessons that remember where you stopped. Learn around your work and family." },
  { k: "Hybrid", d: "Recorded lessons for the foundations, live sessions for discussion, review and practice." },
];

export default async function CoursesPage() {
  const courses = await listCourses();
  const [flagship, ...rest] = courses;

  return (
    <>
      <PageHero
        eyebrow="Courses & Bootcamps"
        title={
          <>
            Structured learning. <span className="text-muted">No guesswork.</span>
          </>
        }
        lede="Every programme shows its delivery mode, duration, eligibility and fee before you enrol — so you know exactly what you're signing up for."
      />

      <section className="bg-bg py-20 md:py-28" aria-labelledby="catalogue-title">
        <div className="container-x">
          <h2 id="catalogue-title" className="sr-only">
            Course catalogue
          </h2>
          {courses.length === 0 ? (
            <div className="panel p-10 text-center">
              <p className="font-display text-[26px] tracking-[-0.03em]">Our first programmes are being prepared.</p>
              <p className="mx-auto mt-3 max-w-md text-muted">Leave your details and we&apos;ll tell you as soon as enrolment opens.</p>
              <Link href="/contact" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-accent px-6 text-[14px] font-medium text-accent-ink">
                Get notified <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
          ) : (
            <Reveal className="grid gap-6">
              {flagship && <CourseCard course={flagship} featured />}
              {rest.length > 0 && (
                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {rest.map((c) => (
                    <CourseCard key={c.id} course={c} />
                  ))}
                </div>
              )}
            </Reveal>
          )}

          {courses.length > 0 && (
            <div className="mt-6 flex flex-col items-start justify-between gap-5 rounded-[28px] border border-dashed border-line-strong p-7 md:flex-row md:items-center md:p-9">
              <div>
                <p className="font-display text-[22px] tracking-[-0.02em]">More programmes are in preparation.</p>
                <p className="mt-2 max-w-xl text-[14.5px] text-muted">
                  Tell us what you want to learn next — new courses are announced to enquirers first.
                </p>
              </div>
              <Link
                href="/contact?interest=general"
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-line-strong px-5 text-[14px] transition-colors hover:border-accent/60 hover:text-brand"
              >
                Get notified <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-line bg-bg-deep py-20 md:py-28">
        <div className="container-x">
          <SectionHeading
            eyebrow="Hybrid Learning Academy"
            title="Three ways to learn. One standard."
            lede="Each course is set up independently as live, recorded or hybrid — whichever suits the subject best."
          />
          <Reveal className="mt-12 grid gap-4 md:grid-cols-3">
            {MODES.map((m, i) => (
              <div key={m.k} className="panel p-7">
                <p className="mono text-[11px] text-brand">0{i + 1}</p>
                <h3 className="mt-4 text-[22px]">{m.k}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{m.d}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>
    </>
  );
}
