"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { safeNext } from "@/lib/utils";

const noSubscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;
const readHash = () => window.location.hash;
const readSearch = () => window.location.search;

/**
 * Finishes an email link: reads the session from the URL fragment (it never reaches a server), stores it in
 * this browser's cookies, removes it from the address bar and continues to the reset form or the next page.
 */
export function ConfirmLink() {
  const router = useRouter();
  const isClient = useSyncExternalStore(noSubscribe, onClient, onServer);
  const hash = useSyncExternalStore(noSubscribe, readHash, () => "");
  const search = useSyncExternalStore(noSubscribe, readSearch, () => "");
  const [failed, setFailed] = useState<string | null>(null);

  const h = new URLSearchParams(hash.replace(/^#/, ""));
  const q = new URLSearchParams(search);
  const accessToken = h.get("access_token");
  const refreshToken = h.get("refresh_token");
  const type = h.get("type");
  const linkError = h.get("error_description") || q.get("error_description");
  const next = type === "recovery" ? "/reset-password" : safeNext(q.get("next"), "/academy");

  useEffect(() => {
    if (!accessToken || !refreshToken) return;
    let cancelled = false;
    createClient()
      .auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
      .then(({ error }) => {
        if (cancelled) return;
        window.history.replaceState(null, "", window.location.pathname);
        if (error) return setFailed("This link has expired or was already used.");
        router.replace(next);
        router.refresh();
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, refreshToken, next, router]);

  const problem = failed ?? (linkError ? linkError.replace(/\+/g, " ") : isClient && !accessToken ? "This link is missing its sign-in details." : null);

  if (problem) {
    return (
      <div className="space-y-4 text-[14.5px] leading-relaxed text-muted" role="alert">
        <p className="text-fg">{problem}</p>
        <p>
          Links work once and expire after a while. Request a fresh one — and open it on the same device (any browser is
          fine).
        </p>
        <p className="flex flex-wrap gap-4">
          <Link href="/forgot-password" className="text-fg underline underline-offset-4">
            Request a new reset link
          </Link>
          <Link href="/login" className="text-fg underline underline-offset-4">
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <p className="flex items-center gap-2.5 text-[14.5px] text-muted" role="status">
      <Loader2 className="size-4 animate-spin text-brand" aria-hidden /> Signing you in…
    </p>
  );
}
