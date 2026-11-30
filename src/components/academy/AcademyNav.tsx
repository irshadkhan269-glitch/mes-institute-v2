"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  Target,
  UserRound,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/site/Logo";
import { cn } from "@/lib/utils";

export const ACADEMY_NAV = [
  { href: "/academy", label: "Dashboard", icon: LayoutDashboard },
  { href: "/academy/courses", label: "My Courses", icon: BookOpen },
  { href: "/academy/challenge", label: "Challenge", icon: Target },
  { href: "/academy/live", label: "Live Classes", icon: CalendarClock },
  { href: "/academy/assessments", label: "Assessments", icon: ClipboardCheck },
  { href: "/academy/certificates", label: "Certificates", icon: Award },
  { href: "/academy/orders", label: "Orders", icon: Receipt },
  { href: "/academy/profile", label: "Profile", icon: UserRound },
  { href: "/academy/settings", label: "Settings", icon: Settings },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/academy" ? pathname === "/academy" : pathname === href || pathname.startsWith(href + "/");
}

function NavList({ pathname, onNavigate, showChallenge }: { pathname: string; onNavigate?: () => void; showChallenge: boolean }) {
  return (
    <ul className="space-y-1">
      {ACADEMY_NAV.filter((item) => showChallenge || item.href !== "/academy/challenge").map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-3 rounded-xl px-3.5 text-[14px] transition-colors",
                active ? "bg-accent/10 text-fg shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--accent)_25%,transparent)]" : "text-muted hover:bg-ink/[0.04] hover:text-fg",
              )}
            >
              <Icon className={cn("size-[18px]", active ? "text-brand" : "")} aria-hidden />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SignOut() {
  return (
    <form action="/auth/signout" method="post">
      <button type="submit" className="flex h-11 w-full items-center gap-3 rounded-xl px-3.5 text-[14px] text-muted transition-colors hover:bg-ink/[0.04] hover:text-fg">
        <LogOut className="size-[18px]" aria-hidden /> Sign out
      </button>
    </form>
  );
}

export function AcademyNav({ name, email, showChallenge = false }: { name: string; email: string | null; showChallenge?: boolean }) {
  const pathname = usePathname();
  // The drawer is open only for the path it was opened on, so navigating closes it without an effect.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (v: boolean) => setOpenPath(v ? pathname : null);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenPath(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "S";

  const Profile = (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/15 font-display text-[13px] font-semibold text-brand">{initials}</span>
      <div className="min-w-0">
        <p className="truncate text-[13.5px] font-medium text-fg">{name || "Student"}</p>
        {email && <p className="truncate text-[12px] text-muted">{email}</p>}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-line bg-bg-deep/80 px-4 py-6 lg:flex print:hidden">
        <Link href="/" className="flex items-center gap-2.5 px-2" aria-label="MES Institute home">
          <LogoMark />
          <span className="font-display text-[16px] tracking-[-0.03em]"><span className="font-semibold">MES</span> <span className="text-fg/70">Academy</span></span>
        </Link>
        <nav aria-label="Academy" className="mt-9 flex-1 overflow-y-auto">
          <NavList pathname={pathname} showChallenge={showChallenge} />
        </nav>
        <div className="space-y-2 border-t border-line pt-4">
          {Profile}
          <SignOut />
        </div>
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-line bg-bg-deep/90 px-4 backdrop-blur-xl lg:hidden print:hidden">
        <Link href="/academy" className="flex items-center gap-2" aria-label="Academy dashboard">
          <LogoMark className="size-6" />
          <span className="font-display text-[15px] tracking-[-0.03em]"><span className="font-semibold">MES</span> <span className="text-fg/70">Academy</span></span>
        </Link>
        <button type="button" onClick={() => setOpen(true)} className="inline-flex size-11 items-center justify-center rounded-full text-fg" aria-label="Open academy menu" aria-expanded={open} aria-controls="academy-drawer">
          <Menu className="size-5" aria-hidden />
        </button>
      </div>
      <div className={cn("fixed inset-0 z-50 lg:hidden print:hidden", open ? "visible" : "invisible")} aria-hidden={!open}>
        <button type="button" tabIndex={-1} aria-label="Close menu" onClick={() => setOpen(false)} className={cn("absolute inset-0 bg-black/60 transition-opacity", open ? "opacity-100" : "opacity-0")} />
        <div id="academy-drawer" role="dialog" aria-modal="true" aria-label="Academy menu" className={cn("absolute inset-y-0 left-0 flex w-[86%] max-w-[320px] flex-col border-r border-line bg-bg-deep px-4 py-5 transition-transform duration-300", open ? "translate-x-0" : "-translate-x-full")}>
          <div className="flex items-center justify-between px-2">
            <span className="eyebrow">Student Academy</span>
            <button type="button" onClick={() => setOpen(false)} className="inline-flex size-10 items-center justify-center rounded-full text-fg" aria-label="Close academy menu">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <nav aria-label="Academy" className="mt-6 flex-1 overflow-y-auto">
            <NavList pathname={pathname} onNavigate={() => setOpen(false)} showChallenge={showChallenge} />
          </nav>
          <div className="space-y-2 border-t border-line pt-4">
            {Profile}
            <SignOut />
          </div>
        </div>
      </div>
    </>
  );
}
