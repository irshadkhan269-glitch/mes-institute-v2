"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/**
 * Scroll reveal: content is visible by default (no JS = no hidden content). When motion is allowed,
 * direct children rise in once as the block enters the viewport.
 */
export function Reveal({
  children,
  className,
  stagger = 0.08,
  y = 28,
  x = 0,
  duration = 0.9,
  ease = "power3.out",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  y?: number;
  x?: number;
  duration?: number;
  ease?: string;
  as?: "div" | "section" | "ul" | "ol";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(el.children, {
          y,
          x,
          opacity: 0,
          duration,
          ease,
          stagger,
          force3D: true,
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  const Comp = Tag as "div";
  return (
    <Comp ref={ref} className={cn(className)}>
      {children}
    </Comp>
  );
}
