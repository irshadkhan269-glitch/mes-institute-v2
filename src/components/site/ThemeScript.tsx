"use client";

import { useEffect } from "react";
import { THEME_BOOT_SCRIPT, THEME_KEY } from "./ThemeToggle";

/**
 * Inline <head> script that sets html[data-theme] while the HTML is parsed, before first paint (no theme flash).
 * Pattern from Next.js "Preventing flash before hydration": the server renders type="text/javascript" so the
 * browser runs it; on the client the type is "text/plain", so React doesn't warn about rendering a script.
 *
 * The effect is a safety net: if hydration fails (React error #418, e.g. a browser extension edited the page),
 * React re-renders the whole document and drops the data-theme the boot script set. The page would then look
 * dark from the device setting while every `dark:` style (bull/bear emblem, toggle icon) stayed in light mode.
 * So after mount, and whenever the attribute goes missing, the theme is put back.
 */
export function ThemeScript() {
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const current = root.dataset.theme;
      if (current === "light" || current === "dark") return;
      let saved: string | null = null;
      try {
        saved = localStorage.getItem(THEME_KEY);
      } catch {}
      const device = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      root.dataset.theme = saved === "light" || saved === "dark" ? saved : device;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }}
    />
  );
}
