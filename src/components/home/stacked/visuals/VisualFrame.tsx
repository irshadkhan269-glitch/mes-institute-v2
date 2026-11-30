import { cn } from "@/lib/utils";

/** Shared chrome for card visuals: inset glass panel with a window bar and an honesty label. */
export function VisualFrame({
  label,
  note,
  children,
  className,
}: {
  label: string;
  note?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex h-full min-h-[inherit] flex-col overflow-hidden rounded-[20px] border border-ink/[0.08] bg-[color-mix(in_srgb,var(--bg-deep)_72%,transparent)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_30px_60px_-30px_hsl(var(--shadow-color)/calc(0.8*var(--shadow-k)))]",
        className,
      )}
    >
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-ink/[0.06] px-4">
        <span className="size-2 rounded-full bg-ink/15" aria-hidden />
        <span className="size-2 rounded-full bg-ink/15" aria-hidden />
        <span className="size-2 rounded-full bg-ink/15" aria-hidden />
        <span className="mono ml-2 truncate text-[10.5px] uppercase tracking-[0.16em] text-muted">{label}</span>
        {note && (
          <span className="mono ml-auto shrink-0 rounded-full border border-accent/25 bg-accent/[0.07] px-2 py-0.5 text-[9.5px] uppercase tracking-[0.16em] text-brand/90">
            {note}
          </span>
        )}
      </div>
      <div className="@container relative min-h-0 flex-1">{children}</div>
    </div>
  );
}
