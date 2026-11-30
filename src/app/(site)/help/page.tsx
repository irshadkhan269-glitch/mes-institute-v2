import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { FaqAccordion } from "@/components/public/FaqAccordion";
import { FAQ_GROUPS } from "@/content/faqs";

export const metadata: Metadata = {
  title: "FAQs & Help Center",
  description: "Answers about MES Institute accounts, courses, delivery modes, payments, certificates and the Trading Practice Lab.",
};

export default function HelpPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_GROUPS.flatMap((g) => g.items).map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  return (
    <>
      <PageHero
        eyebrow="FAQs & Help Center"
        title={
          <>
            Answers, <span className="text-muted">straight.</span>
          </>
        }
        lede="Accounts, courses, payments, certificates and the Lab. If your question isn't here, our team is one message away."
      />
      <section className="bg-bg-deep py-16 md:py-24">
        <div className="container-x">
          <FaqAccordion groups={FAQ_GROUPS} />
          <div className="mt-16 flex flex-col items-start justify-between gap-5 rounded-[28px] border border-line p-7 md:flex-row md:items-center md:p-9">
            <div>
              <p className="font-display text-[22px] tracking-[-0.02em]">Still need help?</p>
              <p className="mt-1.5 text-[14.5px] text-muted">Send us a message and we&apos;ll reply by email or phone.</p>
            </div>
            <Link href="/contact" className="inline-flex h-11 items-center gap-2 rounded-full bg-fg px-5 text-[14px] font-medium text-bg-deep hover:bg-accent">
              Contact & Enquiry <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
