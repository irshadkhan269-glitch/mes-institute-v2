"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight } from "lucide-react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { HeroFallback } from "./HeroFallback";
import { useTheme } from "@/lib/use-theme";
import type { HeroState, Tier } from "./TradePlanScene";

// The WebGL scene is code-split and loaded after hydration; the copy is server-rendered and visible at once.
const TradePlanScene = dynamic(() => import("./TradePlanScene"), { ssr: false, loading: () => null });

function detectTier(): Tier | "none" {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return "none";
  } catch {
    return "none";
  }
  const small = window.matchMedia("(max-width: 767px)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (small || coarse || cores <= 4 || memory <= 4) return "low";
  return "high";
}

// Client-only capability reads, exposed through useSyncExternalStore so SSR and hydration agree.
let cachedTier: Tier | "none" | undefined;
const getTier = () => (cachedTier ??= detectTier());
const noSubscribe = () => () => {};
const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const STEPS = [
  { n: "01", title: "Plan", text: "Entry, stop-loss and target, decided before you trade." },
  { n: "02", title: "Protect", text: "Risk a small, fixed share of your capital on each trade." },
  { n: "03", title: "Repeat", text: "Review every trade and build the habit." },
] as const;

export function HeroSection() {
  const root = useRef<HTMLElement>(null);
  const steps = useRef<(HTMLLIElement | null)[]>([]);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const state = useRef<HeroState>({ orbit: 0, scroll: 0, px: 0, py: 0, reduced: false, skipIntro: false, phase: 0, phaseProgress: 0 });
  const tier = useSyncExternalStore(noSubscribe, getTier, () => null);
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false);
  const theme = useTheme();
  const [canvasReady, setCanvasReady] = useState(false);
  const [active, setActive] = useState(true);
  const animated = canvasReady && tier !== "none" && !reduced;

  useEffect(() => {
    state.current.reduced = reduced;
  }, [reduced]);

  /**
   * Scroll. Desktop: the hero pins for about one screen while the camera orbits in around the plan and
   * the headline lifts away (scrubbed and damped, so every wheel step becomes one continuous move).
   * Then it releases and the camera pushes in as the next section arrives. Phones, reduced motion and
   * no-WebGL: nothing is pinned; only the gentle exit plays. Everything reverses on the way back up.
   */
  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const s = state.current;

      const exitFrom = (start: () => number, scrub: number | true) => {
        const out = ScrollTrigger.create({
          trigger: el,
          start,
          end: () => start() + el.offsetHeight,
          scrub,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            s.scroll = self.progress;
          },
        });
        const fade =
          scrub === true
            ? null
            : gsap.fromTo(
                "[data-hero='copy']",
                { yPercent: 0, autoAlpha: 1 },
                {
                  yPercent: -10,
                  autoAlpha: 0,
                  ease: "none",
                  immediateRender: false,
                  scrollTrigger: { trigger: el, start, end: () => start() + el.offsetHeight * 0.7, scrub: true, invalidateOnRefresh: true },
                },
              );
        return () => {
          out.kill();
          fade?.scrollTrigger?.kill();
          fade?.kill();
        };
      };

      const mm = gsap.matchMedia();
      mm.add(
        { desktop: "(min-width: 1024px) and (prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
        (ctx) => {
          const { desktop, reduce } = ctx.conditions as { desktop: boolean; reduce: boolean };
          if (!desktop || getTier() === "none") return exitFrom(() => 0, reduce ? true : 0.8);

          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: el,
              start: "top top",
              end: () => `+=${Math.round(window.innerHeight * 1.1)}`,
              pin: true,
              pinSpacing: true,
              scrub: 1.2,
              anticipatePin: 1,
              refreshPriority: 10,
              invalidateOnRefresh: true,
            },
          });
          tl.to(s, { orbit: 1, duration: 1 }, 0)
            .to("[data-hero='text']", { yPercent: -14, autoAlpha: 0, duration: 0.5, ease: "power1.in" }, 0.25)
            .to("[data-hero='scrim']", { autoAlpha: 0.35, duration: 0.6, ease: "power1.inOut" }, 0.25)
            .to({}, { duration: 0.15 }, 1);
          const killExit = exitFrom(() => tl.scrollTrigger?.end ?? 0, 0.8);
          ScrollTrigger.sort();
          return () => {
            killExit();
            tl.scrollTrigger?.kill();
            tl.kill();
          };
        },
      );
      return () => mm.revert();
    },
    { scope: root },
  );

  // The opening plays once; any scroll, click, touch or key press fast-forwards it.
  useEffect(() => {
    const skip = () => {
      state.current.skipIntro = true;
      off();
    };
    const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    const off = () => events.forEach((e) => window.removeEventListener(e, skip));
    events.forEach((e) => window.addEventListener(e, skip, { passive: true, once: true }));
    return off;
  }, []);

  // Pointer parallax (fine pointers only) and pause rendering when offscreen
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const onMove = (e: PointerEvent) => {
      state.current.px = (e.clientX / window.innerWidth) * 2 - 1;
      state.current.py = (e.clientY / window.innerHeight) * 2 - 1;
    };
    if (fine) window.addEventListener("pointermove", onMove, { passive: true });
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => {
      window.removeEventListener("pointermove", onMove);
      io.disconnect();
    };
  }, []);

  // Step strip follows the scene's plan → protect → repeat beat. Written straight to the DOM, no re-renders.
  useEffect(() => {
    if (!animated || !active) return;
    let raf = 0;
    let last = -1;
    const tick = () => {
      const { phase, phaseProgress } = state.current;
      if (phase !== last) {
        steps.current.forEach((li, i) => li?.setAttribute("data-active", String(i === phase)));
        last = phase;
      }
      bars.current.forEach((b, i) => {
        if (b) b.style.transform = `scaleX(${i < phase ? 1 : i === phase ? phaseProgress : 0})`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animated, active]);

  return (
    <section ref={root} aria-labelledby="hero-title" className="relative min-h-[100svh] w-full overflow-hidden bg-bg-deep lg:h-[100svh] lg:min-h-[660px]">
      {/* 3D layer */}
      <div className={cn("absolute inset-0 transition-opacity duration-1000 ease-out", canvasReady || tier === "none" ? "opacity-100" : "opacity-0")}>
        {tier === "none" && <HeroFallback />}
        {tier && tier !== "none" && <TradePlanScene state={state} tier={tier} reduced={reduced} active={active} theme={theme} onReady={() => setCanvasReady(true)} />}
      </div>

      {/* Legibility: a soft left-hand column on desktop, a bottom sheet on mobile */}
      <div aria-hidden data-hero="scrim" className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_srgb,var(--bg-deep)_94%,transparent)_0%,color-mix(in_srgb,var(--bg-deep)_72%,transparent)_30%,color-mix(in_srgb,var(--bg-deep)_10%,transparent)_52%,transparent_62%)] max-lg:bg-[linear-gradient(0deg,color-mix(in_srgb,var(--bg-deep)_98%,transparent)_0%,color-mix(in_srgb,var(--bg-deep)_86%,transparent)_42%,color-mix(in_srgb,var(--bg-deep)_20%,transparent)_64%,transparent_74%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-bg-deep/85 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-bg-deep via-bg-deep/70 to-transparent" />
      <div aria-hidden className="grain pointer-events-none absolute inset-0" />

      <div data-hero="copy" className="container-x relative z-10 flex min-h-[100svh] flex-col pt-[calc(var(--nav-h)+clamp(230px,40svh,330px))] pb-[max(24px,env(safe-area-inset-bottom))] lg:h-full lg:min-h-0 lg:pt-[calc(var(--nav-h)+16px)]">
        {/* Copy: vertically centred on desktop, anchored low on mobile */}
        <div data-hero="text" className="flex flex-1 flex-col justify-end lg:justify-center">
          <p className="hero-rise eyebrow flex items-center gap-2.5 text-fg/70" style={{ animationDelay: "0ms" }}>
            <span className="size-1.5 rounded-full bg-accent shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_80%,transparent)]" aria-hidden />
            MES Institute
            <span className="hidden text-muted sm:inline">
              <span className="text-muted">/&nbsp;&nbsp;</span>Stock market education
            </span>
          </p>

          <h1 id="hero-title" className="display-hero mt-5 lg:mt-7">
            <span className="hero-line" style={{ animationDelay: "120ms" }}>Plan.</span>
            <span className="hero-line hero-accent" style={{ animationDelay: "260ms" }}>Protect.</span>
            <span className="hero-line hero-outline" style={{ animationDelay: "400ms" }}>Repeat.</span>
          </h1>

          <p className="hero-rise mt-6 max-w-[30rem] text-[16px] leading-relaxed text-[var(--muted)] md:text-[17.5px] lg:mt-8" style={{ animationDelay: "560ms" }}>
            Learn to read price, size every position and set your stop-loss before you trade. Practical stock market
            education, built on discipline.
          </p>

          <div className="hero-rise mt-8 flex flex-col gap-3 sm:flex-row sm:items-center lg:mt-10" style={{ animationDelay: "680ms" }}>
            <Link
              href="/courses"
              className="group inline-flex h-[52px] items-center justify-center gap-3 rounded-[14px] bg-accent px-6 text-[15px] font-medium text-accent-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--accent)_50%,transparent),0_18px_44px_-14px_color-mix(in_srgb,var(--accent)_70%,transparent)] transition-[background-color,box-shadow] duration-300 hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)] hover:shadow-[0_0_0_1px_color-mix(in_srgb,var(--accent)_70%,transparent),0_22px_54px_-12px_color-mix(in_srgb,var(--accent)_85%,transparent)]"
            >
              Explore Courses
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link
              href="/about"
              className="group inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] border border-line-strong bg-ink/[0.03] px-6 text-[15px] text-fg backdrop-blur-md transition-colors duration-300 hover:border-accent/50 hover:bg-ink/[0.05]"
            >
              Discover MES Institute
              <ArrowRight className="size-4 -rotate-45 text-muted transition-colors duration-300 group-hover:text-brand" aria-hidden />
            </Link>
          </div>
        </div>

        {/* Method strip: lights up in time with the scene */}
        <div data-hero="strip" className="hero-rise mt-10 lg:mt-0" style={{ animationDelay: "820ms" }}>
          <div className="flex items-end justify-between gap-8">
            <ol className="grid flex-1 grid-cols-3 gap-4 md:gap-8 lg:max-w-[760px]" aria-label="The method">
              {STEPS.map((s, i) => (
                <li
                  key={s.n}
                  ref={(el) => void (steps.current[i] = el)}
                  data-active={animated ? String(i === 0) : "static"}
                  className="group/step relative pt-4 transition-opacity duration-500 data-[active=false]:opacity-45"
                >
                  <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-line-strong" />
                  <span
                    aria-hidden
                    ref={(el) => void (bars.current[i] = el)}
                    className={cn("absolute inset-x-0 top-0 h-px origin-left bg-accent", animated ? "scale-x-0" : "scale-x-0 group-data-[active=static]/step:scale-x-100")}
                  />
                  <p className="flex items-baseline gap-2">
                    <span className="mono text-[11px] text-brand">{s.n}</span>
                    <span className="font-display text-[15px] tracking-[-0.01em] text-fg md:text-[16px]">{s.title}</span>
                  </p>
                  <p className="mt-1.5 hidden text-[13px] leading-snug text-muted md:block">{s.text}</p>
                </li>
              ))}
            </ol>
            <p className="mono hidden max-w-[200px] text-right text-[10.5px] uppercase leading-relaxed tracking-[0.16em] text-muted lg:block">
              Illustration · simulated prices · not a trade signal
            </p>
          </div>
          <p className="mono mt-3 text-[10px] uppercase tracking-[0.16em] text-muted lg:hidden">Illustration · simulated prices · not a trade signal</p>
        </div>
      </div>
    </section>
  );
}
