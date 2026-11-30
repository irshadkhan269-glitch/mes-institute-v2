"use client";

import { THEME_BOOT_SCRIPT } from "./ThemeToggle";

/**
 * Inline <head> script that sets html[data-theme] while the HTML is parsed, before first paint (no theme flash).
 * Pattern from Next.js "Preventing flash before hydration": the server renders type="text/javascript" so the
 * browser runs it; on the client the type is "text/plain", so React doesn't warn about rendering a script.
 */
export function ThemeScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }}
    />
  );
}
