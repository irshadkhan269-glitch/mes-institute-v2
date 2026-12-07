import { ArrowUpRight, ShieldAlert } from "lucide-react";
import { BROKER_DISCLOSURE, displayValue, type BrokerFact } from "@/lib/data/brokers";
import { cn } from "@/lib/utils";

/** Path that records the tap (after login) and forwards to the broker. A plain link, never prefetched. */
export const dematPath = (slug: string) => `/brokers/go/${slug}`;

export function OpenDematButton({ slug, name, className }: { slug: string; name: string; className?: string }) {
  return (
    <a
      href={dematPath(slug)}
      rel="nofollow"
      className={cn(
        "group inline-flex h-12 items-center justify-center gap-2 rounded-[14px] bg-accent px-5 text-[15px] font-medium text-accent-ink transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]",
        className,
      )}
    >
      Open Demat
      <span className="sr-only"> with {name}</span>
      <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </a>
  );
}

export function FactValue({ fact }: { fact: BrokerFact | null }) {
  if (!fact) return <span className="text-faint">Not listed</span>;
  const { text, draft } = displayValue(fact);
  return (
    <span>
      {text}
      {draft && (
        <span className="mono ml-2 rounded-full border border-line-strong px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-muted">Draft</span>
      )}
    </span>
  );
}

export function BrokerDisclosure({ extra, className }: { extra?: string | null; className?: string }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-[18px] border border-line bg-card p-5 text-[13.5px] leading-relaxed text-muted", className)}>
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
      <p>
        {BROKER_DISCLOSURE}
        {extra ? ` ${extra}` : ""}
      </p>
    </div>
  );
}

export function LoginNote({ className }: { className?: string }) {
  return (
    <p className={cn("text-[13px] text-muted", className)}>
      You will be asked to log in or create a free MES account first. Then you go to the broker&apos;s own site or app to open the account.
    </p>
  );
}
