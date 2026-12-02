"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import type { ActionState, AdminAction } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

/**
 * Form bound to an admin server action. Shows an inline, screen-reader-announced result.
 * Server actions re-check permissions and validate input; this is only the UI.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  compact = false,
  silentSuccess = false,
  id,
  encType,
}: {
  action: AdminAction;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  compact?: boolean;
  /** Announce success to screen readers only (for dense controls like matrix cells). */
  silentSuccess?: boolean;
  id?: string;
  encType?: string;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  // React 19 resets uncontrolled forms after a successful action, and <select> ignores updated
  // defaultValue after mount — so edit forms would show stale values (and a second save could
  // silently revert them). Remount edit forms on each successful save so every field picks up
  // the freshly revalidated server values.
  const formKey = state?.ok && !resetOnSuccess ? `saved-${state.at}` : "form";
  return (
    <form key={formKey} ref={ref} id={id} action={formAction} encType={encType} className={className}>
      {children}
      <FormNotice state={state} compact={compact} silentSuccess={silentSuccess} />
    </form>
  );
}

export function FormNotice({ state, compact, silentSuccess }: { state: ActionState; compact?: boolean; silentSuccess?: boolean }) {
  return (
    <div aria-live="polite" className={cn((!state || (silentSuccess && state.ok)) && "sr-only")}>
      {state && (
        <p
          key={state.at}
          className={cn(
            "flex items-center gap-1.5 animate-in fade-in",
            compact ? "mt-1 text-[12px]" : "mt-3 text-[13px]",
            state.ok ? "text-brand" : "text-danger",
          )}
          role={state.ok ? "status" : "alert"}
        >
          {state.ok ? <CheckCircle2 className="size-3.5 shrink-0" aria-hidden /> : <XCircle className="size-3.5 shrink-0" aria-hidden />}
          {state.message}
        </p>
      )}
    </div>
  );
}

const btn = {
  primary: "bg-accent text-accent-ink hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]",
  secondary: "border border-line-strong bg-ink/[0.03] text-fg hover:border-ink/25 hover:bg-ink/[0.06]",
  ghost: "text-muted hover:bg-ink/5 hover:text-fg",
  danger: "border border-danger/40 bg-danger/10 text-danger hover:bg-danger/20",
} as const;

export function SubmitButton({
  children,
  variant = "primary",
  size = "md",
  className,
  confirm,
  name,
  value,
  title,
  disabled,
}: {
  children: React.ReactNode;
  variant?: keyof typeof btn;
  size?: "sm" | "md" | "xs";
  className?: string;
  /** When set, asks for confirmation before submitting (destructive actions). */
  confirm?: string;
  name?: string;
  value?: string;
  title?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      title={title}
      disabled={pending || disabled}
      aria-busy={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "md" && "h-10 px-5 text-[13.5px]",
        size === "sm" && "h-8 px-3.5 text-[12.5px]",
        size === "xs" && "h-7 px-2.5 text-[12px]",
        btn[variant],
        className,
      )}
    >
      {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
