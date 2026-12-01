"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BellRing,
  Award,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  CreditCard,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  Shield,
  Target,
  TicketPercent,
  Users,
  UsersRound,
  Video,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/site/Logo";
import { ADMIN_MODULES, type AdminModuleKey } from "@/lib/admin/modules";
import { cn } from "@/lib/utils";

const ICONS: Record<AdminModuleKey, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  students: GraduationCap,
  enquiries: Inbox,
  staff: UsersRound,
  courses: BookOpen,
  lessons: Video,
  batches: Users,
  "live-classes": CalendarClock,
  assessments: ListChecks,
  challenge: Target,
  enrolments: ClipboardCheck,
  payments: CreditCard,
  promotions: TicketPercent,
  ipos: BellRing,
  certificates: Award,
  settings: Settings,
  audit: ScrollText,
};

export function AdminShell({
  modules,
  user,
  children,
}: {
  modules: AdminModuleKey[];
  user: { name: string; email: string | null; roleLabel: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // The drawer is "open for this path": navigating anywhere closes it without an effect.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (v: boolean) => setOpenPath(v ? pathname : null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenPath(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const allowed = ADMIN_MODULES.filter((m) => modules.includes(m.key));
  const groups = [...new Set(allowed.map((m) => m.group))];
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/"));

  const nav = (
    <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
      {groups.map((g) => (
        <div key={g} className="mb-5">
          <p className="px-3 pb-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">{g}</p>
          <ul className="space-y-0.5">
            {allowed
              .filter((m) => m.group === g)
              .map((m) => {
                const Icon = ICONS[m.key];
                const active = isActive(m.href);
                return (
                  <li key={m.key}>
                    <Link
                      href={m.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13.5px] transition-colors",
                        active ? "bg-accent/10 text-fg" : "text-fg/65 hover:bg-ink/[0.04] hover:text-fg",
                      )}
                    >
                      <Icon className={cn("size-4", active ? "text-brand" : "text-muted")} aria-hidden />
                      {m.label}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <Link href="/admin" className="flex items-center gap-2.5">
      <LogoMark className="size-6" />
      <span className="font-display text-[15px] tracking-[-0.02em]">
        <span className="font-semibold">MES</span> <span className="text-fg/60">Admin</span>
      </span>
    </Link>
  );

  return (
    <div className="min-h-dvh bg-bg-deep text-fg lg:grid lg:grid-cols-[248px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-bg lg:flex">
        <div className="flex h-16 items-center border-b border-line px-5">{brand}</div>
        {nav}
        <div className="border-t border-line p-3">
          <Link href="/" className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13px] text-muted hover:bg-ink/[0.04] hover:text-fg">
            <Shield className="size-4" aria-hidden /> View website
          </Link>
        </div>
      </aside>

      {/* Mobile drawer */}
      <div className={cn("fixed inset-0 z-50 lg:hidden", open ? "visible" : "invisible")} aria-hidden={!open}>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className={cn("absolute inset-0 bg-black/60 transition-opacity", open ? "opacity-100" : "opacity-0")}
        />
        <aside
          id="admin-drawer"
          className={cn(
            "absolute inset-y-0 left-0 flex w-[272px] flex-col border-r border-line bg-bg transition-transform duration-300",
            open ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex h-14 items-center justify-between border-b border-line px-4">
            {brand}
            <button type="button" onClick={() => setOpen(false)} className="inline-flex size-9 items-center justify-center rounded-full text-muted hover:text-fg" aria-label="Close menu">
              <X className="size-4" aria-hidden />
            </button>
          </div>
          {nav}
        </aside>
      </div>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-line bg-bg-deep/85 px-4 backdrop-blur-xl md:h-16 md:px-8">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex size-9 items-center justify-center rounded-full border border-line-strong text-fg lg:hidden"
              aria-label="Open admin menu"
              aria-expanded={open}
              aria-controls="admin-drawer"
            >
              <Menu className="size-4" aria-hidden />
            </button>
            <span className="lg:hidden">{brand}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-[13px] leading-tight text-fg">{user.name}</p>
              <p className="text-[11.5px] leading-tight text-muted">{user.email}</p>
            </div>
            <span className="rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-brand">
              {user.roleLabel}
            </span>
            <form action="/auth/signout" method="post">
              <button type="submit" aria-label="Sign out" className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-line-strong px-3 text-[12.5px] text-fg/80 hover:text-fg">
                <LogOut className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </header>
        <main id="main" className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
