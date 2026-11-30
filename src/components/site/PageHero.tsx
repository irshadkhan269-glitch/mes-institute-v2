import { cn } from "@/lib/utils";

/** Inner-page hero: eyebrow, display title, lede. Sits under the floating nav. */
export function PageHero({
  eyebrow,
  title,
  lede,
  children,
  className,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative overflow-hidden border-b border-line bg-bg pb-16 pt-36 md:pb-24 md:pt-44", className)}>
      <div aria-hidden className="grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-3xl" />
      <div className="container-x relative">
        <p className="eyebrow flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-accent" aria-hidden />
          {eyebrow}
        </p>
        <h1 className="display-2 mt-5 max-w-4xl">{title}</h1>
        {lede && <p className="lede mt-6 max-w-2xl">{lede}</p>}
        {children && <div className="mt-9">{children}</div>}
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lede,
  className,
  align = "left",
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  className?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={cn(align === "center" && "mx-auto text-center", "max-w-3xl", className)}>
      {eyebrow && (
        <p className={cn("eyebrow flex items-center gap-2", align === "center" && "justify-center")}>
          <span className="size-1.5 rounded-full bg-accent" aria-hidden />
          {eyebrow}
        </p>
      )}
      <h2 className="display-3 mt-4">{title}</h2>
      {lede && <p className="lede mt-4">{lede}</p>}
    </div>
  );
}
