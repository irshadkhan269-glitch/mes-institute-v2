import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CalendarCheck, Link2, MessagesSquare, UserCheck } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { BatchList } from "@/components/public/course-ui";
import { listCourses, listOpenCohorts } from "@/lib/data/catalogue";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Live Classes & Events",
  description: "How MES Institute live classes work, and the batches currently taking seat requests.",
};

const STEPS = [
  { icon: CalendarCheck, title: "Request a seat", body: "Choose a batch on the course page. Requesting a seat is free — admissions confirms your place and the next steps." },
  { icon: Link2, title: "Get your schedule", body: "Confirmed students see every session, date and join link in their Student Academy calendar." },
  { icon: MessagesSquare, title: "Learn together", body: "Sessions are interactive: walk-throughs on charts, questions in the moment, and practice with your batch." },
  { icon: UserCheck, title: "Attendance recorded", body: "Attendance is marked for each session, so you and your instructor can see your consistency over the course." },
];

export default async function LiveClassesPage() {
  const [cohorts, courses] = await Promise.all([listOpenCohorts(), listCourses()]);
  const slugById = new Map(courses.map((c) => [c.id, c.slug]));
  const titleById = new Map(courses.map((c) => [c.id, c.title]));
  const byCourse = new Map<string, typeof cohorts>();
  for (const b of cohorts) {
    if (!slugById.has(b.course_id)) continue;
    byCourse.set(b.course_id, [...(byCourse.get(b.course_id) ?? []), b]);
  }

  return (
    <>
      <PageHero
        eyebrow="Live Classes & Events"
        title={
          <>
            Learn live. <span className="text-muted">Ask in the moment.</span>
          </>
        }
        lede="Live batches bring structure and accountability: a fixed schedule, an instructor, and a group of learners working through the same framework."
      />

      <section className="bg-bg-deep py-20 md:py-28" aria-labelledby="how-live">
        <div className="container-x">
          <SectionHeading eyebrow="How it works" title={<span id="how-live">From seat request to session.</span>} />
          <Reveal className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.title} className="panel p-6">
                <div className="flex items-center justify-between">
                  <s.icon className="size-5 text-brand" aria-hidden />
                  <span className="mono text-[11px] text-muted">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-[18px]">{s.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{s.body}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="border-t border-line bg-bg py-20 md:py-28" aria-labelledby="open-batches">
        <div className="container-x">
          <SectionHeading
            eyebrow="Open batches"
            title={<span id="open-batches">Batches taking seat requests</span>}
            lede="Dates, timings and mode as published by admissions. Updated as new batches open."
          />
          <div className="mt-12 space-y-12">
            {byCourse.size === 0 ? (
              <BatchList cohorts={[]} />
            ) : (
              [...byCourse.entries()].map(([courseId, list]) => (
                <div key={courseId}>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-[22px]">{titleById.get(courseId)}</h3>
                    <Link href={`/courses/${slugById.get(courseId)}`} className="inline-flex items-center gap-1.5 text-[14px] text-brand hover:underline">
                      Course details <ArrowUpRight className="size-4" aria-hidden />
                    </Link>
                  </div>
                  <BatchList cohorts={list} courseSlug={slugById.get(courseId)} />
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </>
  );
}
