export function AuthCard({ eyebrow, title, lede, children }: { eyebrow: string; title: string; lede?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="glass rounded-[28px] p-6 shadow-[0_30px_80px_-30px_hsl(var(--shadow-color)/calc(0.8*var(--shadow-k)))] sm:p-9">
      <p className="eyebrow flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-accent" aria-hidden />
        {eyebrow}
      </p>
      <h1 className="mt-4 font-display text-[32px] leading-[1.05] tracking-[-0.035em] text-fg sm:text-[36px]">{title}</h1>
      {lede && <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{lede}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-[13.5px] text-fg">
      {message}
    </p>
  );
}
