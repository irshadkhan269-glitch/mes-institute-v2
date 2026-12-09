import { cn } from "@/lib/utils";

/**
 * Top of an inner page. The large eyebrow / headline / lede block is no longer shown: the page starts straight
 * with its content under the floating menu. The headline stays in the page for screen readers and search engines.
 * Pass `keepTitle` on pages whose title names the thing itself (a broker, a calculator) to show it in a smaller size.
 * Any children (buttons, notes) are still shown.
 */
export function PageHero({
  eyebrow,
  title,
  lede,
  children,
  className,
  keepTitle = false,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  keepTitle?: boolean;
}) {
  const visible = keepTitle || Boolean(children);
  return (
    <section className={cn("relative bg-bg", visible ? "border-b border-line pb-8 pt-28 md:pb-10 md:pt-32" : "pt-16 md:pt-20", className)}>
      <div className="container-x relative">
        {keepTitle ? (
          <h1 className="font-display text-[30px] leading-tight tracking-[-0.03em] text-fg md:text-[38px]">{title}</h1>
        ) : (
          <h1 className="sr-only">
            {eyebrow}: {title}
          </h1>
        )}
        {lede && <p className="sr-only">{lede}</p>}
        {children && <div className={cn(keepTitle && "mt-6")}>{children}</div>}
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
