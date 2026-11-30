import { describe, expect, it } from "vitest";
import {
  buildGeminiTtsRequest,
  extractGeminiAudio,
  GEMINI_PREBUILT_VOICES,
  GEMINI_TTS_DEFAULT_VOICE,
  geminiVoiceLabel,
  styleFingerprint,
  wavInfo,
} from "./gemini-tts";

/** Minimal PCM WAV: 44-byte header + `samples` 16-bit mono samples. */
function makeWav(samples: number, sampleRate = 24000, dataSizeOverride?: number): Uint8Array {
  const dataBytes = samples * 2;
  const buf = new Uint8Array(44 + dataBytes);
  const v = new DataView(buf.buffer);
  const w = (at: number, s: string) => [...s].forEach((ch, i) => (buf[at + i] = ch.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + dataBytes, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, dataSizeOverride ?? dataBytes, true);
  return buf;
}

describe("buildGeminiTtsRequest", () => {
  it("sends the transcript verbatim with the style as speech metadata", () => {
    const body = buildGeminiTtsRequest({ model: "gemini-3.8-flash-tts", voice: "Kore", text: "Entry above 150.", style: " calm teacher " });
    expect(body.model).toBe("gemini-3.8-flash-tts");
    expect(body.input[0].content[0]).toEqual({
      type: "text",
      text: "Entry above 150.",
      annotations: [{ type: "speech_metadata", style: "calm teacher" }],
    });
    expect(body.response_format).toEqual({ type: "audio", mime_type: "audio/wav" });
    expect(body.generation_config.speech_config).toEqual([{ voice: "Kore" }]);
  });

  it("omits annotations when there is no style, and passes designed voice IDs through", () => {
    const body = buildGeminiTtsRequest({ model: "m", voice: "voice_abc123", text: "Hi", style: "  " });
    expect(body.input[0].content[0]).toEqual({ type: "text", text: "Hi" });
    expect(body.generation_config.speech_config[0].voice).toBe("voice_abc123");
  });
});

describe("extractGeminiAudio", () => {
  it("returns the last audio block from the REST steps", () => {
    const json = {
      steps: [
        { type: "user_input", content: [{ type: "text", text: "x" }] },
        { type: "model_output", content: [{ type: "audio", data: "AAA=", mime_type: "audio/wav" }] },
        { type: "model_output", content: [{ type: "audio", data: "BBB=", mime_type: "audio/wav" }] },
      ],
    };
    expect(extractGeminiAudio(json)).toEqual({ data: "BBB=", mimeType: "audio/wav" });
  });

  it("falls back to output_audio and returns null when there is no audio", () => {
    expect(extractGeminiAudio({ output_audio: { data: "CCC=" } })).toEqual({ data: "CCC=", mimeType: undefined });
    expect(extractGeminiAudio({ steps: [{ content: [{ type: "text" }] }] })).toBeNull();
    expect(extractGeminiAudio(null)).toBeNull();
  });
});

describe("wavInfo", () => {
  it("reads the format and duration of a 24 kHz mono WAV", () => {
    const info = wavInfo(makeWav(36000));
    expect(info).toMatchObject({ sampleRate: 24000, channels: 1, bitsPerSample: 16, dataBytes: 72000 });
    expect(info.seconds).toBe(1.5);
  });

  it("uses the bytes present when the data size is a streaming placeholder", () => {
    expect(wavInfo(makeWav(24000, 24000, 0xffffffff)).seconds).toBe(1);
  });

  it("rejects buffers that are not WAV", () => {
    expect(() => wavInfo(new Uint8Array([1, 2, 3]))).toThrow("Not a WAV file");
  });
});

describe("voice labels", () => {
  it("changes when the style changes, so clips are regenerated", () => {
    expect(styleFingerprint("calm")).toMatch(/^[0-9a-f]{6}$/);
    expect(styleFingerprint("calm")).toBe(styleFingerprint("calm"));
    expect(geminiVoiceLabel("m", "Kore", "calm")).not.toBe(geminiVoiceLabel("m", "Kore", "lively"));
    expect(geminiVoiceLabel("m", "Kore", "")).toBe("m · Kore");
  });

  it("defaults to a prebuilt voice", () => {
    expect(GEMINI_PREBUILT_VOICES[GEMINI_TTS_DEFAULT_VOICE]).toBe("Informative");
    expect(Object.keys(GEMINI_PREBUILT_VOICES)).toHaveLength(30);
  });
});
