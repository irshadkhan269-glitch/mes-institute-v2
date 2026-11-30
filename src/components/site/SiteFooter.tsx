import Link from "next/link";
import { LogoMark } from "@/components/site/Logo";
import { FOOTER_NAV } from "@/lib/nav";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="relative overflow-hidden border-t border-line bg-bg-deep">
      <div className="container-x pb-10 pt-20 md:pt-28">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_2fr]">
          <div>
            <div className="flex items-center gap-3">
              <LogoMark className="size-9" />
              <span className="font-display text-[22px] tracking-[-0.03em]">
                <span className="font-semibold">MES</span> <span className="text-fg/70">Institute</span>
              </span>
            </div>
            <p className="mt-5 max-w-sm text-[14.5px] leading-relaxed text-muted">
              Stock market education built on practical learning, market analysis and technology — for learners from
              beginner to advanced.
            </p>
            <Link
              href="/contact"
              className="mt-7 inline-flex h-11 items-center rounded-full border border-line-strong px-5 text-[13.5px] text-fg transition-colors hover:border-accent/60 hover:text-brand"
            >
              Talk to admissions
            </Link>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:grid-cols-4">
            {FOOTER_NAV.map((col) => (
              <div key={col.title}>
                <p className="eyebrow">{col.title}</p>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="link-underline text-[14px] text-fg/75 transition-colors hover:text-fg">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-16 rounded-3xl border border-line bg-card p-5 text-[12.5px] leading-relaxed text-muted md:p-6">
          <p>
            <strong className="font-medium text-fg/85">Education only.</strong> MES Institute provides stock market
            education. We do not provide investment advice, research recommendations, tips, portfolio management or
            trade execution, and nothing on this website is an offer to buy or sell securities. Market examples, charts
            and Trading Lab data are illustrative or simulated. Investments in securities markets are subject to market
            risks; read all related documents carefully before investing. MES Institute certificates recognise
            completion of MES Institute courses and are not SEBI or NISM certifications.
          </p>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-line pt-6 text-[12.5px] text-muted sm:flex-row sm:items-center">
          <p>© {year} MES Institute. All rights reserved.</p>
          <p className="mono text-[11px] uppercase tracking-[0.18em]">mesinstitute.com</p>
        </div>
      </div>
      <div aria-hidden className="pointer-events-none select-none overflow-hidden">
        <p className="-mb-[0.18em] whitespace-nowrap text-center font-display text-[22vw] font-semibold leading-none tracking-[-0.07em] text-ink/[0.025]">
          MES Institute
        </p>
      </div>
    </footer>
  );
}
