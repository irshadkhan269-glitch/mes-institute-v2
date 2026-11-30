"""
Original background music for the Chart Pattern Library lessons — composed in code, so there is no licence to clear.

Style: the calm "tech explainer" bed common under narrated videos. 92 BPM, C major, the I–V–vi–IV progression
(Cmaj9 – G6 – Am7 – Fmaj7, two bars each), warm detuned pad, plucked arpeggio with a ping-pong delay, sub bass,
soft kick / clap / hats. 24 bars (~62.6 s): the first 8 bars are lighter (no kick or clap), so the loop point reads as a
natural breakdown, and every effect tail is wrapped from the end back onto the start so the file loops seamlessly.

Usage: python -I scripts/music_bed.py <out.wav>     (npm run music:generate encodes it to AAC)
"""

import sys
import wave

import numpy as np

SR = 44100
BPM = 92
BEAT = 60 / BPM
BAR = 4 * BEAT
BARS = 24
LENGTH = int(round(BARS * BAR * SR))
TAIL = int(4 * SR)
rng = np.random.default_rng(20261121)

# MIDI notes per chord (pad voicing, arpeggio tones, bass root)
CHORDS = [
    # Pads sit above the bass (no doubled roots) so the low end stays clean under a voice.
    {"pad": [52, 55, 59, 62, 64], "arp": [72, 76, 79, 83, 86, 83, 79, 76], "bass": 36},  # Cmaj9
    {"pad": [50, 55, 59, 62, 64], "arp": [71, 74, 79, 83, 88, 83, 79, 74], "bass": 31},  # G6
    {"pad": [52, 55, 60, 64, 67], "arp": [69, 72, 76, 79, 84, 79, 76, 72], "bass": 33},  # Am7
    {"pad": [52, 57, 60, 64, 67], "arp": [69, 72, 76, 77, 81, 77, 76, 72], "bass": 29},  # Fmaj7
]


def hz(note: float) -> float:
    return 440.0 * 2 ** ((note - 69) / 12)


def t_of(n: int) -> np.ndarray:
    return np.arange(n) / SR


def place(buf: np.ndarray, start_s: float, sig: np.ndarray, pan: float = 0.0) -> None:
    """Add a mono signal into the stereo buffer at start_s with constant-power panning (-1 left … 1 right)."""
    i = int(round(start_s * SR))
    n = min(len(sig), buf.shape[1] - i)
    if n <= 0:
        return
    a = (pan + 1) * np.pi / 4
    buf[0, i : i + n] += sig[:n] * np.cos(a)
    buf[1, i : i + n] += sig[:n] * np.sin(a)


def pad_note(note: int, dur: float) -> tuple[np.ndarray, np.ndarray]:
    """Warm detuned pad: band-limited saw-like additive tone, slow attack/release, two detuned voices per side."""
    n = int(dur * SR)
    t = t_of(n)
    f0 = hz(note)
    out_l = np.zeros(n)
    out_r = np.zeros(n)
    for detune, side in ((-7, 0), (-2, 1), (3, 0), (8, 1)):
        f = f0 * 2 ** (detune / 1200)
        phase = rng.uniform(0, 2 * np.pi)
        tone = np.zeros(n)
        for h in range(1, 11):
            if f * h > 9000:
                break
            tone += np.sin(2 * np.pi * f * h * t + phase * h) * (1 / h) * np.exp(-h / 4.5)
        (out_l if side == 0 else out_r)[:] += tone
    env = np.minimum(1, t / 0.9) * np.minimum(1, (dur - t) / 0.9).clip(0, 1)
    breath = 1 + 0.06 * np.sin(2 * np.pi * 0.21 * t)
    return out_l * env * breath, out_r * env * breath


def pluck(note: int, dur: float = 0.9) -> np.ndarray:
    n = int(dur * SR)
    t = t_of(n)
    f = hz(note)
    tone = (
        np.sin(2 * np.pi * f * t)
        + 0.45 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.1)
        + 0.22 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t / 0.06)
        + 0.1 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.04)
    )
    return tone * np.exp(-t / 0.22) * np.minimum(1, t / 0.004)


def bass(note: int, dur: float) -> np.ndarray:
    n = int(dur * SR)
    t = t_of(n)
    f = hz(note)
    tone = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    return tone * np.exp(-t / 0.55) * np.minimum(1, t / 0.01) * np.minimum(1, (dur - t) / 0.05).clip(0, 1)


def kick() -> np.ndarray:
    n = int(0.35 * SR)
    t = t_of(n)
    freq = 52 + 80 * np.exp(-t / 0.03)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return np.sin(phase) * np.exp(-t / 0.13)


def smooth(x: np.ndarray, k: int) -> np.ndarray:
    return np.convolve(x, np.ones(k) / k, mode="same")


def clap() -> np.ndarray:
    n = int(0.25 * SR)
    t = t_of(n)
    noise = rng.standard_normal(n)
    band = smooth(noise, 3) - smooth(noise, 14)  # rough band-pass
    bursts = sum(np.exp(-np.maximum(0, t - d) / 0.006) * (t >= d) for d in (0, 0.011, 0.022))
    return band * (0.6 * bursts + np.exp(-t / 0.07))


def hat(open_: bool = False) -> np.ndarray:
    n = int((0.18 if open_ else 0.06) * SR)
    t = t_of(n)
    noise = rng.standard_normal(n)
    high = noise - smooth(noise, 4)
    return high * np.exp(-t / (0.06 if open_ else 0.018))


def delay(sig: np.ndarray, seconds: float, taps: int, gain: float) -> np.ndarray:
    """Ping-pong delay on a stereo signal (taps alternate sides, each quieter)."""
    out = sig.copy()
    d = int(seconds * SR)
    for k in range(1, taps + 1):
        g = gain**k
        src = sig[0] + sig[1]
        side = (k % 2)  # 1 → right, 0 → left
        out[side, k * d :] += src[: -k * d] * g * 0.5
    return out


def reverb(sig: np.ndarray, seconds: float = 2.4, wet: float = 0.3) -> np.ndarray:
    """Convolution with a synthetic, decorrelated stereo impulse response (FFT)."""
    n = int(seconds * SR)
    t = t_of(n)
    out = np.empty_like(sig)
    size = 1 << int(np.ceil(np.log2(sig.shape[1] + n)))
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-t / (seconds / 6.5))
        ir = smooth(ir, 6)  # darker tail
        ir[: int(0.012 * SR)] = 0  # pre-delay
        ir /= np.sqrt(np.sum(ir**2))
        conv = np.fft.irfft(np.fft.rfft(sig[ch], size) * np.fft.rfft(ir, size), size)[: sig.shape[1]]
        out[ch] = sig[ch] * (1 - wet) + conv * wet
    return out


def render() -> np.ndarray:
    total = LENGTH + TAIL
    pads = np.zeros((2, total))
    arps = np.zeros((2, total))
    low = np.zeros((2, total))
    drums = np.zeros((2, total))

    for bar in range(BARS):
        chord = CHORDS[(bar // 2) % 4]
        t0 = bar * BAR
        section = bar // 8  # 0 = light, 1–2 = full
        if bar % 2 == 0:
            for k, note in enumerate(chord["pad"]):
                left, right = pad_note(note, 2 * BAR + 0.9)
                place(pads, t0, left * 0.055, pan=-0.6 + 0.3 * k)
                place(pads, t0, right * 0.055, pan=0.6 - 0.3 * k)
        # arpeggio: 8th notes, gentle accent on the beat
        for step in range(8):
            note = chord["arp"][(step + (bar % 2) * 3) % 8]
            vel = 0.19 if step % 2 == 0 else 0.13
            if section == 0 and step % 2 == 1:
                vel *= 0.7
            place(arps, t0 + step * BEAT / 2, pluck(note) * vel, pan=0.25 if step % 2 else -0.25)
        # bass on 1 and the "and" of 2 (syncopated)
        place(low, t0, bass(chord["bass"], 1.4) * 0.17)
        place(low, t0 + 1.5 * BEAT, bass(chord["bass"], 0.9) * 0.12)
        place(low, t0 + 3 * BEAT, bass(chord["bass"] + (7 if bar % 2 else 12), 0.8) * 0.1)
        # drums
        for beat in range(4):
            bt = t0 + beat * BEAT
            if section > 0 and beat in (0, 2):
                place(drums, bt, kick() * 0.26)
            if section > 0 and beat in (1, 3):
                place(drums, bt, clap() * 0.12, pan=0.05)
            place(drums, bt + BEAT / 2, hat(open_=(beat == 3 and bar % 2 == 1)) * (0.11 if section else 0.08), pan=0.35)
            place(drums, bt, hat() * 0.05, pan=-0.3)
            for q in (0.25, 0.75):  # soft shaker on the 16ths for air
                place(drums, bt + q * BEAT, hat() * 0.03, pan=-0.45)

    arps = delay(arps, BEAT * 0.75, taps=4, gain=0.42)
    mix = reverb(pads, 3.2, 0.35) + reverb(arps, 2.4, 0.3) + low + reverb(drums, 1.2, 0.12)

    # Wrap effect tails onto the start so the file loops without a seam.
    loop = mix[:, :LENGTH].copy()
    loop[:, :TAIL] += mix[:, LENGTH:]

    # Low cut below ~45 Hz and a gentle dip under 160 Hz. FFT filtering of the whole loop is circular,
    # which is exactly right for a file that loops.
    spec = np.fft.rfft(loop, axis=1)
    f = np.fft.rfftfreq(loop.shape[1], 1 / SR)
    eq = np.clip((f - 28) / 22, 0, 1) * (0.7 + 0.3 * np.clip((f - 60) / 100, 0, 1))
    loop = np.fft.irfft(spec * eq, loop.shape[1], axis=1)

    # Gentle glue: soft saturation, then normalise to -1 dBFS.
    loop = np.tanh(loop * 1.4) / 1.4
    loop -= loop.mean(axis=1, keepdims=True)
    return loop / np.max(np.abs(loop)) * 10 ** (-1 / 20)


def write_wav(path: str, stereo: np.ndarray) -> None:
    pcm = (np.clip(stereo.T, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: music_bed.py <out.wav>")
    audio = render()
    write_wav(sys.argv[1], audio)
    rms = np.sqrt(np.mean(audio**2, axis=1))
    seam = np.abs(audio[:, -1] - audio[:, 0]).max()
    print(f"{audio.shape[1] / SR:.2f}s stereo · RMS L/R {20 * np.log10(rms[0]):.1f}/{20 * np.log10(rms[1]):.1f} dBFS · loop seam step {seam:.4f}")
