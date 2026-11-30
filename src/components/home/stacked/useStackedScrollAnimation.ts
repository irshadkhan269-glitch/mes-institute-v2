"use client";

import { useCallback, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

// Geometry adapts to the viewport: title strips 44–64px, nav clearance 76px on phones / 92px otherwise.
const navOffset = () => (window.innerWidth < 768 ? 76 : 92);
const bottomGap = () => (window.innerWidth < 768 ? 14 : 28);
const COMPACT_BELOW = 520; // card heights under this switch the card to its compact layout

/**
 * Pinned, scrubbed stacked-card deck (desktop + motion allowed only).
 *
 * Geometry at step `a` (active card index), with n cards and stage height H:
 *   cards i < a  → stacked at the top as title strips:   y = i · STRIP   (compressed, dimmed)
 *   card  i = a  → expanded:                              y = a · STRIP
 *   cards i > a  → waiting at the bottom as title strips: y = H − (n − i) · STRIP
 * Every card has the same height H − (n − 1) · STRIP, so the stage is always exactly full.
 *
 * The deck is scroll-driven on every screen size. Only with reduced motion, or on screens shorter
 * than 520px, does it fall back to a tap-to-open accordion (nothing pinned, so never a scroll trap).
 */
export function useStackedScrollAnimation(cardCount: number) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const [enhanced, setEnhanced] = useState(false);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage) return;

      const mm = gsap.matchMedia();
      mm.add("(min-height: 520px) and (prefers-reduced-motion: no-preference)", () => {
        section.dataset.enhanced = "true";
        setEnhanced(true);
        const cards = gsap.utils.toArray<HTMLElement>("[data-stack-card]", stage);
        const bodies = cards.map((c) => c.querySelector<HTMLElement>("[data-stack-body]"));
        const shades = cards.map((c) => c.querySelector<HTMLElement>("[data-stack-shade]"));
        const n = cards.length;

        const stageH = () => Math.max(380, window.innerHeight - navOffset() - bottomGap());
        const strip = () => Math.round(Math.min(64, Math.max(44, stageH() * 0.085)));
        const cardH = () => stageH() - (n - 1) * strip();
        const yFor = (i: number, a: number) => (i <= a ? i * strip() : stageH() - (n - i) * strip());

        const layout = () => {
          stage.style.height = `${stageH()}px`;
          stage.style.setProperty("--strip", `${strip()}px`);
          section.dataset.compact = cardH() < COMPACT_BELOW ? "true" : "false";
          cards.forEach((card) => (card.style.height = `${cardH()}px`));
        };
        layout();

        // Initial state (a = 0): Card 0 is docked at top; subsequent cards wait at the bottom
        cards.forEach((card, i) => {
          gsap.set(card, {
            y: i === 0 ? 0 : stageH() - (n - i) * strip(),
            xPercent: 0,
            rotation: 0,
            autoAlpha: 1,
            scale: 1,
            transformOrigin: "50% 50%",
            zIndex: i + 1,
            force3D: true,
          });
          if (i > 0) gsap.set(bodies[i], { autoAlpha: 0, y: 10 });
          gsap.set(shades[i], { autoAlpha: 0 });
        });

        const tl = gsap.timeline({ defaults: { ease: "none" } });
        tl.addLabel("card-0");
        for (let a = 1; a < n; a++) {
          const at = a - 1;
          const prevIndex = a - 1;
          // Alternate exit direction: even cards swipe left, odd cards swipe right
          const dir = prevIndex % 2 === 0 ? -1 : 1;

          // Incoming card `a` rises with silky sine curve into full view
          tl.to(cards[a], { y: 0, duration: 1, ease: "sine.inOut", force3D: true }, at);
          tl.to(bodies[a], { autoAlpha: 1, y: 0, duration: 0.85, ease: "sine.out" }, at + 0.08);

          // Previous card glides away to left/right with gentle scale & tilt, dissolving softly
          tl.to(
            cards[prevIndex],
            {
              xPercent: dir * 85,
              scale: 0.94,
              rotation: dir * -3,
              autoAlpha: 0,
              duration: 0.9,
              ease: "sine.inOut",
              force3D: true,
            },
            at + 0.05,
          );

          tl.addLabel(`card-${a}`, a);
        }

        const st = ScrollTrigger.create({
          trigger: section,
          start: "top top",
          end: () => `+=${(n - 1) * window.innerHeight * 1.25}`,
          pin: true,
          pinSpacing: true,
          scrub: 1.1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          animation: tl,
          onRefreshInit: layout,
          onUpdate: (self) => {
            const idx = Math.round(self.progress * (n - 1));
            setActive((prev) => (prev === idx ? prev : idx));
          },
        });
        triggerRef.current = st;

        return () => {
          triggerRef.current = null;
          section.dataset.enhanced = "false";
          section.dataset.compact = "false";
          setEnhanced(false);
          setActive(0);
          stage.style.height = "";
          stage.style.removeProperty("--strip");
          cards.forEach((card) => {
            card.style.height = "";
            gsap.set(card, { clearProps: "all" });
          });
        };
      });
      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [cardCount] },
  );

  /** Scroll the page so card `i` is the expanded one (used by title-strip buttons and focus). */
  const goTo = useCallback(
    (i: number) => {
      const st = triggerRef.current;
      if (!st) {
        document.getElementById(`stack-card-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const top = st.start + ((st.end - st.start) * i) / Math.max(1, cardCount - 1);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: top + 2, behavior: reduce ? "auto" : "smooth" });
    },
    [cardCount],
  );

  return { sectionRef, stageRef, enhanced, active, goTo };
}
