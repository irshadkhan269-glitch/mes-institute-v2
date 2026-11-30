import type { Metadata } from "next";
import { FileWarning } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { LEGAL_SECTIONS } from "@/content/legal";

export const metadata: Metadata = {
  title: "Legal & Policies",
  description: "MES Institute terms of use, privacy, refunds, education disclaimer, certificate and cookie policies.",
};

export default function LegalPage() {
  return (
    <>
      <PageHero
        eyebrow="Legal & Policies"
        title={
          <>
            The fine print, <span className="text-muted">in plain words.</span>
          </>
        }
        lede="How we run the platform, handle your data and describe what we do — and don't do."
      >
        <div className="flex max-w-2xl items-start gap-3 rounded-2xl border border-warn/40 bg-warn/10 p-4 text-[14px] text-fg/90" role="note">
          <FileWarning className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
          <p>
            <strong className="font-medium">Draft — to be reviewed by MES Institute&apos;s legal counsel before launch.</strong> Items in
            [square brackets] are placeholders awaiting confirmed details.
          </p>
        </div>
      </PageHero>
      <section className="bg-bg-deep py-16 md:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[240px_minmax(0,1fr)]">
          <nav aria-label="Policies" className="lg:sticky lg:top-28 lg:self-start">
            <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
              {LEGAL_SECTIONS.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="block rounded-full border border-line px-4 py-2 text-[13.5px] text-muted transition-colors hover:text-fg lg:rounded-lg lg:border-0 lg:px-3">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="max-w-3xl space-y-16">
            {LEGAL_SECTIONS.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-28">
                <p className="eyebrow">{s.updated}</p>
                <h2 id={`${s.id}-title`} className="display-3 mt-3">
                  {s.title}
                </h2>
                <div className="prose-mes mt-6">
                  {s.paragraphs.map((p, i) =>
                    typeof p === "string" ? (
                      <p key={i}>{p}</p>
                    ) : (
                      <ul key={i}>
                        {p.list.map((li) => (
                          <li key={li}>{li}</li>
                        ))}
                      </ul>
                    ),
                  )}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
