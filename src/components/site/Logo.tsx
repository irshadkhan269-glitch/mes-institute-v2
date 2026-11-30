import Link from "next/link";
import { cn } from "@/lib/utils";

/** Mark: three candles whose silhouette forms an "M" (the institute's monogram), in logo green on the dark box. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden className={cn("size-7", className)}>
      <rect width="28" height="28" rx="7" fill="#08110D" />
      <path d="M8.5 5.5v17M14 9v11.5M19.5 4.5v18" stroke="#39E27A" strokeWidth="1" strokeLinecap="round" opacity=".5" />
      <rect x="6.5" y="8.5" width="4" height="11.5" rx="1" fill="#39E27A" />
      <rect x="12" y="12" width="4" height="6.5" rx="1" fill="#08110D" stroke="#39E27A" strokeWidth="1" />
      <rect x="17.5" y="7" width="4" height="13" rx="1" fill="#39E27A" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)} aria-label="MES Institute home">
      <LogoMark className="transition-transform duration-300 group-hover:-translate-y-0.5" />
      <span className="font-display text-[17px] leading-none tracking-[-0.03em] text-fg">
        <span className="font-semibold">MES</span> <span className="font-normal text-fg/70">Institute</span>
      </span>
    </Link>
  );
}
