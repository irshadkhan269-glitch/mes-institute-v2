/**
 * Background music for the Chart Pattern Library lessons. Original music composed in code by
 * scripts/music_bed.py (`npm run music:generate`) — no third-party licence involved.
 *
 * Levels are linear gains on the music (bed ≈ −14 dBFS RMS; narration ≈ −21 dBFS RMS):
 * under the voice the music sits ~17 dB below it, as in typical explainer videos.
 */
export const LESSON_MUSIC = {
  src: "/media/music/lesson-bed.m4a",
  /** 24 bars at 92 BPM — the exact loop length, so AAC padding never causes a gap. */
  loopSeconds: (24 * 4 * 60) / 92,
  /** While a narration clip is speaking. */
  underVoice: 0.07,
  /** Between narrated sentences. */
  betweenLines: 0.13,
  /** Lessons without a voice-over, or with the voice muted. */
  noVoice: 0.2,
};
