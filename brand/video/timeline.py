"""Build the promo timeline from the recorded voice: scene starts on a beat grid, captions from pauses.

Scene i starts on a beat; its voice starts LEAD seconds later; the scene lasts at least its voice
plus TAIL (or its own "tail" from narration.json), rounded up to whole beats, so every cut lands on the music's beat.
Caption cues are sentences (long ones split at a comma), timed from the silences detected in the
scene's own audio rather than from text length.

  python3 -I brand/video/timeline.py   ->  brand/video/out/timeline.json
"""

from __future__ import annotations

import json
import math
import re
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
VOICE = HERE / "out" / "voice"
BPM = 108
BEAT = 60 / BPM
LEAD = 0.35  # seconds from the cut to the first word
TAIL = 0.55  # breathing room after the last word
END_HOLD = 2.6  # the closing card stays up after the voice ends
CAPTION_MAX = 58  # characters per caption cue before splitting at a comma


def sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.?!:])\s+", text.strip())
    return [p for p in parts if p]


def split_long(sentence: str) -> list[str]:
    """Split a long sentence at the comma closest to its middle (recursively)."""
    if len(sentence) <= CAPTION_MAX or "," not in sentence:
        return [sentence]
    # Only cut where both sides stay readable on their own (no two-word fragments).
    commas = [m.end() for m in re.finditer(",", sentence) if 20 <= m.end() <= len(sentence) - 20]
    if not commas:
        return [sentence]
    cut = min(commas, key=lambda c: abs(c - len(sentence) / 2))
    return split_long(sentence[:cut].strip()) + split_long(sentence[cut:].strip())


def pauses(audio: np.ndarray, rate: int, min_gap: float = 0.12) -> list[tuple[float, float]]:
    """(start, end) of quiet stretches inside speech, longest-first is up to the caller."""
    hop = int(rate * 0.01)
    frames = len(audio) // hop
    rms = np.sqrt(np.mean(audio[: frames * hop].reshape(frames, hop) ** 2, axis=1))
    quiet = rms < max(0.008, 0.08 * np.percentile(rms, 90))
    gaps, start = [], None
    for i, q in enumerate(quiet):
        if q and start is None:
            start = i
        elif not q and start is not None:
            if (i - start) * 0.01 >= min_gap and start > 0:
                gaps.append((start * 0.01, i * 0.01))
            start = None
    return gaps


def sentence_spans(audio: np.ndarray, rate: int, parts: list[str]) -> list[tuple[float, float]]:
    duration = len(audio) / rate
    if len(parts) == 1:
        return [(0.0, duration)]
    gaps = sorted(pauses(audio, rate), key=lambda g: g[1] - g[0], reverse=True)[: len(parts) - 1]
    if len(gaps) < len(parts) - 1:  # not enough pauses found: fall back to character share
        total = sum(len(p) for p in parts)
        bounds, acc = [], 0.0
        for p in parts[:-1]:
            acc += len(p) / total * duration
            bounds.append((acc, acc))
        gaps = bounds
    gaps.sort()
    starts = [0.0] + [g[1] for g in gaps]
    ends = [g[0] for g in gaps] + [duration]
    return list(zip(starts, ends))


def main() -> None:
    narration = json.loads((HERE / "narration.json").read_text())
    scenes, cues, t = [], [], 0.0
    for i, scene in enumerate(narration["scenes"]):
        audio, rate = sf.read(VOICE / f"{scene['id']}.wav", dtype="float32")
        voice_len = len(audio) / rate
        last = i == len(narration["scenes"]) - 1
        need = LEAD + voice_len + (END_HOLD if last else scene.get("tail", TAIL))
        beats = math.ceil(need / BEAT)
        duration = beats * BEAT
        voice_at = t + LEAD

        parts = sentences(scene["text"])
        spans = sentence_spans(audio, rate, parts)
        sentence_times = [round(voice_at + s0, 3) for s0, _ in spans]

        # Character offset -> seconds: linear inside each sentence's detected span.
        offsets, pos = [], 0
        for part in parts:
            start = scene["text"].index(part, pos)
            offsets.append((start, start + len(part)))
            pos = start + len(part)

        def at(char: int) -> float:
            for (c0, c1), (s0, s1) in zip(offsets, spans):
                if char <= c1:
                    return s0 + (s1 - s0) * max(0, char - c0) / max(1, c1 - c0)
            return spans[-1][1]

        # Caption lines: explicit ones from narration.json, else sentences split at a comma.
        pieces = scene.get("captions") or [p for part in parts for p in split_long(part)]
        pos = 0
        for piece in pieces:
            c0 = scene["text"].index(piece, pos)
            c1 = c0 + len(piece)
            pos = c1
            cues.append({"start": round(voice_at + at(c0), 3), "end": round(voice_at + at(c1) + 0.15, 3), "text": piece})

        # Phrase marks: when each listed phrase starts, so visuals land on the spoken word.
        marks = {m: round(voice_at + at(scene["text"].index(m)), 3) for m in scene.get("marks", [])}

        scenes.append({
            "id": scene["id"],
            "start": round(t, 4),
            "duration": round(duration, 4),
            "beats": beats,
            "voice_at": round(voice_at, 4),
            "voice_seconds": round(voice_len, 3),
            "sentences": sentence_times,
            "marks": marks,
        })
        t += duration

    out = {"bpm": BPM, "beat": BEAT, "total": round(t, 4), "scenes": scenes, "captions": cues}
    (HERE / "out" / "timeline.json").write_text(json.dumps(out, indent=2) + "\n")
    print(f"total {t:.2f}s, {len(scenes)} scenes, {len(cues)} caption cues")
    for s in scenes:
        print(f"  {s['id']:16} start {s['start']:6.2f}  {s['duration']:5.2f}s  sentences at {s['sentences']}")


if __name__ == "__main__":
    main()
