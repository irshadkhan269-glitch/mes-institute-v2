import Link from "next/link";
import { ArrowRight, Gamepad2, Landmark } from "lucide-react";
import { HeroBear } from "./HeroBear";
import { HeroBull } from "./HeroBull";
import { TRADEQUEST_PATH } from "@/lib/tradequest";

/** "Open Demat" opens the Broker Comparison page, where the visitor picks a broker. */
const DEMAT_HREF = "/brokers";

/**
 * Homepage hero: "Build Skills. Develop Discipline. Master Trading." beside the theme-reactive market emblem
 * (filled red bear in light mode, neon green charging bull in dark mode).
 */
export function PlanHero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-bg-deep">
      <div
        aria-hidden
        className="grid-lines pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(70%_65%_at_72%_42%,black,transparent)]"
      />
      <div className="container-x relative grid min-h-[100svh] content-center gap-10 pb-12 pt-[calc(var(--nav-h)+28px)] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-center lg:gap-14 lg:pb-16">
        {/* copy */}
        <div>
          <p className="hero-rise eyebrow flex items-center gap-2.5 text-fg/70" style={{ animationDelay: "0ms" }}>
            <span className="size-1.5 rounded-full bg-accent" aria-hidden />
            MES Institute
            <span className="hidden text-muted sm:inline">/&nbsp;&nbsp;Stock market education</span>
          </p>

          <h1 id="hero-title" className="plan-hero-title mt-5 lg:mt-6">
            <span className="hero-line" style={{ animationDelay: "120ms" }}>
              Build Skills.
            </span>
            <span className="hero-line" style={{ animationDelay: "220ms" }}>
              Develop Discipline.
            </span>
            <span className="hero-line text-brand" style={{ animationDelay: "320ms" }}>
              Master Trading.
            </span>
          </h1>

          <p className="hero-rise mt-6 max-w-[31rem] text-[16px] leading-relaxed text-muted md:text-[17.5px]" style={{ animationDelay: "440ms" }}>
            <span className="font-medium text-fg">Know your exit before you enter.</span> Learn to read price, size
            every position and set your stop-loss first, with practical lessons from beginner to advanced.
          </p>

          <div className="hero-rise mt-8 flex flex-col gap-3 sm:flex-row sm:items-center" style={{ animationDelay: "540ms" }}>
            <Link
              href="/courses"
              className="group inline-flex h-[52px] items-center justify-center gap-3 rounded-[14px] bg-accent px-6 text-[15px] font-medium text-accent-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--accent)_50%,transparent),0_18px_44px_-14px_color-mix(in_srgb,var(--accent)_70%,transparent)] transition-[background-color,box-shadow] duration-300 hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]"
            >
              Explore Courses
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link
              href="/about"
              className="group inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] border border-line-strong bg-card px-6 text-[15px] text-fg transition-colors duration-300 hover:border-accent/60"
            >
              Discover MES Institute
              <ArrowRight className="size-4 -rotate-45 text-muted transition-colors duration-300 group-hover:text-brand" aria-hidden />
            </Link>
          </div>

          <ul className="hero-rise mono mt-9 flex flex-wrap gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.16em] text-muted" style={{ animationDelay: "660ms" }}>
            {["Exit planned first", "Fixed % risk", "Every trade reviewed"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="size-1 rounded-full bg-brand" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* theme-reactive emblem: bear in light mode, neon green bull in dark mode */}
        <div className="hero-rise relative flex min-h-[240px] items-center justify-center sm:min-h-[340px]" style={{ animationDelay: "260ms" }}>
          {/* Light theme: two-tone red bear SVG */}
          <div className="relative w-full dark:hidden">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 m-auto h-[72%] w-[84%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--loss)_28%,transparent),transparent_72%)] blur-2xl"
            />
            <HeroBear className="relative mx-auto block h-auto w-full max-w-[560px] drop-shadow-[0_0_24px_rgba(209,50,60,0.26)]" />
          </div>

          {/* Dark theme: neon green charging bull */}
          <div className="relative hidden w-full dark:block">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 m-auto h-[72%] w-[84%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--accent)_22%,transparent),transparent_72%)] blur-2xl"
            />
            <HeroBull className="relative mx-auto block h-auto w-full max-w-[560px]" />
          </div>
        </div>

        {/* second row: two large actions, one under the copy and one under the emblem */}
        <Link
          href={TRADEQUEST_PATH}
          className="hero-rise group flex min-h-[92px] w-full items-center justify-between gap-4 rounded-[22px] border border-accent/45 bg-card px-6 py-4 text-fg shadow-[0_22px_54px_-24px_color-mix(in_srgb,var(--accent)_45%,transparent)] transition-colors duration-300 hover:border-accent sm:px-7 lg:max-w-[34rem]"
          style={{ animationDelay: "760ms" }}
        >
          <span className="flex items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-accent/10 text-brand">
              <Gamepad2 className="size-6" aria-hidden />
            </span>
            <span>
              <span className="block text-[20px] font-medium leading-tight md:text-[22px]">Play TradeQuest</span>
              <span className="mt-1 block text-[13.5px] text-muted">Paper trading game with practice money</span>
            </span>
          </span>
          <ArrowRight className="size-5 shrink-0 text-brand transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
        </Link>

        <Link
          href={DEMAT_HREF}
          className="hero-rise group mx-auto flex min-h-[92px] w-full max-w-[560px] items-center justify-between gap-4 rounded-[22px] bg-accent px-6 py-4 text-accent-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--accent)_50%,transparent),0_22px_54px_-16px_color-mix(in_srgb,var(--accent)_70%,transparent)] transition-[background-color,box-shadow] duration-300 hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)] sm:px-7"
          style={{ animationDelay: "860ms" }}
        >
          <span className="flex items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-accent-ink/10">
              <Landmark className="size-6" aria-hidden />
            </span>
            <span>
              <span className="block text-[20px] font-medium leading-tight md:text-[22px]">Open Demat</span>
              <span className="mt-1 block text-[13.5px] opacity-80">Compare brokers and open your demat account</span>
            </span>
          </span>
          <ArrowRight className="size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
