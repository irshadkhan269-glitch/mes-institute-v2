"""
Kokoro-82M (Apache-2.0) text-to-speech worker for scripts/narration.mts.

Reads one JSON request per line on stdin and writes one JSON reply per line on stdout:
  -> {"text": "...", "voice": "af_heart", "speed": 1.0, "out": "/tmp/clip.wav"}
  <- {"ok": true, "seconds": 6.42}   or   {"ok": false, "error": "..."}

The model loads once, so a whole library is narrated in one process.

Usage: python -I scripts/kokoro_tts.py <model.onnx> <voices.bin>
"""

import json
import sys
import wave

import numpy as np
from kokoro_onnx import Kokoro


def write_wav(path: str, samples: np.ndarray, rate: int) -> None:
    pcm = (np.clip(samples, -1.0, 1.0) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm.tobytes())


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit("usage: kokoro_tts.py <model.onnx> <voices.bin>")
    kokoro = Kokoro(sys.argv[1], sys.argv[2])
    voices = set(kokoro.get_voices())
    print(json.dumps({"ready": True}), flush=True)
    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            req = json.loads(line)
            if req["voice"] not in voices:
                raise ValueError(f"unknown voice {req['voice']}")
            samples, rate = kokoro.create(req["text"], voice=req["voice"], speed=float(req.get("speed", 1.0)), lang="en-us")
            write_wav(req["out"], samples, rate)
            print(json.dumps({"ok": True, "seconds": round(len(samples) / rate, 3)}), flush=True)
        except Exception as exc:  # report and keep serving
            print(json.dumps({"ok": False, "error": str(exc)}), flush=True)


if __name__ == "__main__":
    main()
