import { LESSON_MUSIC } from "@/content/lesson-music";

/**
 * Looping background bed on the Web Audio API with smooth fades. Web Audio (not <audio>.volume) because
 * iOS ignores volume changes on media elements, and the ducking under the voice depends on them.
 * Create it lazily and call play() from a user gesture so browsers allow sound.
 */
export class MusicBed {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private loopStart = 0;
  private loopLength = LESSON_MUSIC.loopSeconds;
  private position = 0;
  private startedAt = 0;
  private level = 0;
  private wanted = false;

  private ensure() {
    if (this.ctx) return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    this.ctx = ctx;
    this.gain = gain;
    fetch(LESSON_MUSIC.src)
      .then((r) => {
        if (!r.ok) throw new Error(`music ${r.status}`);
        return r.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => {
        this.buffer = buffer;
        // Some decoders keep the AAC encoder delay as leading silence; loop the music itself, not the padding.
        this.loopStart = leadingSilence(buffer);
        this.loopLength = Math.min(LESSON_MUSIC.loopSeconds, buffer.duration - this.loopStart);
        if (this.wanted) this.startSource();
      })
      .catch(() => {
        /* music is optional — the lesson plays without it */
      });
  }

  /** Start (or resume) at a level. Call from a user gesture the first time. */
  play(level: number) {
    this.ensure();
    if (!this.ctx) return;
    this.wanted = true;
    this.level = level;
    void this.ctx.resume();
    if (this.buffer && !this.source) this.startSource();
    else if (this.source) this.fadeTo(level, 0.4);
  }

  /** Ease to a new level (ducking under the voice). */
  setLevel(level: number, seconds = 0.35) {
    if (Math.abs(level - this.level) < 1e-3) return;
    this.level = level;
    if (this.source) this.fadeTo(level, seconds);
  }

  /** Fade out and remember where the music was, so it resumes from there. */
  pause(fade = 0.3, rewind = false) {
    this.wanted = false;
    const { ctx, source } = this;
    if (ctx && source) {
      this.position = (ctx.currentTime - this.startedAt) % this.loopLength;
      this.fadeTo(0, fade);
      source.stop(ctx.currentTime + fade + 0.05);
      this.source = null;
    }
    if (rewind) this.position = 0;
  }

  /** Start the next play from the top of the music. */
  rewind() {
    if (!this.source) this.position = 0;
  }

  dispose() {
    try {
      this.source?.stop();
    } catch {
      /* already stopped */
    }
    void this.ctx?.close();
    this.ctx = null;
    this.source = null;
  }

  private startSource() {
    const { ctx, buffer, gain } = this;
    if (!ctx || !buffer || !gain) return;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = this.loopStart;
    src.loopEnd = this.loopStart + this.loopLength;
    src.connect(gain);
    const into = this.position % this.loopLength;
    src.start(0, this.loopStart + into);
    this.source = src;
    this.startedAt = ctx.currentTime - into;
    this.fadeTo(this.level, 0.9);
  }

  private fadeTo(value: number, seconds: number) {
    const { ctx, gain } = this;
    if (!ctx || !gain) return;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(value, now + seconds);
  }
}

function leadingSilence(buffer: AudioBuffer): number {
  const data = buffer.getChannelData(0);
  const limit = Math.min(data.length, Math.floor(buffer.sampleRate * 0.2));
  for (let i = 0; i < limit; i++) if (Math.abs(data[i]) > 1e-4) return i / buffer.sampleRate;
  return 0;
}
