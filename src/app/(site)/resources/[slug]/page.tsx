import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { ArticleBody } from "@/components/public/ArticleBody";
import { ARTICLES, getArticle } from "@/content/articles";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata(props: PageProps<"/resources/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const a = getArticle(slug);
  if (!a) return { title: "Article not found" };
  return { title: a.title, description: a.summary, openGraph: { type: "article", title: a.title, description: a.summary } };
}

export default async function ArticlePage(props: PageProps<"/resources/[slug]">) {
  const { slug } = await props.params;
  const article = getArticle(slug);
  if (!article) notFound();
  const others = ARTICLES.filter((a) => a.slug !== slug).slice(0, 2);

  return (
    <article className="bg-bg-deep">
      <header className="relative overflow-hidden border-b border-line bg-bg pb-14 pt-32 md:pb-20 md:pt-40">
        <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
        <div className="container-x relative max-w-3xl">
          <Link href="/resources" className="inline-flex items-center gap-2 text-[13px] text-muted hover:text-fg">
            <ArrowLeft className="size-4" aria-hidden /> All resources
          </Link>
          <p className="eyebrow mt-8">
            {article.category} · {article.readingMinutes} min read · {article.module}
          </p>
          <h1 className="display-2 mt-5">{article.title}</h1>
          <p className="lede mt-6">{article.summary}</p>
        </div>
      </header>

      <div className="container-x max-w-3xl py-14 md:py-20">
        <ArticleBody blocks={article.body} />
        <div className="mt-14 rounded-2xl border border-line bg-card p-5 text-[13px] leading-relaxed text-muted">
          <strong className="font-medium text-fg/85">Education only.</strong> This article explains general concepts. It is not investment
          advice and not a recommendation to buy or sell any security. Examples are illustrative. Investments in securities markets are subject
          to market risks.
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/trading-lab" className="inline-flex h-11 items-center gap-2 rounded-full bg-fg px-5 text-[14px] font-medium text-bg-deep hover:bg-accent">
            Practise in the Trading Lab <ArrowUpRight className="size-4" aria-hidden />
          </Link>
          <Link href="/courses/30-day-bootcamp" className="inline-flex h-11 items-center rounded-full border border-line-strong px-5 text-[14px] hover:border-accent/60 hover:text-brand">
            See the Bootcamp curriculum
          </Link>
        </div>
      </div>

      {others.length > 0 && (
        <aside aria-labelledby="more-reading" className="border-t border-line bg-bg py-16">
          <div className="container-x max-w-5xl">
            <h2 id="more-reading" className="text-[24px]">
              Keep reading
            </h2>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {others.map((a) => (
                <Link key={a.slug} href={`/resources/${a.slug}`} className="panel p-6 transition-colors hover:border-accent/40">
                  <p className="eyebrow">{a.category}</p>
                  <p className="mt-3 font-display text-[20px] leading-snug tracking-[-0.02em]">{a.title}</p>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      )}
    </article>
  );
}
