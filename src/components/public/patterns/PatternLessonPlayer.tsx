"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Captions, CaptionsOff, Maximize2, Minimize2, Music, Pause, Play, RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import type { ChartPattern, LessonStep } from "@/content/chart-patterns";
import { LESSON_MUSIC } from "@/content/lesson-music";
import { hasVoice, type NarrationTrack } from "@/content/pattern-narration";
import { cn } from "@/lib/utils";
import { buildBars, priceDomain } from "./build-bars";
import { MusicBed } from "./lesson-music";
import { PatternChart } from "./PatternChart";
import { buildTimeline, finalFrame, formatClock, frameAt, stepAt, stepDurations, type Timeline } from "./timeline";

// ─── Client-only preferences ─────────────────────────────────────────────────
const MUSIC_KEY = "mes.patterns.music";
const musicListeners = new Set<() => void>();
function subscribeMusic(cb: () => void) {
  musicListeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === MUSIC_KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    musicListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}
function readMusic(): boolean {
  try {
    return localStorage.getItem(MUSIC_KEY) !== "off";
  } catch {
    return true;
  }
}
function saveMusic(on: boolean) {
  try {
    localStorage.setItem(MUSIC_KEY, on ? "on" : "off");
  } catch {
    /* private mode — the choice still applies to this page */
  }
  musicListeners.forEach((f) => f());
}
const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const readReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Captions overlay the picture from 640px up; on phones they sit under it so the chart stays visible. */
const WIDE_QUERY = "(min-width: 640px)";
const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia(WIDE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const readWide = () => window.matchMedia(WIDE_QUERY).matches;

function initialClipSeconds(track: NarrationTrack | null): Record<string, number> {
  const secs: Record<string, number> = {};
  if (track) for (const [id, clip] of Object.entries(track.clips)) if (clip.duration) secs[id] = clip.duration;
  return secs;
}

export type LessonLanguageOption = { id: string; label: string; short: string };

export function PatternLessonPlayer({
  pattern,
  narration,
  next,
  className,
  languages,
  lang,
  onLangChange,
  textLang,
}: {
  pattern: ChartPattern;
  narration: NarrationTrack | null;
  next?: { href: string; name: string };
  className?: string;
  /** Narration languages offered for this lesson; the switch shows only when there are two or more. */
  languages?: LessonLanguageOption[];
  lang?: string;
  onLangChange?: (id: string) => void;
  /** `lang` attribute for captions and transcript text (e.g. "hi-Latn" for Hinglish). */
  textLang?: string;
}) {
  const langSwitch =
    languages && languages.length > 1 && lang && onLangChange
      ? (size: "sm" | "lg") => <LangSwitch languages={languages} lang={lang} onChange={onLangChange} size={size} />
      : null;
  const steps = pattern.steps;
  const stepIds = useMemo(() => steps.map((s) => s.id), [steps]);
  const bars = useMemo(() => buildBars(pattern), [pattern]);
  const domain = useMemo(() => priceDomain(pattern, bars), [pattern, bars]);

  const reduced = useSyncExternalStore(subscribeReduced, readReduced, () => false);
  const wide = useSyncExternalStore(subscribeWide, readWide, () => true);
  const musicOn = useSyncExternalStore(subscribeMusic, readMusic, () => true);
  const voiced = hasVoice(narration, stepIds);

  const [clipSecs, setClipSecs] = useState<Record<string, number>>(() => initialClipSeconds(narration));
  const timeline = useMemo<Timeline>(() => buildTimeline(stepDurations(steps, voiced ? clipSecs : undefined)), [steps, voiced, clipSecs]);

  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioStepRef = useRef(-1);
  const tRef = useRef(0);
  const tlRef = useRef(timeline);
  const playingRef = useRef(false);
  const mutedRef = useRef(false);
  const musicRef = useRef<MusicBed | null>(null);
  const musicOnRef = useRef(true);

  useEffect(() => {
    tlRef.current = timeline;
  }, [timeline]);

  useEffect(() => {
    musicOnRef.current = musicOn;
    if (!musicOn) musicRef.current?.pause(0.4);
  }, [musicOn]);

  useEffect(() => () => musicRef.current?.dispose(), []);

  // ─── Voice-over ──────────────────────────────────────────────────────────
  const stopClip = useCallback(() => {
    audioStepRef.current = -1;
    audioRef.current?.pause();
  }, []);

  /** Play chapter k's narration from `offset` seconds (no-op for lessons without a voice-over). */
  const startClip = useCallback(
    (k: number, offset: number) => {
      const clip = hasVoice(narration, stepIds) ? narration.clips[stepIds[k]] : undefined;
      if (!clip) return stopClip();
      if (!audioRef.current) audioRef.current = new Audio();
      const a = audioRef.current;
      a.muted = mutedRef.current;
      if (a.getAttribute("src") !== clip.src) a.src = clip.src;
      const seekTo = () => {
        if (Number.isFinite(a.duration) && offset >= a.duration - 0.05) return stopClip();
        try {
          a.currentTime = offset;
        } catch {
          /* not seekable yet */
        }
      };
      if (a.readyState >= 1) seekTo();
      else a.addEventListener("loadedmetadata", seekTo, { once: true });
      audioStepRef.current = k;
      a.play().catch(() => {
        audioStepRef.current = -1;
      });
    },
    [narration, stepIds, stopClip],
  );

  /** Music level for the moment: tucked under the voice, a little up between lines, fuller with no voice. */
  const musicLevel = useCallback(() => {
    if (!hasVoice(narration, stepIds) || mutedRef.current) return LESSON_MUSIC.noVoice;
    const a = audioRef.current;
    const speaking = Boolean(a && audioStepRef.current >= 0 && !a.paused && !a.ended);
    return speaking ? LESSON_MUSIC.underVoice : LESSON_MUSIC.betweenLines;
  }, [narration, stepIds]);

  const startMusic = useCallback(() => {
    if (!musicOnRef.current) return;
    musicRef.current ??= new MusicBed();
    musicRef.current.play(musicLevel());
  }, [musicLevel]);

  // Learn real clip lengths shortly before the player scrolls into view, so the chapters line up with the voice.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !hasVoice(narration, stepIds)) return;
    let cancelled = false;
    const probes: HTMLAudioElement[] = [];
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        for (const id of stepIds) {
          const a = new Audio();
          a.preload = "metadata";
          a.addEventListener(
            "loadedmetadata",
            () => {
              if (cancelled || !Number.isFinite(a.duration)) return;
              setClipSecs((prev) => ({ ...prev, [id]: a.duration }));
            },
            { once: true },
          );
          a.src = narration.clips[id].src;
          probes.push(a);
        }
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      probes.forEach((a) => a.removeAttribute("src"));
    };
  }, [narration, stepIds]);

  useEffect(() => () => audioRef.current?.pause(), []);

  // ─── Clock ───────────────────────────────────────────────────────────────
  useEffect(() => {
    playingRef.current = playing;
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.25, (now - last) / 1000); // tolerate slow frames, but don't leap after a backgrounded tab
      last = now;
      const tl = tlRef.current;
      const k = stepAt(tl, tRef.current);
      const a = audioRef.current;
      let next = tRef.current + dt;
      // While a clip is playing it is the clock, so captions and chart stay locked to the voice.
      if (a && audioStepRef.current === k && !a.paused && !a.ended) next = Math.max(tRef.current, tl.starts[k] + a.currentTime);
      if (next >= tl.total) {
        tRef.current = tl.total;
        setT(tl.total);
        setPlaying(false);
        stopClip();
        musicRef.current?.pause(1.6, true);
        return;
      }
      const nk = stepAt(tl, next);
      if (nk !== k) startClip(nk, next - tl.starts[nk]);
      if (musicOnRef.current) musicRef.current?.setLevel(musicLevel());
      tRef.current = next;
      setT(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, startClip, stopClip, musicLevel]);

  const seek = useCallback(
    (to: number) => {
      const tl = tlRef.current;
      const v = Math.min(Math.max(0, to), tl.total);
      tRef.current = v;
      setT(v);
      setStarted(true);
      if (playingRef.current && v < tl.total) {
        const k = stepAt(tl, v);
        startClip(k, v - tl.starts[k]);
      } else stopClip();
    },
    [startClip, stopClip],
  );

  const play = useCallback(() => {
    const tl = tlRef.current;
    if (tRef.current >= tl.total - 0.01) {
      tRef.current = 0;
      setT(0);
      musicRef.current?.rewind();
    }
    setStarted(true);
    setPlaying(true);
    playingRef.current = true;
    const k = stepAt(tl, tRef.current);
    startClip(k, tRef.current - tl.starts[k]);
    startMusic();
  }, [startClip, startMusic]);

  const pause = useCallback(() => {
    setPlaying(false);
    playingRef.current = false;
    stopClip();
    musicRef.current?.pause();
  }, [stopClip]);

  const toggle = useCallback(() => (playingRef.current ? pause() : play()), [pause, play]);

  const goToStep = useCallback(
    (k: number, autoplay = false) => {
      const tl = tlRef.current;
      const idx = Math.min(Math.max(0, k), tl.starts.length - 1);
      seek(tl.starts[idx]);
      if (autoplay && !playingRef.current) play();
    },
    [play, seek],
  );

  const selectStep = useCallback((i: number) => goToStep(i, true), [goToStep]);

  const toggleMusic = () => {
    const on = !musicOn;
    musicOnRef.current = on;
    saveMusic(on);
    if (on && playingRef.current) startMusic();
    if (!on) musicRef.current?.pause(0.4);
  };

  const toggleMute = () => {
    mutedRef.current = !muted;
    if (audioRef.current) audioRef.current.muted = !muted;
    setMuted(!muted);
  };

  const toggleFullscreen = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => {});
  };

  useEffect(() => {
    const onFs = () => setFullscreen(document.fullscreenElement === wrapRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Size the SVG to the stage so labels stay legible at every width.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setDims({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ─── Derived frame ───────────────────────────────────────────────────────
  const ended = started && t >= timeline.total - 0.01;
  const frame = started ? frameAt(pattern, timeline, t, reduced) : finalFrame(pattern);
  const k = frame.step;
  const step = steps[k];
  const announce = !voiced || muted;

  const onKeyDown = (e: React.KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const onControl = target !== e.currentTarget && /^(BUTTON|A|INPUT)$/.test(target.tagName);
    const onSlider = target.getAttribute("role") === "slider";
    switch (e.key) {
      case " ":
      case "k":
      case "K":
        if (e.key === " " && onControl) return;
        e.preventDefault();
        toggle();
        break;
      case "ArrowRight":
        if (onSlider) return;
        e.preventDefault();
        goToStep(k + 1);
        break;
      case "ArrowLeft":
        if (onSlider) return;
        e.preventDefault();
        goToStep(started && t - timeline.starts[k] > 1.5 ? k : k - 1);
        break;
      case "c":
      case "C":
        setCaptions((v) => !v);
        break;
      case "m":
      case "M":
        if (voiced) toggleMute();
        break;
      case "f":
      case "F":
        toggleFullscreen();
        break;
      case "b":
      case "B":
        toggleMusic();
        break;
    }
  };

  return (
    <div className={cn("grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5", className)}>
      <div
        ref={wrapRef}
        role="region"
        aria-label={`${pattern.name} — animated lesson`}
        onKeyDown={onKeyDown}
        className={cn("panel relative overflow-hidden", fullscreen && "flex h-full w-full flex-col rounded-none border-0 bg-bg-deep")}
      >
        <div
          ref={stageRef}
          className={cn("relative w-full bg-[var(--bg-deep)]", fullscreen ? "min-h-0 flex-1" : "aspect-[4/3] sm:aspect-video")}
          onClick={(e) => {
            // Click the picture to play/pause, like a video — but never when the click came from a control.
            const el = e.target as Element;
            if (started && !el.closest("button, a") && (el === e.currentTarget || el.closest("[data-chart]"))) toggle();
          }}
        >
          {dims && (
            <div data-chart className="absolute inset-0">
              <PatternChart
                pattern={pattern}
                bars={bars}
                domain={domain}
                frame={frame}
                width={dims.w}
                height={dims.h}
                dim={!started}
                live={playing && !reduced}
                captionSpace={wide}
              />
            </div>
          )}

          {/* chapter + voice status */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 md:p-4">
            {started ? (
              <p className="glass hidden rounded-full px-3 py-1.5 text-[11.5px] text-fg/90 sm:block md:text-[12.5px]">
                <span className="mono text-brand">
                  {String(k + 1).padStart(2, "0")}/{String(steps.length).padStart(2, "0")}
                </span>
                <span className="mx-1.5 text-muted">·</span>
                {step.title}
              </p>
            ) : (
              <span />
            )}
            <p className="glass hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] text-fg/80 sm:inline-flex">
              {voiced ? (
                <>
                  <Sparkles className="size-3 text-brand" aria-hidden /> AI voice
                </>
              ) : (
                <>
                  <Captions className="size-3.5 text-brand" aria-hidden /> Captions · voice-over coming soon
                </>
              )}
            </p>
          </div>

          {/* captions */}
          {wide && started && captions && !ended && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-3 md:px-8 md:pb-5">
              <p
                key={k}
                lang={textLang}
                aria-live={announce ? "polite" : "off"}
                className="max-w-[46rem] rounded-xl bg-[color-mix(in_srgb,var(--bg-deep)_82%,transparent)] px-3.5 py-2 text-center text-[13px] leading-snug text-fg shadow-[0_8px_30px_hsl(var(--shadow-color)/calc(0.4*var(--shadow-k)))] backdrop-blur-sm md:text-[16px] md:leading-relaxed"
              >
                {step.text}
              </p>
            </div>
          )}

          {/* poster */}
          {!started && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <button
                type="button"
                onClick={play}
                aria-label={`Play the ${pattern.name} lesson`}
                className="group flex size-16 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_0_0_10px_color-mix(in_srgb,var(--accent)_12%,transparent),0_18px_50px_-10px_color-mix(in_srgb,var(--accent)_70%,transparent)] transition-transform hover:scale-105 md:size-20"
              >
                <Play className="ml-1 size-7 fill-current md:size-8" aria-hidden />
              </button>
              <div>
                <p className="text-[17px] font-medium tracking-[-0.02em] md:text-[20px]">{pattern.name}</p>
                <p className="mono mt-1.5 text-[11px] uppercase tracking-[0.16em] text-muted">
                  {formatClock(timeline.total)} · {steps.length} chapters · {voiced ? "AI voice + captions" : "Captions"}
                </p>
              </div>
              {langSwitch?.("lg")}
            </div>
          )}

          {/* end card */}
          {ended && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[color-mix(in_srgb,var(--bg-deep)_55%,transparent)] p-6 text-center backdrop-blur-[2px]">
              <p className="text-[17px] font-medium md:text-[20px]">Lesson complete</p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={play}
                  className="glass inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13.5px] text-fg hover:border-ink/30"
                >
                  <RotateCcw className="size-4" aria-hidden /> Watch again
                </button>
                {next && (
                  <Link
                    href={next.href}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-[13.5px] font-medium text-accent-ink hover:bg-[color-mix(in_srgb,var(--accent)_85%,white)]"
                  >
                    Next: {next.name} <ArrowRight className="size-4" aria-hidden />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {/* phone captions: under the picture, with room for a few lines so the layout doesn't jump */}
        {!wide && captions && (
          <div className="min-h-[5.75rem] border-t border-line bg-[var(--bg-deep)] px-4 py-3">
            {started && !ended ? (
              <>
                <p className="mono text-[10.5px] uppercase tracking-[0.14em] text-brand">
                  {String(k + 1).padStart(2, "0")}/{String(steps.length).padStart(2, "0")} · {step.title}
                </p>
                <p key={k} lang={textLang} aria-live={announce ? "polite" : "off"} className="mt-1.5 text-[14px] leading-snug text-fg">
                  {step.text}
                </p>
              </>
            ) : (
              <p className="pt-1 text-[13px] leading-snug text-muted">
                {voiced ? "AI voice-over with captions and background music." : "Captions · AI voice-over coming soon."}
              </p>
            )}
          </div>
        )}

        {/* controls */}
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5 border-t border-line bg-card px-2 py-2 sm:gap-x-1.5 sm:px-2.5 sm:py-2.5 md:flex-nowrap md:gap-2 md:px-3">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause" : ended ? "Replay" : "Play"}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fg text-bg-deep transition-colors hover:bg-accent"
          >
            {playing ? <Pause className="size-4 fill-current" aria-hidden /> : <Play className="ml-0.5 size-4 fill-current" aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => goToStep(0, true)}
            aria-label="Restart lesson"
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-ink/[0.07] hover:text-fg"
          >
            <RotateCcw className="size-4" aria-hidden />
          </button>
          <p className="mono w-[74px] shrink-0 text-center text-[11px] tabular-nums text-muted sm:w-[86px] sm:text-[11.5px]">
            {formatClock(t)} / {formatClock(timeline.total)}
          </p>

          <SeekBar timeline={timeline} t={t} steps={steps} onSeek={seek} className="order-last w-full md:order-none md:w-auto md:flex-1" />

          <div className="ml-auto flex items-center gap-1 sm:gap-1.5 md:ml-1">
            {langSwitch?.("sm")}
            <button
              type="button"
              onClick={toggleMusic}
              aria-pressed={musicOn}
              aria-label="Background music"
              title={musicOn ? "Background music on" : "Background music off"}
              className={cn(
                "relative flex size-8 items-center justify-center rounded-full transition-colors hover:bg-ink/[0.07] sm:size-9",
                musicOn ? "text-fg" : "text-muted",
              )}
            >
              <Music className="size-[17px]" aria-hidden />
              {!musicOn && <span aria-hidden className="absolute h-[1.5px] w-5 rotate-45 rounded-full bg-current" />}
            </button>
            <button
              type="button"
              onClick={() => setCaptions((v) => !v)}
              aria-pressed={captions}
              aria-label="Captions"
              className={cn(
                "flex size-8 items-center justify-center rounded-full transition-colors hover:bg-ink/[0.07] sm:size-9",
                captions ? "text-fg" : "text-muted",
              )}
            >
              {captions ? <Captions className="size-[18px]" aria-hidden /> : <CaptionsOff className="size-[18px]" aria-hidden />}
            </button>
            {voiced && (
              <button
                type="button"
                onClick={toggleMute}
                aria-pressed={muted}
                aria-label="Mute voice-over"
                className="flex size-8 items-center justify-center rounded-full text-fg transition-colors hover:bg-ink/[0.07] sm:size-9"
              >
                {muted ? <VolumeX className="size-[18px]" aria-hidden /> : <Volume2 className="size-[18px]" aria-hidden />}
              </button>
            )}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? "Exit full screen" : "Full screen"}
              className="hidden size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-ink/[0.07] hover:text-fg sm:flex"
            >
              {fullscreen ? <Minimize2 className="size-4" aria-hidden /> : <Maximize2 className="size-4" aria-hidden />}
            </button>
          </div>
        </div>
      </div>

      <Transcript steps={steps} starts={timeline.starts} current={started ? k : -1} voiced={voiced} onSelect={selectStep} textLang={textLang} />
    </div>
  );
}

function SeekBar({
  timeline,
  t,
  steps,
  onSeek,
  className,
}: {
  timeline: Timeline;
  t: number;
  steps: LessonStep[];
  onSeek: (t: number) => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const k = stepAt(timeline, t);

  const fromPointer = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || r.width === 0) return;
    onSeek(((clientX - r.left) / r.width) * timeline.total);
  };

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Lesson position"
      aria-valuemin={0}
      aria-valuemax={Math.round(timeline.total)}
      aria-valuenow={Math.round(t)}
      aria-valuetext={`${formatClock(t)} of ${formatClock(timeline.total)}, chapter ${k + 1}: ${steps[k].title}`}
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        fromPointer(e.clientX);
      }}
      onPointerMove={(e) => dragging.current && fromPointer(e.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      onKeyDown={(e) => {
        const map: Record<string, number> = { ArrowRight: t + 5, ArrowUp: t + 5, ArrowLeft: t - 5, ArrowDown: t - 5, Home: 0, End: timeline.total };
        if (e.key in map) {
          e.preventDefault();
          e.stopPropagation();
          onSeek(map[e.key]);
        }
      }}
      className={cn("group/seek flex h-8 cursor-pointer touch-none items-center gap-1 rounded-md px-1", className)}
    >
      {timeline.durs.map((d, i) => {
        const fill = Math.min(1, Math.max(0, (t - timeline.starts[i]) / d));
        return (
          <div key={i} style={{ flexGrow: d }} className="relative h-1.5 basis-0 overflow-hidden rounded-full bg-ink/[0.12] transition-[height] group-hover/seek:h-2">
            <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${fill * 100}%` }} />
          </div>
        );
      })}
    </div>
  );
}

const Transcript = memo(function Transcript({
  steps,
  starts,
  current,
  voiced,
  onSelect,
  textLang,
}: {
  steps: LessonStep[];
  starts: number[];
  current: number;
  voiced: boolean;
  onSelect: (k: number) => void;
  textLang?: string;
}) {
  return (
    <aside aria-label="Lesson transcript" className="panel flex max-h-[560px] flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <p className="eyebrow">Transcript</p>
        <p className="mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{voiced ? "AI voice" : "Captions"}</p>
      </div>
      <ol className="flex-1 overflow-y-auto p-2">
        {steps.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-current={current === i ? "step" : undefined}
              className={cn(
                "w-full rounded-xl px-3 py-3 text-left transition-colors hover:bg-ink/[0.04]",
                current === i && "bg-accent/[0.08] hover:bg-accent/[0.1]",
              )}
            >
              <span className="flex items-center gap-2.5">
                <span className={cn("mono text-[11px] tabular-nums", current === i ? "text-brand" : "text-muted")}>{formatClock(starts[i])}</span>
                <span className="text-[13.5px] font-medium text-fg/90">{s.title}</span>
              </span>
              <span lang={textLang} className={cn("mt-1.5 block text-[13.5px] leading-relaxed", current === i ? "text-fg/85" : "text-muted")}>
                {s.text}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </aside>
  );
});

/** English / Hinglish switch. Changing language restarts the lesson in the other voice. */
function LangSwitch({
  languages,
  lang,
  onChange,
  size,
}: {
  languages: LessonLanguageOption[];
  lang: string;
  onChange: (id: string) => void;
  size: "sm" | "lg";
}) {
  return (
    <div
      role="group"
      aria-label="Narration language"
      className={cn("inline-flex shrink-0 items-center rounded-full border border-line bg-ink/[0.04] p-0.5", size === "lg" && "glass")}
    >
      {languages.map((l) => {
        const on = l.id === lang;
        return (
          <button
            key={l.id}
            type="button"
            aria-pressed={on}
            title={on ? `${l.label} narration` : `Switch to ${l.label} narration`}
            onClick={() => !on && onChange(l.id)}
            className={cn(
              "rounded-full font-medium transition-colors",
              size === "lg" ? "h-8 px-3.5 text-[13px]" : "h-7 px-2.5 text-[11.5px]",
              on ? "bg-accent text-accent-ink" : "text-muted hover:text-fg",
            )}
          >
            {size === "lg" ? (
              l.label
            ) : (
              <>
                <span className="sm:hidden">{l.short}</span>
                <span className="hidden sm:inline">{l.label}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
