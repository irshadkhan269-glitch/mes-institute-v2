"use client";

import { useEffect } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/** How long the page keeps gliding after the wheel stops, in seconds. */
const GLIDE_SECONDS = 1.1;
/** Wheel "lines" and "pages" converted to pixels (Firefox reports lines). */
const LINE_PX = 40;

/** True when something between the pointer and the page can itself scroll in the wheel's direction. */
function insideScrollable(start: EventTarget | null, dy: number): boolean {
  let el = start instanceof Element ? start : null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el instanceof HTMLElement) {
      if (el.dataset.nativeScroll !== undefined) return true;
      const oy = getComputedStyle(el).overflowY;
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) {
        const atTop = el.scrollTop <= 0;
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
        if ((dy < 0 && !atTop) || (dy > 0 && !atBottom)) return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Momentum scrolling for the mouse wheel: instead of jumping a step and stopping dead, the page eases towards
 * where the wheel pointed and glides to a stop. It moves the real page scroll, so sticky headers, anchor links
 * and the scroll animations keep working. Touch screens are left alone (they already have momentum), as are
 * visitors who ask for reduced motion, pinch-zoom, sideways scrolling and inner scroll areas such as tables.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const root = document.documentElement;
    const state = { y: window.scrollY };
    let target = window.scrollY;
    let lastSet = -1;
    let tween: gsap.core.Tween | null = null;

    const stop = () => {
      tween?.kill();
      tween = null;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey) return; // zoom gestures
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // sideways scroll
      // Page scroll locked (open menu or dialog): leave it to the browser.
      if (getComputedStyle(root).overflowY === "hidden" || getComputedStyle(document.body).overflowY === "hidden") return;
      if (insideScrollable(e.target, e.deltaY)) return;

      const max = root.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const unit = e.deltaMode === 1 ? LINE_PX : e.deltaMode === 2 ? window.innerHeight : 1;
      // Start from where the page really is if nothing is gliding, or if something else moved it meanwhile.
      if (!tween || Math.abs(window.scrollY - lastSet) > 2) {
        stop();
        state.y = window.scrollY;
        target = window.scrollY;
      }
      target = Math.max(0, Math.min(max, target + e.deltaY * unit));
      e.preventDefault();

      tween?.kill();
      tween = gsap.to(state, {
        y: target,
        duration: GLIDE_SECONDS,
        ease: "power3.out",
        overwrite: true,
        onUpdate: () => {
          // Scrollbar drag, keyboard or a link jump took over: let go.
          if (lastSet >= 0 && Math.abs(window.scrollY - lastSet) > 2) {
            stop();
            return;
          }
          window.scrollTo(0, state.y);
          lastSet = window.scrollY;
        },
        onComplete: () => {
          tween = null;
        },
      });
      lastSet = window.scrollY;
    };

    // Any direct input ends the glide straight away.
    const onDirectInput = () => stop();
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) stop();
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onDirectInput, { passive: true });
    window.addEventListener("mousedown", onDirectInput, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      stop();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onDirectInput);
      window.removeEventListener("mousedown", onDirectInput);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return null;
}
