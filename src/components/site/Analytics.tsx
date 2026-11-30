"use client";

import Script from "next/script";
import { useSyncExternalStore } from "react";

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const KEY = "mes-consent-v1";

type Consent = "granted" | "denied" | null;

const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function readConsent(): Consent {
  try {
    const v = localStorage.getItem(KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

/**
 * Google Analytics + Meta Pixel adapters. Nothing loads unless (a) the ID is configured and
 * (b) the visitor has opted in. The banner only appears when at least one tracker is configured.
 */
export function Analytics() {
  const configured = Boolean(GA_ID || PIXEL_ID);
  // "unknown" on the server and during hydration, so the banner never flashes in SSR HTML.
  const consent = useSyncExternalStore<Consent | "unknown">(subscribe, readConsent, () => "unknown");
  const ready = consent !== "unknown";

  const choose = (v: Exclude<Consent, null>) => {
    try {
      localStorage.setItem(KEY, v);
    } catch {}
    listeners.forEach((l) => l());
  };

  if (!configured || !ready) return null;

  return (
    <>
      {consent === "granted" && GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}',{anonymize_ip:true});`}
          </Script>
        </>
      )}
      {consent === "granted" && PIXEL_ID && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL_ID}');fbq('track','PageView');`}
        </Script>
      )}
      {consent === null && (
        <div role="dialog" aria-label="Cookie preferences" className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-xl md:inset-x-auto md:right-6 md:bottom-6">
          <div className="glass rounded-3xl p-5 shadow-2xl">
            <p className="text-[14px] leading-relaxed text-fg/90">
              We use optional analytics cookies to understand how learners use the site. Essential cookies (sign-in)
              are always on.
            </p>
            <div className="mt-4 flex gap-2">
              <button onClick={() => choose("granted")} className="h-10 rounded-full bg-fg px-5 text-[13.5px] font-medium text-bg-deep hover:bg-accent">
                Allow analytics
              </button>
              <button onClick={() => choose("denied")} className="h-10 rounded-full border border-line-strong px-5 text-[13.5px] text-fg hover:border-fg/40">
                Essential only
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
