/**
 * Google AI Studio (Gemini API) text-to-speech helpers for the narration script (scripts/narration.mts).
 * Build-time only: nothing here is imported by the website. Pure functions so they can be unit-tested
 * without an API key.
 *
 * API: POST https://generativelanguage.googleapis.com/v1beta/interactions (Interactions API, Gemini 3.8 TTS).
 * Unary requests return a complete WAV file (24 kHz, mono, 16-bit PCM) as base64.
 */

export const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
export const GEMINI_TTS_DEFAULT_MODEL = "gemini-3.8-flash-tts";
export const GEMINI_TTS_DEFAULT_VOICE = "Charon";
/** Sustained delivery for every clip; sent as speech_metadata.style, never read aloud. */
export const GEMINI_TTS_DEFAULT_STYLE =
  "calm, clear and confident, like a patient stock market teacher explaining a chart; steady, unhurried pace";
/** The same delivery for the Hinglish track (Hindi sentences, English trading terms). */
export const GEMINI_TTS_HINGLISH_STYLE =
  "natural Hinglish, like an Indian stock market teacher: Hindi sentences with English trading terms; calm, clear and confident; steady, unhurried pace";

/** The 30 prebuilt studio voices and their character (from the Gemini speech-generation guide). */
export const GEMINI_PREBUILT_VOICES: Record<string, string> = {
  Zephyr: "Bright", Puck: "Upbeat", Charon: "Informative", Kore: "Firm", Fenrir: "Excitable", Leda: "Youthful",
  Orus: "Firm", Aoede: "Breezy", Callirrhoe: "Easy-going", Autonoe: "Bright", Enceladus: "Breathy", Iapetus: "Clear",
  Umbriel: "Easy-going", Algieba: "Smooth", Despina: "Smooth", Erinome: "Clear", Algenib: "Gravelly",
  Rasalgethi: "Informative", Laomedeia: "Upbeat", Achernar: "Soft", Alnilam: "Firm", Schedar: "Even",
  Gacrux: "Mature", Pulcherrima: "Forward", Achird: "Friendly", Zubenelgenubi: "Casual", Vindemiatrix: "Gentle",
  Sadachbia: "Lively", Sadaltager: "Knowledgeable", Sulafat: "Warm",
};

export type GeminiTtsOptions = { model: string; voice: string; text: string; style?: string };

/** Request body for one single-speaker clip. `voice` may be a prebuilt name, a library voice ID or a designed `voice_…` ID. */
export function buildGeminiTtsRequest({ model, voice, text, style }: GeminiTtsOptions) {
  const trimmedStyle = style?.trim();
  return {
    model,
    input: [
      {
        type: "user_input",
        content: [
          {
            type: "text",
            text,
            ...(trimmedStyle ? { annotations: [{ type: "speech_metadata", style: trimmedStyle }] } : {}),
          },
        ],
      },
    ],
    response_format: { type: "audio", mime_type: "audio/wav" },
    generation_config: { speech_config: [{ voice }] },
  };
}

type AudioPart = { type?: string; data?: string; mime_type?: string };
type InteractionJson = {
  steps?: { type?: string; content?: AudioPart[] }[];
  output_audio?: AudioPart;
};

/** The last audio block of an interaction response (REST puts it in steps[].content[]), or null. */
export function extractGeminiAudio(json: unknown): { data: string; mimeType?: string } | null {
  const body = (json ?? {}) as InteractionJson;
  let found: AudioPart | undefined;
  for (const step of body.steps ?? []) {
    for (const part of step.content ?? []) {
      if (part?.type === "audio" && typeof part.data === "string" && part.data) found = part;
    }
  }
  if (!found && typeof body.output_audio?.data === "string" && body.output_audio.data) found = body.output_audio;
  return found?.data ? { data: found.data, mimeType: found.mime_type } : null;
}

export type WavInfo = { sampleRate: number; channels: number; bitsPerSample: number; dataBytes: number; seconds: number };

/** Reads the fmt and data chunks of a RIFF/WAVE file. Throws if the buffer is not a PCM WAV. */
export function wavInfo(buf: Uint8Array): WavInfo {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const tag = (at: number) => String.fromCharCode(buf[at], buf[at + 1], buf[at + 2], buf[at + 3]);
  if (buf.byteLength < 12 || tag(0) !== "RIFF" || tag(8) !== "WAVE") throw new Error("Not a WAV file");
  let sampleRate = 0;
  let channels = 0;
  let bitsPerSample = 0;
  let dataBytes = -1;
  let at = 12;
  while (at + 8 <= buf.byteLength) {
    const id = tag(at);
    const size = view.getUint32(at + 4, true);
    if (id === "fmt ") {
      channels = view.getUint16(at + 10, true);
      sampleRate = view.getUint32(at + 12, true);
      bitsPerSample = view.getUint16(at + 22, true);
    } else if (id === "data") {
      // Streams sometimes write 0 or 0xFFFFFFFF as a placeholder size: fall back to the bytes present.
      const present = buf.byteLength - (at + 8);
      dataBytes = size === 0 || size === 0xffffffff || size > present ? present : size;
      break;
    }
    at += 8 + size + (size % 2);
  }
  if (!sampleRate || !channels || !bitsPerSample || dataBytes < 0) throw new Error("WAV file is missing its fmt or data chunk");
  const seconds = dataBytes / (sampleRate * channels * (bitsPerSample / 8));
  return { sampleRate, channels, bitsPerSample, dataBytes, seconds: Math.round(seconds * 1000) / 1000 };
}

/** Short, stable fingerprint of the style text (FNV-1a), so changing the style regenerates the clips. */
export function styleFingerprint(style: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < style.length; i++) {
    h ^= style.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0").slice(0, 6);
}

/** Label stored in the narration manifest; a different label means "different voice" and regenerates the lesson. */
export function geminiVoiceLabel(model: string, voice: string, style: string | undefined): string {
  const s = style?.trim();
  return `${model} · ${voice}${s ? ` · style ${styleFingerprint(s)}` : ""}`;
}
