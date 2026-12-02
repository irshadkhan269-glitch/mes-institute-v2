import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Award, BadgeCheck, ChevronDown, ClipboardCheck, Clock3, Layers, PlayCircle, Radio, ShieldCheck, Signal, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SectionHeading } from "@/components/site/PageHero";
import { BatchList, CourseArt, deliveryCopy, priceView } from "@/components/public/course-ui";
import { getCourseBySlug, getCourseOutline, listCourses, listOpenCohorts } from "@/lib/data/catalogue";
import { DELIVERY_LABEL, LEVEL_LABEL, formatDuration } from "@/lib/utils";

export const revalidate = 300;

export async function generateStaticParams() {
  const courses = await listCourses();
  return courses.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata(props: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const course = await getCourseBySlug(slug);
  if (!course) return { title: "Course not found" };
  return {
    title: course.title,
    description: course.summary ?? `${course.title} at MES Institute.`,
    openGraph: { title: `${course.title} · MES Institute`, description: course.summary ?? undefined },
  };
}

const RULE_LABEL: Record<string, string> = {
  min_age: "Age requirement",
  prior_course: "Prior course",
  document_verification: "Document verification",
  staff_approval: "Admissions review",
  custom: "Condition",
};

export default async function CoursePage(props: PageProps<"/courses/[slug]">) {
  const { slug } = await props.params;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  const [outline, cohorts] = await Promise.all([getCourseOutline(course.id), listOpenCohorts(course.id)]);
  const price = priceView(course.course_pricing);
  const rules = course.course_eligibility_rules.filter((r) => r.is_active).sort((a, b) => a.sort_order - b.sort_order);
  const lessonCount = outline.reduce((n, m) => n + m.lessons.length, 0);
  const hasBatches = cohorts.length > 0;

  const enrolHref = `/academy/enrol/${course.slug}`;
  const cta =
    price.model === "free"
      ? { label: "Enrol free", href: enrolHref }
      : price.model === "one_time" || price.model === "subscription"
        ? { label: "Enrol & pay securely", href: enrolHref }
        : price.model === "eligibility"
          ? { label: "Check eligibility & apply", href: enrolHref }
          : hasBatches
            ? { label: "Request a seat in a batch", href: "#batches" }
            : { label: "Ask admissions", href: `/contact?course=${course.slug}` };

  const facts = [
    { icon: Radio, label: "Delivery", value: course.delivery ? DELIVERY_LABEL[course.delivery] : "To be announced", note: deliveryCopy(course.delivery) },
    { icon: Clock3, label: "Duration", value: course.duration_label ?? "To be announced" },
    { icon: Signal, label: "Level", value: course.level ? LEVEL_LABEL[course.level] : "All learners" },
    { icon: Layers, label: "Curriculum", value: `${outline.length} modules${lessonCount ? ` · ${lessonCount} lessons` : ""}` },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line bg-bg pb-14 pt-32 md:pb-20 md:pt-40">
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[48%] opacity-60 [mask-image:linear-gradient(90deg,transparent,black_40%)] lg:block">
          <CourseArt seed={course.slug} featured />
        </div>
        <div className="container-x relative">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/courses" className="hover:text-fg">
                  Courses
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="truncate text-fg/80">
                {course.title}
              </li>
            </ol>
          </nav>
          <div className="mt-6 flex flex-wrap gap-2">
            {course.is_flagship && <Badge variant="accent">Flagship programme</Badge>}
            {course.delivery && <Badge>{DELIVERY_LABEL[course.delivery]}</Badge>}
            {course.category && <Badge>{course.category.replace(/[-_]/g, " ")}</Badge>}
          </div>
          <h1 className="display-2 mt-5 max-w-3xl">{course.title}</h1>
          {course.summary && <p className="lede mt-6 max-w-2xl">{course.summary}</p>}
          <dl className="mt-10 grid max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="bg-bg p-5">
                <dt className="flex items-center gap-1.5 text-[12.5px] text-muted">
                  <f.icon className="size-3.5" aria-hidden /> {f.label}
                </dt>
                <dd className="mt-1.5 text-[15px] text-fg">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="bg-bg-deep">
        <div className="container-x grid gap-12 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
          {/* Main column */}
          <div className="min-w-0 space-y-16">
            <section aria-labelledby="about-course">
              <SectionHeading eyebrow="About this course" title={<span id="about-course">What you&apos;ll work through</span>} />
              <div className="prose-mes mt-6 max-w-2xl">
                {course.description ? (
                  course.description.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)
                ) : (
                  <p>
                    {course.summary} The curriculum below lists every module and its published lessons. Delivery: {deliveryCopy(course.delivery).toLowerCase()}.
                  </p>
                )}
              </div>
            </section>

            <section aria-labelledby="curriculum-title" id="curriculum" className="scroll-mt-28">
              <SectionHeading eyebrow="Curriculum" title={<span id="curriculum-title">Module by module</span>} />
              {outline.length === 0 ? (
                <p className="mt-6 text-muted">The detailed curriculum will be published soon.</p>
              ) : (
                <ol className="mt-8 divide-y divide-line overflow-hidden rounded-3xl border border-line">
                  {outline.map((m) => (
                    <li key={m.id} id={`module-${m.position}`}>
                      <details className="group bg-card/60 open:bg-card">
                        <summary className="flex cursor-pointer list-none items-start gap-5 p-5 md:p-6 [&::-webkit-details-marker]:hidden">
                          <span className="mono mt-1 text-[12px] text-brand">{String(m.position).padStart(2, "0")}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-display text-[19px] tracking-[-0.02em] text-fg">{m.title}</span>
                            {m.summary && <span className="mt-1 block text-[14px] leading-relaxed text-muted">{m.summary}</span>}
                          </span>
                          <span className="mono hidden shrink-0 pt-1 text-[11px] text-muted sm:block">
                            {m.lessons.length ? `${m.lessons.length} lesson${m.lessons.length > 1 ? "s" : ""}` : "Lessons soon"}
                          </span>
                          <ChevronDown className="mt-1 size-4 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
                        </summary>
                        <div className="px-5 pb-5 md:px-6 md:pl-[4.25rem]">
                          {m.lessons.length === 0 ? (
                            <p className="text-[14px] text-muted">Lessons for this module will be published during the course.</p>
                          ) : (
                            <ul className="space-y-2">
                              {m.lessons.map((l) => (
                                <li key={l.position} className="flex items-center gap-3 text-[14.5px] text-fg/85">
                                  <PlayCircle className="size-4 shrink-0 text-muted" aria-hidden />
                                  <span className="flex-1">{l.title}</span>
                                  {l.duration_seconds ? <span className="mono text-[11px] text-muted">{formatDuration(l.duration_seconds)}</span> : null}
                                  {l.is_preview && <Badge variant="accent">Preview</Badge>}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </details>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section aria-labelledby="instructor">
              <SectionHeading eyebrow="Instructor" title={<span id="instructor">Who teaches it</span>} />
              <div className="panel mt-8 flex items-start gap-5 p-6 md:p-7">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-line-strong bg-bg-deep">
                  <UserRound className="size-5 text-muted" aria-hidden />
                </span>
                {course.instructor_name ? (
                  <div>
                    <p className="font-display text-[19px]">{course.instructor_name}</p>
                    {course.instructor_bio && <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{course.instructor_bio}</p>}
                  </div>
                ) : (
                  <div>
                    <p className="font-display text-[19px]">Instructor details will be announced</p>
                    <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
                      You&apos;ll see who leads each batch on this page and in your Student Academy before sessions begin.
                    </p>
                  </div>
                )}
              </div>
            </section>

            <section aria-labelledby="completion">
              <SectionHeading eyebrow="Assessments & certificate" title={<span id="completion">How completion works</span>} />
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                <div className="panel p-6 md:p-7">
                  <ClipboardCheck className="size-5 text-brand" aria-hidden />
                  <h3 className="mt-4 text-[19px]">Assessments</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
                    {course.certificate_requires_assessment
                      ? "Multiple-choice assessments check your understanding as you go. Passing the final assessment is part of the completion criteria; each assessment states its pass mark and the number of attempts allowed."
                      : "Multiple-choice quizzes check your understanding as you go. They help you practise and are not required for the certificate."}
                  </p>
                </div>
                <div className="panel p-6 md:p-7">
                  <Award className="size-5 text-brand" aria-hidden />
                  <h3 className="mt-4 text-[19px]">MES Institute certificate</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
                    Complete at least {course.certificate_min_progress}% of the published lessons
                    {course.certificate_requires_challenge && course.challenge_days ? `, log all ${course.challenge_days} days of the trading challenge` : ""}
                    {course.certificate_requires_assessment ? " and pass the final assessment" : ""} to claim a certificate of
                    completion with a unique, verifiable number.
                  </p>
                  <p className="mt-3 text-[12.5px] text-muted">
                    This certificate recognises completion of an MES Institute course. It is not a SEBI or NISM certification.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Enrol card */}
          <aside aria-label="Enrolment" className="lg:sticky lg:top-28 lg:self-start">
            <div className="glass rounded-[28px] p-6 md:p-8">
              <p className="eyebrow">Fee</p>
              <p className="mt-2 font-display text-[32px] leading-none tracking-[-0.03em]">{price.label}</p>
              <p className="mt-2 text-[13.5px] text-muted">{price.detail}</p>

              <dl className="mt-6 space-y-3 border-t border-line pt-5 text-[14px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Access period</dt>
                  <dd className="text-right">{course.access_days ? `${course.access_days} days from enrolment` : "Confirmed at enrolment"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Delivery</dt>
                  <dd className="text-right">{course.delivery ? DELIVERY_LABEL[course.delivery] : "TBA"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Certificate</dt>
                  <dd className="text-right">MES Institute</dd>
                </div>
              </dl>

              <div className="mt-6 rounded-2xl border border-line bg-bg-deep/60 p-4">
                <p className="flex items-center gap-2 text-[13px] font-medium text-fg">
                  <ShieldCheck className="size-4 text-brand" aria-hidden /> Eligibility — read before enrolling
                </p>
                {rules.length > 0 ? (
                  <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-fg/85">
                    {rules.map((r) => (
                      <li key={r.id} className="flex gap-2">
                        <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-muted" aria-hidden />
                        <span>
                          <span className="text-muted">{RULE_LABEL[r.rule_type] ?? "Condition"}: </span>
                          {r.description}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                    {course.eligibility_summary ?? "No eligibility conditions. Anyone with a student account can enrol."}
                  </p>
                )}
                {rules.length > 0 && course.eligibility_summary && <p className="mt-3 text-[13px] text-muted">{course.eligibility_summary}</p>}
              </div>

              <Link
                href={cta.href}
                className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-accent text-[15px] font-medium text-accent-ink shadow-[0_10px_30px_-10px_color-mix(in_srgb,var(--accent)_60%,transparent)] transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]"
              >
                {cta.label} <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href={`/contact?course=${course.slug}`}
                className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line-strong text-[14px] text-fg transition-colors hover:border-accent/60 hover:text-brand"
              >
                Ask admissions <ArrowUpRight className="size-4" aria-hidden />
              </Link>
              <p className="mt-5 text-[12px] leading-relaxed text-muted">
                Creating an account is free. Paid access starts only after your payment is verified. Education only — no
                investment advice.
              </p>
            </div>
          </aside>
        </div>
      </div>

      <section id="batches" aria-labelledby="batches-title" className="scroll-mt-28 border-t border-line bg-bg py-20 md:py-24">
        <div className="container-x">
          <SectionHeading
            eyebrow="Batches"
            title={<span id="batches-title">Batches taking seat requests</span>}
            lede="Requesting a seat doesn't charge you anything. Admissions confirms your seat and the next steps."
          />
          <div className="mt-10">
            <BatchList cohorts={cohorts} courseSlug={course.slug} />
          </div>
        </div>
      </section>
    </>
  );
}
