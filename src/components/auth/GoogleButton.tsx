"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { googleSignInAction } from "@/app/(auth)/actions";
import { FormError } from "./AuthCard";

/** "Continue with Google" with an "or" divider under it. Sends the visitor to Google and back, signed in. */
export function GoogleButton({ next }: { next?: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function go() {
    setError(null);
    start(async () => {
      const res = await googleSignInAction({ next });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.redirectTo) window.location.assign(res.redirectTo);
    });
  }

  return (
    <div className="mb-6">
      <FormError message={error} />
      <button
        type="button"
        onClick={go}
        disabled={pending}
        className="mt-1 inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-line-strong bg-card text-[15px] font-medium text-fg transition-colors hover:border-accent/60 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <span aria-hidden className="grid size-6 place-items-center rounded-full border border-line-strong text-[13px] font-semibold">
            G
          </span>
        )}
        Continue with Google
      </button>
      <div className="mt-6 flex items-center gap-4 text-[12.5px] text-muted" aria-hidden>
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
}
