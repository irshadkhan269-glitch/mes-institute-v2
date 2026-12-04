import Link from "next/link";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { humanize } from "@/lib/admin/format";
import { hrefWith, type SP } from "@/lib/admin/params";

/* ─── Page chrome ─────────────────────────────────────────────────────────── */

export function AdminPageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-3 inline-flex items-center gap-1 text-[12.5px] text-muted hover:text-fg">
            <ChevronLeft className="size-3.5" aria-hidden /> {back.label}
          </Link>
        )}
        <h1 className="font-display text-[26px] font-medium tracking-[-0.03em] text-fg md:text-[30px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  id,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("rounded-2xl border border-line bg-card/70", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="font-display text-[16px] font-medium tracking-[-0.01em] text-fg">{title}</h2>}
            {description && <p className="mt-0.5 text-[12.5px] text-muted">{description}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

/* ─── Tables ──────────────────────────────────────────────────────────────── */

export function Table({ children, caption, className }: { children: React.ReactNode; caption?: string; className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-2xl border border-line bg-card/60", className)}>
      <table className="w-full min-w-[640px] border-collapse text-left text-[13.5px]">
        {caption && <caption className="sr-only">{caption}</caption>}
        {children}
      </table>
    </div>
  );
}

export function Th({ children, className, align }: { children?: React.ReactNode; className?: string; align?: "right" | "center" }) {
  return (
    <th
      scope="col"
      className={cn(
        "border-b border-line bg-ink/[0.02] px-4 py-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted",
        align === "right" && "text-right",
        align === "center" && "text-center",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className, align, colSpan }: { children?: React.ReactNode; className?: string; align?: "right" | "center"; colSpan?: number }) {
  return (
    <td
      colSpan={colSpan}
      className={cn("border-b border-line/70 px-4 py-3 align-middle text-fg/90", align === "right" && "text-right", align === "center" && "text-center", className)}
    >
      {children}
    </td>
  );
}

export function Tr({ children, className }: { children: React.ReactNode; className?: string }) {
  return <tr className={cn("transition-colors hover:bg-ink/[0.02] [&:last-child>td]:border-b-0", className)}>{children}</tr>;
}

export function EmptyState({ title, description, action }: { title: string; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center">
      <Inbox className="size-6 text-muted" aria-hidden />
      <p className="mt-3 text-[14.5px] font-medium text-fg">{title}</p>
      {description && <p className="mt-1 max-w-md text-[13px] text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ─── Status badges ───────────────────────────────────────────────────────── */

const TONE: Record<string, "accent" | "warn" | "danger" | "default" | "solid"> = {
  published: "accent",
  active: "accent",
  paid: "accent",
  captured: "accent",
  issued: "accent",
  approved: "accent",
  open: "accent",
  in_progress: "accent",
  enrolled: "accent",
  present: "accent",
  processed: "accent",
  completed: "default",
  qualified: "accent",
  draft: "default",
  planned: "default",
  archived: "default",
  new: "warn",
  requested: "warn",
  awaiting_payment: "warn",
  pending: "warn",
  created: "default",
  follow_up: "warn",
  contacted: "default",
  late: "warn",
  excused: "default",
  failed: "danger",
  rejected: "danger",
  cancelled: "danger",
  revoked: "danger",
  refunded: "default",
  absent: "danger",
  not_interested: "default",
  invalid: "danger",
  inactive: "danger",
};

export function StatusBadge({ status, label }: { status: string | null | undefined; label?: string }) {
  if (!status) return <span className="text-muted">—</span>;
  return <Badge variant={TONE[status] ?? "default"}>{label ?? humanize(status)}</Badge>;
}

/* ─── KPI ─────────────────────────────────────────────────────────────────── */

export function Kpi({ label, value, hint, href }: { label: string; value: React.ReactNode; hint?: React.ReactNode; href?: string }) {
  const body = (
    <>
      <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-3 font-display text-[30px] font-medium leading-none tracking-[-0.03em] text-fg tabular-nums">{value}</p>
      {hint && <p className="mt-2 text-[12.5px] text-muted">{hint}</p>}
    </>
  );
  const cls = "block rounded-2xl border border-line bg-card/70 p-5 transition-colors";
  return href ? (
    <Link href={href} className={cn(cls, "hover:border-accent/40")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* ─── Filters + pagination ────────────────────────────────────────────────── */

/** GET form for search/filter controls. Children are inputs/selects with `name`s. */
export function FilterBar({ children, action, resetHref }: { children: React.ReactNode; action: string; resetHref?: string }) {
  return (
    <form method="get" action={action} role="search" className="mb-4 flex flex-wrap items-end gap-2">
      {children}
      <button type="submit" className="h-10 cursor-pointer rounded-full bg-fg px-4 text-[13px] font-medium text-bg-deep hover:bg-accent">
        Apply
      </button>
      {resetHref && (
        <Link href={resetHref} className="inline-flex h-10 items-center rounded-full px-3 text-[13px] text-muted hover:text-fg">
          Reset
        </Link>
      )}
    </form>
  );
}

export function Pagination({ base, sp, page, pageSize, total }: { base: string; sp: SP; page: number; pageSize: number; total: number | null }) {
  const count = total ?? 0;
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (count <= pageSize) {
    return <p className="mt-3 text-[12.5px] text-muted">{count} {count === 1 ? "record" : "records"}</p>;
  }
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(count, page * pageSize);
  const linkCls = "inline-flex h-8 items-center gap-1 rounded-full border border-line-strong px-3 text-[12.5px] text-fg hover:border-ink/30";
  return (
    <nav aria-label="Pagination" className="mt-3 flex items-center justify-between gap-3 text-[12.5px] text-muted">
      <p>
        {from}–{to} of {count}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link className={linkCls} href={hrefWith(base, sp, { page: page - 1 })} rel="prev">
            <ChevronLeft className="size-3.5" aria-hidden /> Previous
          </Link>
        ) : null}
        <span className="mono">
          {page} / {pages}
        </span>
        {page < pages ? (
          <Link className={linkCls} href={hrefWith(base, sp, { page: page + 1 })} rel="next">
            Next <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

/* ─── Dense form controls ─────────────────────────────────────────────────── */

export function FormRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid gap-4 sm:grid-cols-2", className)}>{children}</div>;
}

type LabelProps = { label: React.ReactNode; hint?: React.ReactNode; className?: string; id: string };

export function TextField({ label, hint, className, id, ...props }: LabelProps & React.ComponentProps<"input">) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[12.5px] font-medium text-fg/85">
        {label}
      </label>
      <Input id={id} {...props} className="h-10 rounded-lg px-3 text-[14px]" aria-describedby={hint ? `${id}-hint` : undefined} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-[12px] text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextAreaField({ label, hint, className, id, ...props }: LabelProps & React.ComponentProps<"textarea">) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[12.5px] font-medium text-fg/85">
        {label}
      </label>
      <Textarea id={id} {...props} className="min-h-24 rounded-lg px-3 py-2 text-[14px]" aria-describedby={hint ? `${id}-hint` : undefined} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-[12px] text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function SelectField({
  label,
  hint,
  className,
  id,
  options,
  placeholder,
  ...props
}: LabelProps & React.ComponentProps<"select"> & { options: { value: string; label: string }[]; placeholder?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[12.5px] font-medium text-fg/85">
        {label}
      </label>
      <NativeSelect id={id} {...props} className="h-10 rounded-lg px-3 pr-9 text-[14px]">
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </NativeSelect>
      {hint && <p className="mt-1 text-[12px] text-muted">{hint}</p>}
    </div>
  );
}

export function CheckboxField({ label, hint, id, className, ...props }: LabelProps & React.ComponentProps<"input">) {
  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <input id={id} type="checkbox" {...props} className="mt-0.5 size-4 cursor-pointer accent-[var(--brand)]" />
      <div>
        <label htmlFor={id} className="cursor-pointer text-[13.5px] text-fg/90">
          {label}
        </label>
        {hint && <p className="text-[12px] text-muted">{hint}</p>}
      </div>
    </div>
  );
}

/** Compact select for filter bars (GET forms). */
export function FilterSelect({ name, label, value, options }: { name: string; label: string; value?: string; options: { value: string; label: string }[] }) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
        {label}
      </label>
      <NativeSelect id={`f-${name}`} name={name} defaultValue={value ?? ""} className="h-10 w-auto min-w-36 rounded-lg px-3 pr-9 text-[13.5px]">
        <option value="">All</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}

export function FilterSearch({ value, placeholder = "Search…", name = "q" }: { value?: string; placeholder?: string; name?: string }) {
  return (
    <div className="min-w-56 flex-1 sm:max-w-sm">
      <label htmlFor={`f-${name}`} className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
        Search
      </label>
      <Input id={`f-${name}`} type="search" name={name} defaultValue={value} placeholder={placeholder} className="h-10 rounded-lg px-3 text-[13.5px]" />
    </div>
  );
}

export function DetailList({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((it) => (
        <div key={it.label} className="min-w-0">
          <dt className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{it.label}</dt>
          <dd className="mt-1 break-words text-[14px] text-fg/90">{it.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function LinkButton({ href, children, variant = "primary" }: { href: string; children: React.ReactNode; variant?: "primary" | "secondary" }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13.5px] font-medium transition-colors",
        variant === "primary" ? "bg-accent text-accent-ink hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]" : "border border-line-strong text-fg hover:border-ink/30",
      )}
    >
      {children}
    </Link>
  );
}

/** Collapsible "create" panel without client JS. */
export function Disclosure({ summary, children, defaultOpen }: { summary: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group mb-6 rounded-2xl border border-line bg-card/70 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-[14px] font-medium text-fg">
        {summary}
        <ChevronRight className="size-4 text-muted transition-transform group-open:rotate-90" aria-hidden />
      </summary>
      <div className="border-t border-line p-5">{children}</div>
    </details>
  );
}
