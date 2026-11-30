"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Secure embedded player with playback resume.
 * Speaks the player.js postMessage protocol (Bunny Stream) and Vimeo's message API to receive
 * `timeupdate`/`pause`/`ended`, then saves the position server-side (RLS-checked RPC).
 */
export function LessonPlayer({ lessonId, src, title, provider }: { lessonId: string; src: string; title: string; provider: "bunny" | "vimeo" }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const last = useRef({ saved: 0, position: 0, watched: 0 });
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    const origin = new URL(src).origin;
    const save = (keepalive = false) => {
      const { position, watched } = last.current;
      if (!position) return;
      last.current.saved = Date.now();
      fetch("/academy/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, position: Math.floor(position), watched: Math.floor(watched) }),
        keepalive,
      }).catch(() => {});
    };
    // Record that the lesson was opened
    fetch("/academy/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lessonId }) }).catch(() => {});

    const post = (msg: unknown) => frame.current?.contentWindow?.postMessage(JSON.stringify(msg), origin);
    const subscribe = () => {
      for (const ev of ["timeupdate", "pause", "ended"]) {
        if (provider === "bunny") post({ context: "player.js", version: "0.0.11", method: "addEventListener", value: ev, listener: ev });
        else post({ method: "addEventListener", value: ev });
      }
    };

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin) return;
      let data: Record<string, unknown>;
      try {
        data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      const event = data?.event as string | undefined;
      if (event === "ready") subscribe();
      const payload = (provider === "bunny" ? data?.value : data?.data) as { seconds?: number } | undefined;
      if (event === "timeupdate" && typeof payload?.seconds === "number") {
        last.current.position = payload.seconds;
        last.current.watched = Math.max(last.current.watched, payload.seconds);
        if (Date.now() - last.current.saved > 15_000) save();
      }
      if (event === "pause") save();
      if (event === "ended") {
        save();
        setEnded(true);
      }
    };
    window.addEventListener("message", onMessage);
    const onHide = () => save(true);
    window.addEventListener("pagehide", onHide);
    const t = window.setTimeout(subscribe, 1500); // in case 'ready' fired before we listened
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("pagehide", onHide);
      window.clearTimeout(t);
      save(true);
    };
  }, [lessonId, src, provider]);

  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-3xl border border-line bg-black">
        <iframe
          ref={frame}
          src={src}
          title={title}
          className="absolute inset-0 size-full"
          loading="lazy"
          allow="accelerometer; gyroscope; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
      {ended && <p className="mt-3 text-[13.5px] text-muted" role="status">Finished the video? Mark the lesson complete below.</p>}
    </div>
  );
}
