"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

/** The page theme as set on <html data-theme> (by the boot script and the theme switch). */
function read(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

/** Live page theme for code that can't use CSS variables (WebGL, canvas). Re-renders when the visitor switches. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, read, () => "light");
}
