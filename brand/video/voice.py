"""Synthesise the promo voiceover with Kokoro (local, Apache-2.0); nothing leaves this machine.

One request per scene (whole-scene synthesis keeps the intonation), cached by text + voice + speed,
so re-running only re-synthesises scenes whose text changed.
A scene with "gaps" is spoken one sentence at a time, with those seconds of silence between its
sentences (one number per join), so each screen it talks about stays up long enough to read.

Run with the Kokoro venv:
  ~/.cache/usp-video/venv/bin/python -I brand/video/voice.py
Writes brand/video/out/voice/<scene>.wav (24 kHz mono) and out/voice/timing.json.
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
OUT = HERE / "out" / "voice"
RATE = 24_000


def spoken(text: str, lexicon: dict[str, str]) -> str:
    # Longest keys first so "Unstoppable Poly" wins over any shorter overlap.
    for key in sorted(lexicon, key=len, reverse=True):
        text = text.replace(key, lexicon[key])
    return text


def trim(audio: np.ndarray) -> np.ndarray:
    """Drop leading/trailing near-silence so the edit controls the gaps."""
    loud = np.flatnonzero(np.abs(audio) > 0.01)
    return audio[max(0, loud[0] - 480) : loud[-1] + 2400]


def main() -> int:
    cfg = json.loads((HERE / "narration.json").read_text())
    voice, speed, lexicon = cfg["voice"], cfg["speed"], cfg["lexicon"]
    OUT.mkdir(parents=True, exist_ok=True)
    timing_path = OUT / "timing.json"
    timing = json.loads(timing_path.read_text()) if timing_path.exists() else {}

    pipeline = None
    for scene in cfg["scenes"]:
        text = spoken(scene["text"], lexicon)
        gaps = scene.get("gaps", [])
        # Gaps join the key only when set, so scenes without one keep their cached recording.
        key = hashlib.sha256(f"{voice}|{speed}|{text}{f'|{gaps}' if gaps else ''}".encode()).hexdigest()[:16]
        wav = OUT / f"{scene['id']}.wav"
        if wav.exists() and timing.get(scene["id"], {}).get("key") == key:
            continue
        if pipeline is None:
            from kokoro import KPipeline  # imported lazily: slow, and only needed on a cache miss

            pipeline = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
        takes = re.split(r"(?<=[.?!])\s+", text) if gaps else [text]
        if len(takes) != len(gaps) + 1:
            print(f"{scene['id']}: {len(takes)} sentences need {len(takes) - 1} gaps, got {len(gaps)}", file=sys.stderr)
            return 1
        spoken_takes = []
        for take in takes:
            results = list(pipeline(take, voice=voice, speed=speed, split_pattern=None))
            if not results:
                print(f"no audio for {scene['id']}: {take}", file=sys.stderr)
                return 1
            print("  " + " ".join(phonemes for _, phonemes, _ in results))
            spoken_takes.append(trim(np.concatenate([np.asarray(audio) for _, _, audio in results])))
        audio = spoken_takes[0]
        for gap, take_audio in zip(gaps, spoken_takes[1:]):
            audio = np.concatenate([audio, np.zeros(int(gap * RATE), dtype=np.float32), take_audio])
        sf.write(wav, audio, RATE, subtype="PCM_16")
        timing[scene["id"]] = {"key": key, "seconds": round(len(audio) / RATE, 3), "text": scene["text"]}
        print(f"{scene['id']}: {len(audio) / RATE:.2f}s")

    timing_path.write_text(json.dumps(timing, indent=2) + "\n")
    total = sum(v["seconds"] for v in timing.values())
    print(f"total speech {total:.1f}s across {len(timing)} scenes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
