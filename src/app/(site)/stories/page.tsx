import type { Metadata } from "next";
import { BadgeCheck, FileSignature, MessageSquareQuote, ShieldOff } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/site/PageHero";
import { EnquiryForm } from "@/components/public/EnquiryForm";

export const metadata: Metadata = {
  title: "Student Stories & Reviews",
  description: "Verified experiences from MES Institute learners — published only with written consent and never with profit claims.",
};

const POLICY = [
  { icon: BadgeCheck, title: "Verified enrolment", body: "Every story is matched to a real MES Institute enrolment before it's considered." },
  { icon: FileSignature, title: "Written consent", body: "Nothing is published without the learner's written consent — including their name and photo." },
  { icon: ShieldOff, title: "No profit claims", body: "We don't publish trading results, returns or income claims. Stories focus on learning, not money." },
];

export default function StoriesPage() {
  return (
    <>
      <PageHero
        eyebrow="Student Stories & Reviews"
        title={
          <>
            Real learners. <span className="text-muted">Verified, or not at all.</span>
          </>
        }
        lede="We'd rather show an empty wall than an invented quote. Here's how stories reach this page."
      />

      <section className="bg-bg-deep py-20 md:py-24" aria-labelledby="story-policy">
        <div className="container-x">
          <SectionHeading eyebrow="Our standard" title={<span id="story-policy">Three rules for every story.</span>} />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {POLICY.map((p) => (
              <div key={p.title} className="panel p-7">
                <p.icon className="size-5 text-brand" aria-hidden />
                <h3 className="mt-5 text-[19px]">{p.title}</h3>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted">{p.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-center justify-center rounded-[28px] border border-dashed border-line-strong px-6 py-16 text-center">
            <MessageSquareQuote className="size-8 text-muted" aria-hidden />
            <p className="mt-5 font-display text-[24px] tracking-[-0.02em]">The first verified stories will appear here.</p>
            <p className="mt-2 max-w-md text-[14.5px] text-muted">
              As learners complete their courses and give consent, their experiences will be published on this page.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-bg py-20 md:py-28" aria-labelledby="share-story">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          <SectionHeading
            eyebrow="For MES learners"
            title={<span id="share-story">Share your experience.</span>}
            lede="Tell us what you learned and how you use it. We'll verify your enrolment and ask for written consent before anything is published."
          />
          <EnquiryForm variant="story" source="/stories" />
        </div>
      </section>
    </>
  );
}
