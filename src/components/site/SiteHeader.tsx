"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, CandlestickChart, ChevronDown, GraduationCap, House, Info, Landmark, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { MAIN_NAV, type NavItem } from "@/lib/nav";

/** Small icon shown before each main menu item. */
const NAV_ICON: Record<string, LucideIcon> = { Home: House, Courses: GraduationCap, "Trading Lab": CandlestickChart, Brokers: Landmark, About: Info };

/** Menu item shown as a highlighted pill. */
const HIGHLIGHT = "Brokers";

function NavIcon({ label, className }: { label: string; className?: string }) {
  const Icon = NAV_ICON[label];
  return Icon ? <Icon className={className} aria-hidden /> : null;
}
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    createClient()
      .auth.getUser()
      .then(({ data }) => active && setSignedIn(Boolean(data.user)))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Close the mobile menu on navigation (state adjusted during render, no effect needed)
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMobileOpen(false);
  }

  return (
    <header className="pointer-events-none fixed inset-x-0 top-[var(--ticker-h,0px)] z-50">
      <div className="container-x pointer-events-auto pt-3 md:pt-4">
        <div
          className={cn(
            "flex h-14 items-center justify-between gap-4 rounded-full pl-4 pr-2 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-500 md:h-[60px] md:pl-5",
            scrolled || mobileOpen
              ? "glass shadow-[0_12px_40px_-12px_hsl(var(--shadow-color)/0.35)]"
              : "border border-transparent bg-transparent",
          )}
        >
          <Logo />

          <nav aria-label="Main" className="hidden items-center gap-0.5 lg:flex">
            {MAIN_NAV.map((item) => (
              <DesktopNavItem key={item.label} item={item} pathname={pathname} />
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle className="hidden sm:inline-flex" />
            <Link
              href={signedIn ? "/academy" : "/login"}
              className="hidden h-10 items-center gap-2 whitespace-nowrap rounded-full bg-fg px-4 text-[13.5px] font-medium text-bg-deep transition-colors hover:bg-accent sm:inline-flex xl:px-5"
            >
              {signedIn ? "My Academy" : "Student Login"}
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            <button
              type="button"
              className="relative inline-flex size-11 items-center justify-center rounded-full text-fg lg:hidden"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              onClick={() => setMobileOpen((v) => !v)}
            >
              <span className={cn("absolute h-px w-5 bg-current transition-transform duration-300", mobileOpen ? "rotate-45" : "-translate-y-[4px]")} />
              <span className={cn("absolute h-px w-5 bg-current transition-transform duration-300", mobileOpen ? "-rotate-45" : "translate-y-[4px]")} />
            </button>
          </div>
        </div>
      </div>
      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} signedIn={signedIn} />
    </header>
  );
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

function DesktopNavItem({ item, pathname }: { item: NavItem; pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelId = useId();
  const active = isActive(pathname, item.href) || item.children?.some((c) => isActive(pathname, c.href));

  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, close]);

  const linkCls = cn(
    "relative inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[13.5px] transition-colors xl:px-3.5",
    active ? "text-fg" : "text-fg/65 hover:text-fg",
    // The Brokers item stands out from the rest of the menu.
    item.label === HIGHLIGHT && "border border-accent/60 bg-accent/15 px-3.5 font-medium text-brand hover:bg-accent/25 hover:text-brand",
  );

  if (!item.children) {
    return (
      <Link href={item.href} className={linkCls} aria-current={active ? "page" : undefined}>
        <NavIcon label={item.label} className="size-4 shrink-0" />
        {item.label}
        {active && <span className="absolute bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-accent" aria-hidden />}
      </Link>
    );
  }

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => {
        if (timer.current) clearTimeout(timer.current);
        setOpen(true);
      }}
      onMouseLeave={() => {
        timer.current = setTimeout(close, 140);
      }}
    >
      <button
        type="button"
        className={linkCls}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <NavIcon label={item.label} className="size-4 shrink-0" />
        {item.label}
        <ChevronDown className={cn("size-3.5 transition-transform duration-300", open && "rotate-180")} aria-hidden />
        {active && <span className="absolute bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-accent" aria-hidden />}
      </button>
      <div
        id={panelId}
        className={cn(
          "absolute left-1/2 top-full w-[340px] -translate-x-1/2 pt-3 transition-[opacity,transform] duration-300 ease-[var(--ease-out)]",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
        )}
      >
        <ul className="glass rounded-3xl p-2 shadow-[0_24px_60px_-20px_hsl(var(--shadow-color)/calc(0.75*var(--shadow-k)))]">
          {item.children.map((child) => (
            <li key={child.href}>
              <Link
                href={child.href}
                onClick={close}
                className="group block rounded-2xl px-4 py-3 transition-colors hover:bg-ink/[0.05] focus-visible:bg-ink/[0.05]"
              >
                <span className="flex items-center justify-between text-[14px] font-medium text-fg">
                  {child.label}
                  <ArrowUpRight className="size-3.5 text-muted opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-brand group-hover:opacity-100" aria-hidden />
                </span>
                {child.description && <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">{child.description}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function MobileMenu({ open, onClose, signedIn }: { open: boolean; onClose: () => void; signedIn: boolean }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onResize = () => window.innerWidth >= 1024 && onClose();
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open, onClose]);

  return (
    <div
      id="mobile-menu"
      className={cn(
        "pointer-events-auto fixed inset-0 top-0 -z-10 bg-bg-deep/96 backdrop-blur-xl transition-[opacity,visibility] duration-300 lg:hidden",
        open ? "visible opacity-100" : "invisible opacity-0",
      )}
      aria-hidden={!open}
    >
      <nav aria-label="Mobile" className="container-x h-full overflow-y-auto pb-10 pt-24">
        <ul className="space-y-1">
          {MAIN_NAV.map((item) => (
            <li key={item.label} className="border-b border-line py-3">
              <Link href={item.href} onClick={onClose} className={cn("inline-flex items-center gap-3 font-display text-[28px] tracking-[-0.03em] text-fg", item.label === HIGHLIGHT && "rounded-full border border-accent/60 bg-accent/15 px-4 py-1 text-brand")} tabIndex={open ? 0 : -1}>
                <NavIcon label={item.label} className="size-6 shrink-0 text-brand" />
                {item.label}
              </Link>
              {item.children && (
                <ul className="mt-2 grid gap-1">
                  {item.children
                    .filter((c) => c.href !== item.href)
                    .map((c) => (
                      <li key={c.href}>
                        <Link href={c.href} onClick={onClose} className="block py-1.5 text-[15px] text-muted hover:text-fg" tabIndex={open ? 0 : -1}>
                          {c.label}
                        </Link>
                      </li>
                    ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
        <Link
          href={signedIn ? "/academy" : "/login"}
          onClick={onClose}
          tabIndex={open ? 0 : -1}
          className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-[15px] font-medium text-accent-ink"
        >
          {signedIn ? "My Academy" : "Student Login"} <ArrowUpRight className="size-4" aria-hidden />
        </Link>
        <ThemeToggle withLabel className="mt-3 w-full border border-line" />
      </nav>
    </div>
  );
}
