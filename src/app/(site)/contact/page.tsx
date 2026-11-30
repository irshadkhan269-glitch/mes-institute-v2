import type { Metadata } from "next";
import Link from "next/link";
import { Clock, HelpCircle, Mail, ShieldCheck } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { EnquiryForm } from "@/components/public/EnquiryForm";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "Contact & Enquiry",
  description: "Ask MES Institute admissions about courses, batches, eligibility and the Student Academy.",
};

const COURSE_INTEREST: Record<string, string> = { "30-day-bootcamp": "bootcamp" };

export default async function ContactPage(props: PageProps<"/contact">) {
  const sp = await props.searchParams;
  const course = typeof sp.course === "string" && /^[a-z0-9-]{1,60}$/.test(sp.course) ? sp.course : undefined;
  const interestParam = typeof sp.interest === "string" ? sp.interest : undefined;
  const defaultInterest = (course && COURSE_INTEREST[course]) || interestParam || "general";
  const email = publicEnv.NEXT_PUBLIC_CONTACT_EMAIL || null;

  return (
    <>
      <PageHero
        eyebrow="Contact & Enquiry"
        title={
          <>
            Talk to <span className="text-muted">admissions.</span>
          </>
        }
        lede="Questions about a course, a batch, eligibility or your account? Send a message and our team will reply by email or phone."
      />
      <section className="bg-bg-deep py-16 md:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
          <div className="space-y-8">
            <div className="flex gap-4">
              <Clock className="mt-1 size-5 shrink-0 text-brand" aria-hidden />
              <div>
                <h2 className="text-[19px]">What happens next</h2>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
                  Your enquiry goes straight to our admissions team with a reference number. They&apos;ll contact you using the details you share.
                </p>
              </div>
            </div>
            {email && (
              <div className="flex gap-4">
                <Mail className="mt-1 size-5 shrink-0 text-brand" aria-hidden />
                <div>
                  <h2 className="text-[19px]">Prefer email?</h2>
                  <a href={`mailto:${email}`} className="mt-2 inline-block text-[14.5px] text-brand underline underline-offset-4">
                    {email}
                  </a>
                </div>
              </div>
            )}
            <div className="flex gap-4">
              <HelpCircle className="mt-1 size-5 shrink-0 text-brand" aria-hidden />
              <div>
                <h2 className="text-[19px]">Quick answers</h2>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
                  Many questions about access, payments and certificates are answered in the{" "}
                  <Link href="/help" className="text-brand underline underline-offset-4">
                    Help Center
                  </Link>
                  .
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <ShieldCheck className="mt-1 size-5 shrink-0 text-brand" aria-hidden />
              <div>
                <h2 className="text-[19px]">Education only</h2>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
                  We&apos;re happy to talk about courses and learning. We can&apos;t give advice on specific stocks or investments.
                </p>
              </div>
            </div>
          </div>
          <EnquiryForm defaultInterest={defaultInterest} course={course} source="/contact" />
        </div>
      </section>
    </>
  );
}
