import * as React from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const tones = {
  info: { cls: "border-line-strong bg-ink/[0.03] text-fg", Icon: Info },
  success: { cls: "border-accent/40 bg-accent/10 text-fg", Icon: CheckCircle2 },
  warn: { cls: "border-warn/40 bg-warn/10 text-fg", Icon: AlertTriangle },
  danger: { cls: "border-danger/40 bg-danger/10 text-fg", Icon: AlertTriangle },
} as const;

function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof tones;
  title?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const { cls, Icon } = tones[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-3 rounded-2xl border p-4 text-[14px]", cls, className)}>
      <Icon className={cn("mt-0.5 size-4 shrink-0", tone === "success" ? "text-brand" : tone === "warn" ? "text-warn" : tone === "danger" ? "text-danger" : "text-muted")} aria-hidden />
      <div className="min-w-0">
        {title ? <p className="font-medium text-fg">{title}</p> : null}
        {children ? <div className={cn("leading-relaxed text-muted", title && "mt-1")}>{children}</div> : null}
      </div>
    </div>
  );
}

export { Alert };
