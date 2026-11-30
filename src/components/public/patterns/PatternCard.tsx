import Link from "next/link";
import { ArrowUpRight, Captions, Sparkles } from "lucide-react";
import { BIAS_LABEL, FAMILY_LABEL, type ChartPattern } from "@/content/chart-patterns";
import { getNarration, hasVoice } from "@/content/pattern-narration";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PatternThumb } from "./PatternChart";
import { formatClock, lessonSeconds } from "./timeline";

/** Library card: finished-chart thumbnail, bias, length and narration status. Server component. */
export function PatternCard({ pattern, className }: { pattern: ChartPattern; className?: string }) {
  const narration = getNarration(pattern.slug);
  const ids = pattern.steps.map((s) => s.id);
  const voiced = hasVoice(narration, ids);
  const clipSeconds = voiced ? Object.fromEntries(Object.entries(narration.clips).map(([id, c]) => [id, c.duration ?? 0])) : undefined;
  return (
    <Link
      href={`/chart-patterns/${pattern.slug}`}
      className={cn(
        "panel group flex flex-col overflow-hidden transition-colors hover:border-accent/40 focus-visible:border-accent/60",
        className,
      )}
    >
      <div className="relative border-b border-line bg-[var(--bg-deep)] p-3">
        <PatternThumb pattern={pattern} />
        <span className="glass absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10.5px] text-fg/85 transition-colors group-hover:border-accent/40">
          ▶ {formatClock(lessonSeconds(pattern, clipSeconds))}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={pattern.bias === "bullish" ? "accent" : "default"}>{BIAS_LABEL[pattern.bias]}</Badge>
          <Badge>{FAMILY_LABEL[pattern.family]}</Badge>
        </div>
        <h3 className="mt-4 flex items-start justify-between gap-3 text-[19px] tracking-[-0.02em]">
          {pattern.name}
          <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted transition-colors group-hover:text-brand" aria-hidden />
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">{pattern.summary}</p>
        <p className="mt-auto flex items-center gap-1.5 pt-5 text-[12px] text-fg/70">
          {voiced ? <Sparkles className="size-3.5 text-brand" aria-hidden /> : <Captions className="size-3.5 text-brand" aria-hidden />}
          {voiced ? "AI voice · captions · transcript" : "Captions · transcript"}
        </p>
      </div>
    </Link>
  );
}
