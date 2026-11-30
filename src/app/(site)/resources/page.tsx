import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { ARTICLES } from "@/content/articles";

export const metadata: Metadata = {
  title: "Learning Resources & Blog",
  description: "Plain-language explainers on candlesticks, support and resistance, trend structure and risk — from MES Institute.",
};

export default function ResourcesPage() {
  const [lead, ...rest] = ARTICLES;
  return (
    <>
      <PageHero
        eyebrow="Learning Resources"
        title={
          <>
            Clear explainers. <span className="text-muted">No hype.</span>
          </>
        }
        lede="Short, accurate guides to the ideas our courses are built on. Read one, then practise it in the Trading Lab."
      />
      <section className="bg-bg-deep py-16 md:py-24" aria-label="Articles">
        <div className="container-x">
          <Reveal className="grid gap-5">
            <Link href={`/resources/${lead.slug}`} className="group panel grid gap-6 p-7 transition-colors hover:border-accent/40 md:grid-cols-[1.2fr_1fr] md:p-10">
              <div>
                <p className="eyebrow">
                  {lead.category} · {lead.readingMinutes} min read
                </p>
                <h2 className="display-3 mt-4">{lead.title}</h2>
              </div>
              <div className="flex flex-col justify-between gap-6">
                <p className="text-[15.5px] leading-relaxed text-muted">{lead.summary}</p>
                <span className="inline-flex items-center gap-2 text-[14px] text-brand">
                  Read the guide <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
                </span>
              </div>
            </Link>
            <div className="grid gap-5 md:grid-cols-3">
              {rest.map((a) => (
                <Link key={a.slug} href={`/resources/${a.slug}`} className="group panel flex flex-col p-7 transition-colors hover:border-accent/40">
                  <p className="eyebrow">
                    {a.category} · {a.readingMinutes} min
                  </p>
                  <h2 className="mt-4 text-[21px] leading-snug">{a.title}</h2>
                  <p className="mt-3 flex-1 text-[14.5px] leading-relaxed text-muted">{a.summary}</p>
                  <span className="mt-6 inline-flex items-center gap-2 text-[14px] text-brand">
                    Read <ArrowUpRight className="size-4" aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </Reveal>
          <p className="mt-12 max-w-3xl text-[13px] leading-relaxed text-muted">
            These articles are for education only. They are not investment advice or a recommendation to buy or sell any security.
          </p>
        </div>
      </section>
    </>
  );
}
