import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, CircleAlert, CircleCheck, Crosshair, Search } from "lucide-react";
import { PatternCard } from "@/components/public/patterns/PatternCard";
import { PatternLesson } from "@/components/public/patterns/PatternLesson";
import { Badge } from "@/components/ui/badge";
import { BIAS_LABEL, CHART_PATTERNS, FAMILY_LABEL, getChartPattern } from "@/content/chart-patterns";
import { getHinglishTexts, getNarration } from "@/content/pattern-narration";

export function generateStaticParams() {
  return CHART_PATTERNS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/chart-patterns/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = getChartPattern(slug);
  if (!p) return { title: "Pattern not found" };
  const title = `${p.name} chart pattern`;
  const description = `${p.summary} An animated, narrated lesson on simulated data.`;
  return { title, description, openGraph: { title, description } };
}

export default async function ChartPatternPage(props: PageProps<"/chart-patterns/[slug]">) {
  const { slug } = await props.params;
  const pattern = getChartPattern(slug);
  if (!pattern) notFound();
  const idx = CHART_PATTERNS.findIndex((p) => p.slug === slug);
  const prev = CHART_PATTERNS[(idx - 1 + CHART_PATTERNS.length) % CHART_PATTERNS.length];
  const next = CHART_PATTERNS[(idx + 1) % CHART_PATTERNS.length];
  const related = CHART_PATTERNS.filter((p) => p.slug !== slug && p.family === pattern.family).slice(0, 3);

  return (
    <article className="bg-bg-deep">
      <header className="relative overflow-hidden border-b border-line bg-bg pb-12 pt-32 md:pb-16 md:pt-40">
        <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
        <div className="container-x relative">
          <Link href="/chart-patterns" className="inline-flex items-center gap-2 text-[13px] text-muted hover:text-fg">
            <ArrowLeft className="size-4" aria-hidden /> Chart Pattern Library
          </Link>
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <Badge variant={pattern.bias === "bullish" ? "accent" : "default"}>{BIAS_LABEL[pattern.bias]}</Badge>
            <Badge>{FAMILY_LABEL[pattern.family]} pattern</Badge>
          </div>
          <h1 className="display-2 mt-5 max-w-4xl">{pattern.name}</h1>
          <p className="lede mt-5 max-w-2xl">{pattern.summary}</p>
        </div>
      </header>

      <section aria-label="Animated lesson" className="bg-bg py-12 md:py-16">
        <div className="container-x">
          <PatternLesson
            pattern={pattern}
            narration={getNarration(pattern.slug)}
            hinglishTexts={getHinglishTexts(pattern.slug)}
            hinglishNarration={getNarration(pattern.slug, "hinglish")}
            next={{ href: `/chart-patterns/${next.slug}`, name: next.name }}
          />
        </div>
      </section>

      <section aria-labelledby="guide-title" className="border-t border-line py-16 md:py-24">
        <div className="container-x">
          <h2 id="guide-title" className="display-3">
            The checklist <span className="text-muted">— before you call it.</span>
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <GuidePanel icon={Search} title="How to spot it">
              <ul className="space-y-2.5">
                {pattern.identify.map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </GuidePanel>
            <GuidePanel icon={CircleCheck} title="What confirms it">
              <ul className="space-y-2.5">
                {pattern.confirm.map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </GuidePanel>
            <GuidePanel icon={Crosshair} title="Measured target & invalidation">
              <p>{pattern.target}</p>
              <p className="mt-4 rounded-xl border border-danger/25 bg-danger/[0.06] px-4 py-3 text-fg/85">
                <strong className="font-medium text-fg">Invalidation: </strong>
                {pattern.invalidation}
              </p>
            </GuidePanel>
            <GuidePanel icon={CircleAlert} title="Common mistakes">
              <ul className="space-y-2.5">
                {pattern.mistakes.map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-warn" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </GuidePanel>
          </div>

          <div className="mt-10 rounded-2xl border border-line bg-card p-5 text-[13px] leading-relaxed text-muted">
            <strong className="font-medium text-fg/85">Education only.</strong> The chart is illustrative and built from simulated data — it is
            not a real instrument. Patterns describe probabilities, not certainties, and measured targets are reference levels, not forecasts.
            Nothing here is investment advice or a recommendation to buy or sell any security. Investments in securities markets are subject to
            market risks.
          </div>

          <nav aria-label="More patterns" className="mt-10 grid gap-3 sm:grid-cols-2">
            <Link href={`/chart-patterns/${prev.slug}`} className="panel group flex items-center gap-4 p-5 hover:border-ink/20">
              <ArrowLeft className="size-4 text-muted group-hover:text-brand" aria-hidden />
              <span>
                <span className="eyebrow block">Previous</span>
                <span className="mt-1 block text-[16px]">{prev.name}</span>
              </span>
            </Link>
            <Link href={`/chart-patterns/${next.slug}`} className="panel group flex items-center justify-end gap-4 p-5 text-right hover:border-ink/20">
              <span>
                <span className="eyebrow block">Next</span>
                <span className="mt-1 block text-[16px]">{next.name}</span>
              </span>
              <ArrowRight className="size-4 text-muted group-hover:text-brand" aria-hidden />
            </Link>
          </nav>
        </div>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="border-t border-line bg-bg py-16 md:py-24">
          <div className="container-x">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <h2 id="related-title" className="display-3">
                More {FAMILY_LABEL[pattern.family].toLowerCase()} patterns
              </h2>
              <Link href="/trading-lab" className="inline-flex items-center gap-2 text-[14px] text-fg/85 hover:text-brand">
                Practise spotting them in the Trading Lab <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <PatternCard key={p.slug} pattern={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}

function GuidePanel({ icon: Icon, title, children }: { icon: typeof Search; title: string; children: React.ReactNode }) {
  return (
    <div className="panel p-6 text-[15px] leading-relaxed text-muted md:p-8">
      <h3 className="flex items-center gap-3 text-[19px] tracking-[-0.02em] text-fg">
        <Icon className="size-5 text-brand" aria-hidden />
        {title}
      </h3>
      <div className="mt-5">{children}</div>
    </div>
  );
}
