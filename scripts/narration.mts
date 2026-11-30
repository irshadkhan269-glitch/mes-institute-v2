/**
 * AI voice-over for the Chart Pattern Library (build-time; nothing here runs in the website).
 *
 *   npm run narration:dry-run                                   # what would be sent, with character counts
 *   npm run narration:generate                                  # every lesson, with NARRATION_PROVIDER (kokoro)
 *   npm run narration:generate -- --pattern bull-flag           # one lesson
 *   npm run narration:generate -- --force                       # regenerate even if clips exist
 *   npm run narration:generate -- --provider gemini             # use another provider
 *   npm run narration:voices -- --provider gemini [--language en-IN] [--gender female] [--search warm]
 *                                                               # list voices (Gemini library or your ElevenLabs account)
 *   npm run narration:index                                     # rebuild the manifest from clips already on disk
 *   npm run narration:import -- --lang en --from .tools/aistudio-clips --voice Ludo   # clips made in AI Studio's web app
 *   Add `--lang hinglish` to generate / dry-run / index the Hinglish track (text from src/content/chart-patterns-hinglish.ts;
 *   Gemini only, or Sarvam AI / ElevenLabs).
 *
 * Settings come from .env.local and are never exposed to the browser:
 *   Kokoro      local open-source model (no key) — [KOKORO_VOICE=af_heart] [KOKORO_SPEED=1]
 *   Gemini      Google AI Studio — GEMINI_API_KEY [GEMINI_VOICE=Charon] [GEMINI_TTS_MODEL=gemini-3.8-flash-tts]
 *               [GEMINI_TTS_STYLE=delivery instructions, never read aloud]. GEMINI_VOICE takes a prebuilt name,
 *               a library voice ID or a voice_… ID designed in AI Studio (same Google project as the key).
 *   ElevenLabs  ELEVENLABS_API_KEY, ELEVENLABS_VOICE [ELEVENLABS_MODEL=eleven_multilingual_v2; this project uses eleven_v4]
 *   Sarvam AI   SARVAM_API_KEY [SARVAM_MODEL=bulbul:v3] [SARVAM_SPEAKER=priya]
 *   NARRATION_PROVIDER=kokoro|gemini|elevenlabs|sarvam sets the default provider.
 *   Hinglish: GEMINI_VOICE_HINGLISH (defaults to GEMINI_VOICE), GEMINI_TTS_STYLE_HINGLISH.
 *
 * Output: public/media/patterns/<slug>/<step>.<ext> and src/content/pattern-narration.json (one track per lesson);
 * Hinglish: public/media/patterns/<slug>/hinglish/<step>.<ext> and src/content/pattern-narration.hinglish.json.
 */
import { execFile, spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { CHART_PATTERNS, type ChartPattern } from "../src/content/chart-patterns.ts";
import { HINGLISH_LESSONS } from "../src/content/chart-patterns-hinglish.ts";
import {
  buildGeminiTtsRequest,
  extractGeminiAudio,
  GEMINI_API_BASE,
  GEMINI_PREBUILT_VOICES,
  GEMINI_TTS_DEFAULT_MODEL,
  GEMINI_TTS_DEFAULT_STYLE,
  GEMINI_TTS_DEFAULT_VOICE,
  GEMINI_TTS_HINGLISH_STYLE,
  geminiVoiceLabel,
  wavInfo,
} from "../src/lib/narration/gemini-tts.ts";
import { retryAfterSeconds } from "../src/lib/narration/retry.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MEDIA_DIR = path.join(ROOT, "public", "media", "patterns");
const AUDIO_EXT = [".mp3", ".m4a", ".ogg", ".opus", ".wav", ".webm"];

type Lang = "en" | "hinglish";
const LANGS: Lang[] = ["en", "hinglish"];
const MANIFEST_PATHS: Record<Lang, string> = {
  en: path.join(ROOT, "src", "content", "pattern-narration.json"),
  hinglish: path.join(ROOT, "src", "content", "pattern-narration.hinglish.json"),
};
/** Folder (inside public/media/patterns/<slug>) and URL segment for a language's clips. */
const LANG_SUBDIR: Record<Lang, string> = { en: "", hinglish: "hinglish" };
const clipDir = (slug: string, lang: Lang) => path.join(MEDIA_DIR, slug, LANG_SUBDIR[lang]);
const clipUrl = (slug: string, lang: Lang, file: string) => ["/media/patterns", slug, LANG_SUBDIR[lang], file].filter(Boolean).join("/");

/** What the voice-over reads for a chapter: English text, or the Hinglish `speech ?? text`. Null if not written yet. */
function spokenText(p: ChartPattern, stepId: string, lang: Lang): string | null {
  if (lang === "en") return p.steps.find((s) => s.id === stepId)?.text ?? null;
  const line = HINGLISH_LESSONS[p.slug]?.[stepId];
  return (line?.speech ?? line?.text)?.trim() || null;
}

type Clip = { src: string; duration?: number };
type Track = { provider: string; voice: string; generatedAt: string; clips: Record<string, Clip> };
type Manifest = Record<string, Track>;

type Spoken = { audio: Buffer; duration?: number };
type Synth = {
  name: string;
  voice: string;
  /** File extension of the clips this provider produces (default mp3). */
  ext?: string;
  synthesize: (text: string) => Promise<Spoken>;
  close?: () => void;
};

const run = promisify(execFile);

/** Long-lived Kokoro worker (scripts/kokoro_tts.py) so the model loads once, not once per clip. */
class KokoroWorker {
  proc: ChildProcessWithoutNullStreams;
  waiting: ((line: string) => void)[] = [];
  ready: Promise<void>;
  exited: Promise<never>;

  constructor(python: string, script: string, model: string, voices: string) {
    this.proc = spawn(python, ["-I", script, model, voices], { cwd: ROOT });
    this.proc.stderr.on("data", (d: Buffer) => {
      const msg = d.toString().trim();
      if (msg && !/warn/i.test(msg)) console.warn(`  kokoro: ${msg.slice(0, 300)}`);
    });
    createInterface({ input: this.proc.stdout }).on("line", (line) => this.waiting.shift()?.(line));
    this.exited = new Promise((_, reject) => this.proc.once("exit", (code) => reject(new Error(`Kokoro worker exited (code ${code})`))));
    this.exited.catch(() => {});
    this.ready = Promise.race([new Promise<void>((resolve) => this.waiting.push(() => resolve())), this.exited]);
  }

  async speak(req: { text: string; voice: string; speed: number; out: string }): Promise<number> {
    await this.ready;
    const line = await Promise.race([
      new Promise<string>((resolve) => {
        this.waiting.push(resolve);
        this.proc.stdin.write(`${JSON.stringify(req)}\n`);
      }),
      this.exited,
    ]);
    const res = JSON.parse(line) as { ok: boolean; seconds?: number; error?: string };
    if (!res.ok) throw new Error(res.error ?? "Kokoro failed");
    return res.seconds ?? 0;
  }

  close() {
    this.proc.stdin.end();
  }
}

class HttpError extends Error {
  status: number;
  constructor(status: number, body: string) {
    super(`HTTP ${status}: ${body.slice(0, 300)}`);
    this.status = status;
  }
}

function env(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v ? v : undefined;
}
function requireEnv(name: string): string {
  const v = env(name);
  if (!v) throw new Error(`${name} is not set — add it to .env.local`);
  return v;
}

// ─── Providers ───────────────────────────────────────────────────────────────
const PROVIDERS: Record<string, (opts: { lang: Lang }) => Synth> = {
  /**
   * Kokoro-82M (Apache-2.0), run locally — no account, no key. Installed under .tools/ (see INTEGRATIONS.md).
   * WAV from the model is encoded to AAC (.m4a) with macOS `afconvert`.
   */
  kokoro: ({ lang }) => {
    if (lang !== "en") throw new Error("Kokoro is set up for English only — use --provider gemini for Hinglish");
    const python = path.resolve(ROOT, env("KOKORO_PYTHON") ?? ".tools/kokoro-venv/bin/python");
    const dir = path.resolve(ROOT, env("KOKORO_DIR") ?? ".tools/kokoro");
    const model = path.join(dir, env("KOKORO_MODEL") ?? "kokoro-v1.0.int8.onnx");
    const voicesFile = path.join(dir, "voices-v1.0.bin");
    for (const f of [python, model, voicesFile]) {
      if (!existsSync(f)) throw new Error(`Kokoro is not installed — missing ${path.relative(ROOT, f)} (see INTEGRATIONS.md)`);
    }
    const voice = env("KOKORO_VOICE") ?? "af_heart";
    const speed = Number(env("KOKORO_SPEED") ?? "1");
    const worker = new KokoroWorker(python, path.join(ROOT, "scripts", "kokoro_tts.py"), model, voicesFile);
    return {
      name: "kokoro",
      voice: `kokoro-82m · ${voice}`,
      ext: "m4a",
      async synthesize(text) {
        const tmp = await mkdtemp(path.join(os.tmpdir(), "mes-voice-"));
        try {
          const wav = path.join(tmp, "clip.wav");
          const m4a = path.join(tmp, "clip.m4a");
          const seconds = await worker.speak({ text, voice, speed, out: wav });
          await run("afconvert", ["-f", "m4af", "-d", "aac", "-b", "64000", wav, m4a]);
          return { audio: await readFile(m4a), duration: seconds };
        } finally {
          await rm(tmp, { recursive: true, force: true });
        }
      },
      close: () => worker.close(),
    };
  },
  /**
   * Google AI Studio — Gemini 3.8 TTS through the Interactions API.
   * https://ai.google.dev/gemini-api/docs/speech-generation · WAV (24 kHz mono) encoded to AAC (.m4a) with `afconvert`.
   */
  gemini: ({ lang }) => {
    const key = requireEnv("GEMINI_API_KEY");
    const model = env("GEMINI_TTS_MODEL") ?? GEMINI_TTS_DEFAULT_MODEL;
    const voice = (lang === "hinglish" ? env("GEMINI_VOICE_HINGLISH") : undefined) ?? env("GEMINI_VOICE") ?? GEMINI_TTS_DEFAULT_VOICE;
    // An explicitly empty style variable turns the style off (env() treats empty as unset, so check raw).
    const rawStyle = lang === "hinglish" ? process.env.GEMINI_TTS_STYLE_HINGLISH : process.env.GEMINI_TTS_STYLE;
    const style = rawStyle === undefined ? (lang === "hinglish" ? GEMINI_TTS_HINGLISH_STYLE : GEMINI_TTS_DEFAULT_STYLE) : rawStyle.trim();
    return {
      name: "gemini",
      voice: geminiVoiceLabel(model, voice, style),
      ext: "m4a",
      async synthesize(text) {
        const res = await fetch(`${GEMINI_API_BASE}/interactions`, {
          method: "POST",
          headers: { "x-goog-api-key": key, "content-type": "application/json" },
          body: JSON.stringify(buildGeminiTtsRequest({ model, voice, text, style })),
        });
        if (!res.ok) throw new HttpError(res.status, await res.text());
        const audio = extractGeminiAudio(await res.json());
        if (!audio) throw new Error("Gemini returned no audio");
        const wavBytes = Buffer.from(audio.data, "base64");
        const { seconds } = wavInfo(wavBytes);
        const tmp = await mkdtemp(path.join(os.tmpdir(), "mes-voice-"));
        try {
          const wav = path.join(tmp, "clip.wav");
          const m4a = path.join(tmp, "clip.m4a");
          await writeFile(wav, wavBytes);
          await run("afconvert", ["-f", "m4af", "-d", "aac", "-b", "64000", wav, m4a]);
          return { audio: await readFile(m4a), duration: seconds };
        } finally {
          await rm(tmp, { recursive: true, force: true });
        }
      },
    };
  },
  /** ElevenLabs TTS. https://elevenlabs.io/docs/api-reference/text-to-speech/convert */
  elevenlabs: ({ lang }) => {
    const key = requireEnv("ELEVENLABS_API_KEY");
    const model = env("ELEVENLABS_MODEL") ?? "eleven_multilingual_v2";
    const voice = requireEnv("ELEVENLABS_VOICE");
    return {
      name: "elevenlabs",
      voice: `${model} · ${voice}`,
      async synthesize(text) {
        const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
          method: "POST",
          headers: { "xi-api-key": key, "content-type": "application/json", accept: "audio/mpeg" },
          body: JSON.stringify({
            text,
            model_id: model,
            // Newer models (e.g. eleven_v4) accept a language hint; multilingual_v2 does not.
            ...(model.startsWith("eleven_multilingual_v2") ? {} : { language_code: lang === "hinglish" ? "hi" : "en" }),
            voice_settings: { stability: 0.5, similarity_boost: 0.75 },
          }),
        });
        if (!res.ok) throw new HttpError(res.status, await res.text());
        return { audio: Buffer.from(await res.arrayBuffer()) };
      },
    };
  },
  /** Sarvam AI Bulbul (Indian-English voices). https://docs.sarvam.ai */
  sarvam: ({ lang }) => {
    const key = requireEnv("SARVAM_API_KEY");
    const model = env("SARVAM_MODEL") ?? "bulbul:v3";
    const speaker = env("SARVAM_SPEAKER") ?? "priya";
    return {
      name: "sarvam",
      voice: `${model} · ${speaker}`,
      async synthesize(text) {
        const res = await fetch("https://api.sarvam.ai/text-to-speech", {
          method: "POST",
          headers: { "api-subscription-key": key, "content-type": "application/json" },
          body: JSON.stringify({
            text,
            language_code: lang === "hinglish" ? "hi-IN" : "en-IN",
            model,
            speaker,
            pace: 1,
            speech_sample_rate: 24000,
            output_audio_codec: "mp3",
          }),
        });
        if (!res.ok) throw new HttpError(res.status, await res.text());
        const json = (await res.json()) as { audios?: string[] };
        const b64 = json.audios?.[0];
        if (!b64) throw new Error("Sarvam returned no audio");
        return { audio: Buffer.from(b64, "base64") };
      },
    };
  },
};

async function withRetry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  const waits = [1500, 4000, 10000];
  let rateWaits = 0;
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof HttpError && err.status === 429) {
        const hint = retryAfterSeconds(err.message);
        if (hint !== null && hint > 120) {
          const h = Math.floor(hint / 3600);
          const mins = Math.ceil((hint % 3600) / 60);
          throw new Error(
            `Rate limit: the provider says to retry in ${h ? `${h}h ` : ""}${mins}m (a daily limit). ` +
              "On Google AI Studio's free tier Gemini TTS allows only a few requests a day — turn on billing for the key's project, " +
              "or run again later. Clips already made are kept.",
          );
        }
        if (hint !== null && rateWaits < 8) {
          rateWaits++;
          console.warn(`  ⏳ ${label}: rate limit, waiting ${Math.ceil(hint) + 1}s as the provider asks`);
          await new Promise((r) => setTimeout(r, (Math.ceil(hint) + 1) * 1000));
          attempt--; // waiting out a per-minute limit is not a failed attempt
          continue;
        }
      }
      const retriable = err instanceof HttpError ? err.status === 429 || err.status >= 500 : true;
      if (!retriable || attempt >= waits.length) throw err;
      console.warn(`  ↻ ${label}: ${(err as Error).message} — retrying in ${waits[attempt] / 1000}s`);
      await new Promise((r) => setTimeout(r, waits[attempt]));
    }
  }
}

// ─── Manifest ────────────────────────────────────────────────────────────────
async function loadManifest(lang: Lang): Promise<Manifest> {
  try {
    return JSON.parse(await readFile(MANIFEST_PATHS[lang], "utf8")) as Manifest;
  } catch {
    return {};
  }
}
async function saveManifest(m: Manifest, lang: Lang) {
  const sorted: Manifest = {};
  for (const p of CHART_PATTERNS) if (m[p.slug] && Object.keys(m[p.slug].clips).length) sorted[p.slug] = m[p.slug];
  await writeFile(MANIFEST_PATHS[lang], `${JSON.stringify(sorted, null, 2)}\n`);
}
function coverage(m: Manifest) {
  let done = 0;
  let total = 0;
  for (const p of CHART_PATTERNS) {
    for (const s of p.steps) {
      total++;
      if (m[p.slug]?.clips[s.id]) done++;
    }
  }
  return `${done}/${total} clips`;
}

// ─── CLI ─────────────────────────────────────────────────────────────────────
function parseArgs(argv: string[]) {
  const flags: Record<string, string | boolean> = {};
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) positional.push(a);
    else if (["--force", "--dry-run"].includes(a)) flags[a.slice(2)] = true;
    else flags[a.slice(2)] = argv[++i] ?? "";
  }
  return { command: positional[0] ?? "generate", flags };
}

function selectPatterns(flags: Record<string, string | boolean>) {
  const slugs = typeof flags.pattern === "string" ? flags.pattern.split(",") : null;
  const patterns = slugs ? CHART_PATTERNS.filter((p) => slugs.includes(p.slug)) : CHART_PATTERNS;
  if (slugs && patterns.length !== slugs.length) {
    throw new Error(`Unknown pattern. Choose from: ${CHART_PATTERNS.map((p) => p.slug).join(", ")}`);
  }
  return patterns;
}

function selectLang(flags: Record<string, string | boolean>): Lang {
  const lang = typeof flags.lang === "string" && flags.lang ? flags.lang : "en";
  if (!LANGS.includes(lang as Lang)) throw new Error(`Unknown --lang "${lang}". Choose from: ${LANGS.join(", ")}`);
  return lang as Lang;
}

/** Remove a clip for this chapter left over from another provider/format. */
async function removeOtherFormats(dir: string, stepId: string, ext: string) {
  for (const other of AUDIO_EXT) {
    if (other !== `.${ext}` && existsSync(path.join(dir, `${stepId}${other}`))) await unlink(path.join(dir, `${stepId}${other}`));
  }
}

const STAGING_DIR = path.join(ROOT, ".tools", "narration-staging");

/**
 * Generate a lesson's clips in a new voice under .tools/narration-staging/<lang>/<slug>/ (kept between runs, so a
 * run that stops halfway resumes without paying for clips twice), then move them into public/ in one go.
 */
async function stageLesson(p: ChartPattern, lang: Lang, synth: Synth, ext: string, force: boolean): Promise<{ track: Track; made: number; reused: number }> {
  const stage = path.join(STAGING_DIR, lang, p.slug);
  const voiceFile = path.join(stage, "voice.txt");
  const metaFile = path.join(stage, "clips.json");
  const stagedVoice = existsSync(voiceFile) ? (await readFile(voiceFile, "utf8")).trim() : null;
  if (force || stagedVoice !== `${synth.name}\n${synth.voice}`.trim()) {
    await rm(stage, { recursive: true, force: true });
    await mkdir(stage, { recursive: true });
    await writeFile(voiceFile, `${synth.name}\n${synth.voice}`);
  }
  const meta: Record<string, number | null> = existsSync(metaFile) ? JSON.parse(await readFile(metaFile, "utf8")) : {};
  let made = 0;
  let reused = 0;
  for (const s of p.steps) {
    const staged = path.join(stage, `${s.id}.${ext}`);
    if (s.id in meta && existsSync(staged)) {
      reused++;
      continue;
    }
    const label = `${lang === "en" ? "" : `${lang}:`}${p.slug}/${s.id} (new voice, staged)`;
    const { audio, duration } = await withRetry(() => synth.synthesize(spokenText(p, s.id, lang) ?? ""), label);
    await writeFile(staged, audio);
    meta[s.id] = duration ?? null;
    await writeFile(metaFile, JSON.stringify(meta));
    made++;
    console.log(`  ✓ ${label} (${Math.round(audio.length / 1024)} KB${duration ? `, ${duration.toFixed(1)} s` : ""})`);
  }
  // Every chapter is ready: move the new voice into place.
  const dir = clipDir(p.slug, lang);
  const track: Track = { provider: synth.name, voice: synth.voice, generatedAt: new Date().toISOString(), clips: {} };
  for (const s of p.steps) {
    await writeFile(path.join(dir, `${s.id}.${ext}`), await readFile(path.join(stage, `${s.id}.${ext}`)));
    await removeOtherFormats(dir, s.id, ext);
    const duration = meta[s.id];
    track.clips[s.id] = { src: clipUrl(p.slug, lang, `${s.id}.${ext}`), ...(duration ? { duration } : {}) };
  }
  await rm(stage, { recursive: true, force: true });
  return { track, made, reused };
}

async function generate(flags: Record<string, string | boolean>) {
  const patterns = selectPatterns(flags);
  const lang = selectLang(flags);

  // Every chapter needs a line in this language before anything is sent.
  const missing = patterns.flatMap((p) => p.steps.filter((s) => !spokenText(p, s.id, lang)).map((s) => `${p.slug}/${s.id}`));
  if (missing.length) throw new Error(`No ${lang} text yet for: ${missing.join(", ")}`);

  if (flags["dry-run"]) {
    let chars = 0;
    for (const p of patterns) {
      console.log(`\n${p.name}${lang === "en" ? "" : ` (${lang})`}`);
      for (const s of p.steps) {
        const text = spokenText(p, s.id, lang) ?? "";
        chars += text.length;
        console.log(`  ${s.id}  ${String(text.length).padStart(3)} chars  ${text}`);
      }
    }
    const clips = patterns.reduce((n, p) => n + p.steps.length, 0);
    console.log(`\n${clips} clips · ${chars} characters · nothing was sent.`);
    return;
  }

  const providerName = (typeof flags.provider === "string" ? flags.provider : env("NARRATION_PROVIDER")) ?? "";
  const make = PROVIDERS[providerName];
  if (!make) throw new Error(`Choose a provider: --provider ${Object.keys(PROVIDERS).join(" | ")} (or set NARRATION_PROVIDER)`);
  const synth = make({ lang });
  const ext = synth.ext ?? "mp3";
  const manifest = await loadManifest(lang);
  let made = 0;
  let skipped = 0;
  try {
    for (const p of patterns) {
      const existing = manifest[p.slug];
      // One voice per lesson: switching provider or voice regenerates the whole track.
      const sameVoice = existing && existing.provider === synth.name && existing.voice === synth.voice;
      const dir = clipDir(p.slug, lang);
      await mkdir(dir, { recursive: true });
      const completeOld =
        !!existing && p.steps.every((s) => existing.clips[s.id] && existsSync(path.join(ROOT, "public", existing.clips[s.id].src)));

      if (!sameVoice && completeOld) {
        // Replacing a working voice: build the new one off to the side and swap only when every chapter is ready,
        // so a run cut short (rate limits, network) never leaves a lesson with a broken or mixed voice.
        const r = await stageLesson(p, lang, synth, ext, Boolean(flags.force));
        made += r.made;
        skipped += r.reused;
        manifest[p.slug] = r.track;
        await saveManifest(manifest, lang);
        console.log(`  ⇄ ${p.slug}: switched to ${synth.voice}`);
        continue;
      }

      const track: Track = sameVoice && existing ? existing : { provider: synth.name, voice: synth.voice, generatedAt: "", clips: {} };
      for (const s of p.steps) {
        const file = path.join(dir, `${s.id}.${ext}`);
        if (!flags.force && sameVoice && track.clips[s.id] && existsSync(file)) {
          skipped++;
          continue;
        }
        const label = `${lang === "en" ? "" : `${lang}:`}${p.slug}/${s.id}`;
        const text = spokenText(p, s.id, lang) ?? "";
        const { audio, duration } = await withRetry(() => synth.synthesize(text), label);
        await writeFile(file, audio);
        await removeOtherFormats(dir, s.id, ext);
        track.clips[s.id] = { src: clipUrl(p.slug, lang, `${s.id}.${ext}`), ...(duration ? { duration } : {}) };
        track.generatedAt = new Date().toISOString();
        manifest[p.slug] = track;
        await saveManifest(manifest, lang); // persist progress clip by clip
        made++;
        console.log(`  ✓ ${label} (${Math.round(audio.length / 1024)} KB${duration ? `, ${duration.toFixed(1)} s` : ""})`);
      }
    }
  } finally {
    synth.close?.();
  }
  console.log(`\nDone with ${synth.name} (${lang}): ${made} generated, ${skipped} already present. Library coverage: ${coverage(manifest)}.`);
}

/** List voices so GEMINI_VOICE / ELEVENLABS_VOICE can be chosen. */
async function voices(flags: Record<string, string | boolean>) {
  const provider = (typeof flags.provider === "string" ? flags.provider : env("NARRATION_PROVIDER")) ?? "";
  if (provider === "gemini") return geminiVoices(flags);
  if (provider === "elevenlabs") return elevenLabsVoices();
  throw new Error("Voice listing works for --provider gemini or --provider elevenlabs");
}

/**
 * Gemini voices: the 30 prebuilt studio voices, then the Extended Voice Library and any voices you designed in
 * AI Studio (GET /v1beta/voices). Filters: --language en-IN,en-GB  --gender female  --accent Indian  --search warm
 */
async function geminiVoices(flags: Record<string, string | boolean>) {
  const key = requireEnv("GEMINI_API_KEY");
  console.log("Prebuilt studio voices (use the name as GEMINI_VOICE):");
  console.log(
    Object.entries(GEMINI_PREBUILT_VOICES)
      .map(([name, trait]) => `  ${name} — ${trait}`)
      .join("\n"),
  );

  const params = new URLSearchParams({ page_size: "200" });
  const multi: [string, string][] = [
    ["language", "language_code"],
    ["gender", "gender"],
    ["accent", "accent"],
    ["pitch", "pitch"],
    ["context", "context"],
    ["type", "type"],
  ];
  for (const [flag, param] of multi) {
    const v = flags[flag];
    if (typeof v === "string") for (const item of v.split(",")) if (item.trim()) params.append(param, item.trim());
  }
  if (typeof flags.search === "string" && flags.search) params.set("search", flags.search);

  const res = await fetch(`${GEMINI_API_BASE}/voices?${params}`, { headers: { "x-goog-api-key": key } });
  if (!res.ok) throw new HttpError(res.status, await res.text());
  const json = (await res.json()) as {
    voices?: { id?: string; name?: string; display_name?: string; language_code?: string; accent?: string; gender?: string; pitch?: string; description?: string; type?: string }[];
  };
  const list = json.voices ?? [];
  console.log(`\nVoice library and your own voices${params.size > 1 ? " (filtered)" : ""}:`);
  if (list.length === 0) console.log("  none matched");
  for (const v of list) {
    const id = v.id ?? v.name ?? "?";
    const facts = [v.language_code, v.accent, v.gender, v.pitch && `pitch ${v.pitch}`, v.type].filter(Boolean).join(", ");
    console.log(`  ${id}  ${v.display_name ?? ""}${facts ? ` (${facts})` : ""}${v.description ? ` — ${v.description}` : ""}`);
  }
  console.log(`\nPut the chosen name or ID in .env.local as GEMINI_VOICE, then run: npm run narration:generate -- --provider gemini`);
}

/** List the voices on the ElevenLabs account, so ELEVENLABS_VOICE can be chosen. */
async function elevenLabsVoices() {
  const key = requireEnv("ELEVENLABS_API_KEY");
  const res = await fetch("https://api.elevenlabs.io/v1/voices", { headers: { "xi-api-key": key } });
  if (!res.ok) throw new HttpError(res.status, await res.text());
  const json = (await res.json()) as {
    voices?: { voice_id: string; name: string; category?: string; labels?: Record<string, string> }[];
  };
  const list = json.voices ?? [];
  if (list.length === 0) {
    console.log("No voices on this account yet — add some from the ElevenLabs Voice Library first.");
    return;
  }
  for (const v of list) {
    const labels = Object.entries(v.labels ?? {})
      .filter(([, val]) => val)
      .map(([k, val]) => `${k}: ${val}`)
      .join(", ");
    console.log(`${v.voice_id}  ${v.name}${v.category ? ` [${v.category}]` : ""}${labels ? `  — ${labels}` : ""}`);
  }
  console.log(`\n${list.length} voices. Put the chosen ID in .env.local as ELEVENLABS_VOICE.`);
}

/** Clip length via macOS `afinfo` when available; the player measures it in the browser otherwise. */
async function measureSeconds(file: string): Promise<number | undefined> {
  try {
    const { stdout } = await run("afinfo", [file]);
    const m = /estimated duration: ([\d.]+) sec/.exec(stdout);
    return m ? Math.round(Number(m[1]) * 1000) / 1000 : undefined;
  } catch {
    return undefined;
  }
}

async function index(flags: Record<string, string | boolean>) {
  const lang = selectLang(flags);
  const manifest = await loadManifest(lang);
  for (const p of CHART_PATTERNS) {
    const dir = clipDir(p.slug, lang);
    const files = existsSync(dir) ? await readdir(dir) : [];
    const clips: Record<string, Clip> = {};
    const prev = manifest[p.slug];
    for (const s of p.steps) {
      const f = files.find((name) => AUDIO_EXT.some((ext) => name === `${s.id}${ext}`));
      if (!f) continue;
      const src = clipUrl(p.slug, lang, f);
      const known = prev?.clips[s.id]?.src === src ? prev.clips[s.id].duration : undefined;
      const duration = known ?? (await measureSeconds(path.join(dir, f)));
      clips[s.id] = { src, ...(duration ? { duration } : {}) };
    }
    if (Object.keys(clips).length) {
      manifest[p.slug] = {
        provider: prev?.provider ?? "manual",
        voice: prev?.voice ?? "manual",
        generatedAt: prev?.generatedAt ?? new Date().toISOString(),
        clips,
      };
    } else delete manifest[p.slug];
  }
  await saveManifest(manifest, lang);
  console.log(`${lang} manifest rebuilt from public/media/patterns — ${coverage(manifest)}.`);
}

/**
 * Import clips made elsewhere (e.g. downloaded from Google AI Studio's speech playground) as a lesson's new voice:
 *   npm run narration:import -- --lang en --from .tools/aistudio-clips --voice Ludo
 * Expects <from>/<lang>/<slug>/<step>.wav (or .m4a). A lesson is imported only when every chapter is there; WAVs are
 * encoded to AAC (.m4a) with `afconvert` and the whole lesson switches voice in one go.
 */
async function importClips(flags: Record<string, string | boolean>) {
  const lang = selectLang(flags);
  const from = typeof flags.from === "string" && flags.from ? path.resolve(ROOT, flags.from) : null;
  if (!from) throw new Error("Pass --from <folder> holding <lang>/<slug>/<step>.wav");
  const voiceName = typeof flags.voice === "string" && flags.voice ? flags.voice : "imported";
  const label = typeof flags.label === "string" && flags.label ? flags.label : `gemini-3.8-flash-tts · ${voiceName} · AI Studio`;
  const manifest = await loadManifest(lang);
  const patterns = selectPatterns(flags);
  for (const p of patterns) {
    const src = path.join(from, lang, p.slug);
    const found = p.steps.map((s) => ["wav", "m4a"].map((e) => path.join(src, `${s.id}.${e}`)).find((f) => existsSync(f)) ?? null);
    const have = found.filter(Boolean).length;
    if (have === 0) continue;
    if (have < p.steps.length) {
      console.log(`  … ${p.slug}: ${have}/${p.steps.length} chapters ready — not imported yet`);
      continue;
    }
    const tmp = await mkdtemp(path.join(os.tmpdir(), "mes-import-"));
    try {
      const track: Track = { provider: "aistudio", voice: label, generatedAt: new Date().toISOString(), clips: {} };
      const ready: { step: string; file: string; seconds?: number }[] = [];
      for (const [i, s] of p.steps.entries()) {
        const file = found[i] as string;
        const out = path.join(tmp, `${s.id}.m4a`);
        let seconds: number | undefined;
        if (file.endsWith(".wav")) {
          seconds = wavInfo(await readFile(file)).seconds;
          await run("afconvert", ["-f", "m4af", "-d", "aac", "-b", "64000", file, out]);
        } else {
          await writeFile(out, await readFile(file));
          seconds = await measureSeconds(out);
        }
        if (!seconds || seconds < 1.5) throw new Error(`${p.slug}/${s.id}: clip looks empty (${seconds ?? 0}s)`);
        ready.push({ step: s.id, file: out, seconds });
      }
      // Every chapter converted: move the lesson's new voice into place.
      const dir = clipDir(p.slug, lang);
      await mkdir(dir, { recursive: true });
      for (const r of ready) {
        await writeFile(path.join(dir, `${r.step}.m4a`), await readFile(r.file));
        await removeOtherFormats(dir, r.step, "m4a");
        track.clips[r.step] = { src: clipUrl(p.slug, lang, `${r.step}.m4a`), ...(r.seconds ? { duration: r.seconds } : {}) };
      }
      manifest[p.slug] = track;
      await saveManifest(manifest, lang);
      console.log(`  ⇄ ${p.slug} (${lang}): imported ${ready.length} clips — ${ready.map((r) => `${r.step} ${r.seconds?.toFixed(1)}s`).join(", ")}`);
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  }
  console.log(`\n${lang} library coverage: ${coverage(manifest)}.`);
}

const { command, flags } = parseArgs(process.argv.slice(2));
try {
  if (command === "index") await index(flags);
  else if (command === "import") await importClips(flags);
  else if (command === "voices") await voices(flags);
  else if (command === "generate") await generate(flags);
  else throw new Error(`Unknown command "${command}". Use generate, voices, index or import.`);
} catch (err) {
  console.error(`\n✗ ${(err as Error).message}`);
  process.exitCode = 1;
}
