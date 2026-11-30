"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export const THEME_KEY = "mes.theme";

/**
 * Runs in <head> before first paint: applies the visitor's saved choice, otherwise the device setting, as
 * html[data-theme] (so there is no flash), and keeps following the device until the visitor picks a mode.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var k="${THEME_KEY}",d=document.documentElement,m=window.matchMedia("(prefers-color-scheme: dark)");var s=localStorage.getItem(k);var p=s==="light"||s==="dark"?s:null;d.dataset.theme=p||(m.matches?"dark":"light");m.addEventListener("change",function(e){var c=localStorage.getItem(k);if(c!=="light"&&c!=="dark")d.dataset.theme=e.matches?"dark":"light";});}catch(e){}})();`;

function setTheme(next: "light" | "dark") {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* private mode: the choice still applies until the page reloads */
  }
}

/**
 * Light / dark switch. The icon is chosen by CSS (dark: variant), so the server render and the client agree and
 * nothing flickers on load.
 */
export function ThemeToggle({ className, withLabel = false }: { className?: string; withLabel?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark")}
      aria-label="Switch between light and dark mode"
      title="Light / dark mode"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full text-fg transition-colors hover:bg-ink/[0.07]",
        withLabel ? "h-11 px-4 text-[15px]" : "size-10",
        className,
      )}
    >
      <Sun className="hidden size-[18px] dark:block" aria-hidden />
      <Moon className="size-[18px] dark:hidden" aria-hidden />
      {withLabel && (
        <>
          <span className="hidden dark:inline">Light mode</span>
          <span className="dark:hidden">Dark mode</span>
        </>
      )}
    </button>
  );
}
