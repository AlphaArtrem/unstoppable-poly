"""Synthesise the promo's music bed and sound effects, then mix them under the voiceover.

Everything is generated here from oscillators and noise: no samples, no downloads, no licences.
108 BPM, A minor, i-VI-III-VII (Am F C G). Layers enter and leave per scene so the energy follows
the story; whooshes lead into each cut, a hit marks the first drop and the close. The music ducks
under the voice from the voice's own envelope.

  python3 -I brand/video/score.py   ->  brand/video/out/mix.wav (48 kHz stereo, unmastered)
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"
SR = 48_000
RNG = np.random.default_rng(7)  # fixed seed: identical noise on every render

A4 = 440.0
MUSIC_GAIN = 0.32  # bed level under the voice (about -10 dB)
SFX_GAIN = 0.55
DUCK_BRIDGE = 3.2  # seconds; pauses shorter than this keep the music down


def hz(semitones_from_a4: float) -> float:
    return A4 * 2 ** (semitones_from_a4 / 12)


# Chords as semitone offsets from A4 (voicings kept in a warm mid range).
CHORDS = {
    "Am": [-12, -9, -5, 0],  # A3 C4 E4 A4
    "F": [-16, -12, -9, -4],  # F3 A3 C4 F4
    "C": [-21, -17, -14, -9],  # C3 E3 G3 C4 (wait: kept low and warm)
    "G": [-14, -10, -7, -2],  # G3 B3 D4 G4
}
ROOTS = {"Am": -36, "F": -40, "C": -45, "G": -38}  # bass roots (A1, F1, C1, G1)
PROGRESSION = ["Am", "F", "C", "G"]

# Energy per scene id: which layers play.
LAYERS = {
    "v01-hook": {"pad"},
    "v02-intro": {"pad", "arp"},
    "v03-unstoppable": {"pad", "bass", "hat", "kick"},
    "v04-access": {"pad", "bass", "hat", "kick"},
    "v05-trade": {"pad", "bass", "hat", "kick", "arp"},
    "v06-pro": {"pad", "bass", "hat", "kick", "arp"},
    "v07-soon": {"pad", "arp"},
    "v08-keys": {"pad", "bass", "hat", "kick"},
    "v09-close": {"pad"},
}


def lowpass(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, cutoff, "low", fs=SR, output="sos"), x)


def highpass(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, cutoff, "high", fs=SR, output="sos"), x)


def saw(freq: float, n: int, partials: int = 10) -> np.ndarray:
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(1, partials + 1):
        if freq * k > 9000:
            break
        out += np.sin(2 * np.pi * freq * k * t + RNG.uniform(0, 6.28)) / k
    return out


def envelope(n: int, attack: float, release: float) -> np.ndarray:
    env = np.ones(n)
    a, r = min(n, int(attack * SR)), min(n, int(release * SR))  # the last bar can be shorter than either
    if a:
        env[:a] = np.linspace(0, 1, a)
    if r:
        env[-r:] *= np.linspace(1, 0, r)
    return env


def reverb(x: np.ndarray, seconds: float = 1.8, wet: float = 0.3) -> np.ndarray:
    n = int(seconds * SR)
    ir = RNG.standard_normal(n) * np.exp(-np.linspace(0, 7, n))
    ir = lowpass(ir, 5000)
    tail = fftconvolve(x, ir)[: len(x)]
    tail *= np.max(np.abs(x)) / (np.max(np.abs(tail)) + 1e-9)
    return x * (1 - wet) + tail * wet


def active(timeline: dict, layer: str, total: int) -> np.ndarray:
    """0..1 gain curve for a layer, with short fades at scene boundaries."""
    gain = np.zeros(total)
    for scene in timeline["scenes"]:
        if layer in LAYERS[scene["id"]]:
            a, b = int(scene["start"] * SR), int((scene["start"] + scene["duration"]) * SR)
            gain[a:b] = 1.0
    k = int(0.08 * SR)
    return np.convolve(gain, np.ones(k) / k, mode="same")


def build_music(timeline: dict) -> np.ndarray:
    beat = timeline["beat"]
    total = int((timeline["total"] + 2.5) * SR)  # room for the final ring-out
    bar = 4 * beat
    bars = int(np.ceil(total / SR / bar))
    pad, bass, arp, kick, hat = (np.zeros(total) for _ in range(5))

    for b in range(bars):
        chord = PROGRESSION[b % 4]
        start = int(b * bar * SR)
        n = min(int(bar * SR) + int(0.4 * SR), total - start)
        if n <= 0:
            break
        # Pad: detuned saw pairs, slow attack, overlapping release into the next bar.
        voice = np.zeros(n)
        for st in CHORDS[chord]:
            f = hz(st)
            voice += saw(f * 0.997, n, 8) + saw(f * 1.003, n, 8)
        pad[start : start + n] += voice * envelope(n, 0.35, 0.45) * 0.05

        # Bass: root on every eighth, short and round, pumped by the kick.
        for e in range(8):
            s = start + int(e * beat / 2 * SR)
            m = int(beat / 2 * SR * 0.9)
            if s + m > total:
                break
            t = np.arange(m) / SR
            f = hz(ROOTS[chord])
            tone = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t)
            bass[s : s + m] += np.tanh(1.5 * tone) * np.exp(-t * 5) * 0.22

        # Arp: sixteenths over the chord, an octave up, plucky.
        notes = [st + 12 for st in CHORDS[chord]]
        pattern = [0, 2, 1, 3, 2, 1, 3, 2]
        for s16 in range(16):
            s = start + int(s16 * beat / 4 * SR)
            m = int(0.22 * SR)
            if s + m > total:
                break
            t = np.arange(m) / SR
            f = hz(notes[pattern[s16 % 8]])
            tri = 2 / np.pi * np.arcsin(np.sin(2 * np.pi * f * t))
            arp[s : s + m] += tri * np.exp(-t * 18) * (0.075 if s16 % 4 == 0 else 0.05)

        # Drums: four-on-the-floor kick, off-beat hats.
        for q in range(4):
            s = start + int(q * beat * SR)
            m = int(0.32 * SR)
            if s + m > total:
                break
            t = np.arange(m) / SR
            sweep = 2 * np.pi * np.cumsum(45 + 95 * np.exp(-t * 30)) / SR
            kick[s : s + m] += np.sin(sweep) * np.exp(-t * 9) * 0.5
            h = s + int(beat / 2 * SR)
            hm = int(0.05 * SR)
            if h + hm < total:
                hat[h : h + hm] += RNG.standard_normal(hm) * np.exp(-np.arange(hm) / SR * 70) * 0.05

    pad = reverb(lowpass(pad, 2200), 2.4, 0.35)
    arp = lowpass(arp, 4200)
    # Ping-pong-ish delay on the arp: dotted eighth, two repeats.
    d = int(0.75 * beat * SR)
    arp_d = arp.copy()
    arp_d[d:] += 0.35 * arp[:-d]
    arp_d[2 * d :] += 0.15 * arp[: -2 * d]
    arp = reverb(arp_d, 1.4, 0.25)
    hat = highpass(hat, 7000)

    # Sidechain pump from the kick grid on pad and bass when drums play.
    pump = np.ones(total)
    for q in range(int(total / SR / beat) + 1):
        s = int(q * beat * SR)
        m = min(int(beat * SR), total - s)
        if m <= 0:
            break
        pump[s : s + m] = 1 - 0.45 * np.exp(-np.arange(m) / SR * 9)
    drums_on = active(timeline, "kick", total)
    pump = 1 - (1 - pump) * drums_on

    mix_l = np.zeros(total)
    mix_r = np.zeros(total)
    layers = {
        "pad": (pad * pump, 0.0),
        "bass": (bass * pump, 0.0),
        "arp": (arp, 0.35),
        "kick": (kick, 0.0),
        "hat": (hat, -0.25),
    }
    for name, (sig, pan) in layers.items():
        sig = sig[:total] * active(timeline, name, total)
        mix_l += sig * (1 - pan) / 2 * 2 ** 0.5 / 1.41
        mix_r += sig * (1 + pan) / 2 * 2 ** 0.5 / 1.41

    # Ring out the last chord under the closing card.
    end = int(timeline["total"] * SR)
    fade = np.ones(total)
    fade[end - int(1.5 * SR) :] = np.linspace(1, 0, total - end + int(1.5 * SR)) ** 1.5
    return np.stack([mix_l * fade, mix_r * fade], axis=1)


def sfx(timeline: dict, total: int) -> np.ndarray:
    out = np.zeros((total, 2))
    for i, scene in enumerate(timeline["scenes"]):
        cut = int(scene["start"] * SR)
        if i > 0:
            # Whoosh: band-passed noise sweeping up, peaking on the cut.
            n = int(0.55 * SR)
            s = max(0, cut - int(0.42 * SR))
            noise = RNG.standard_normal(n)
            t = np.linspace(0, 1, n)
            band = np.zeros(n)
            for j, lo in enumerate(np.geomspace(300, 3500, 6)):
                seg = slice(int(j * n / 6), int((j + 1) * n / 6))
                band[seg] = sosfilt(butter(2, [lo, lo * 2.2], "band", fs=SR, output="sos"), noise)[seg]
            env = np.sin(np.pi * t) ** 2
            w = band * env * 0.10
            out[s : s + n, 0] += w * np.linspace(0.6, 1.0, n)
            out[s : s + n, 1] += w * np.linspace(1.0, 0.6, n)
        if scene["id"] in ("v03-unstoppable", "v09-close"):
            # Hit: sub thump plus a bright noise crack, on the downbeat.
            n = int(1.2 * SR)
            t = np.arange(n) / SR
            sub = np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-t * 18)) / SR) * np.exp(-t * 3.2)
            crack = highpass(RNG.standard_normal(n), 2500) * np.exp(-t * 22)
            hit = reverb(sub * 0.55 + crack * 0.12, 1.6, 0.3)
            m = min(n, total - cut)
            out[cut : cut + m] += hit[:m, None]
    return out


def voice_track(timeline: dict, total: int) -> np.ndarray:
    track = np.zeros(total)
    for scene in timeline["scenes"]:
        audio, rate = sf.read(HERE / "out" / "voice" / f"{scene['id']}.wav", dtype="float32")
        audio = resample_poly(audio, SR, rate)
        audio = highpass(audio, 80)
        s = int(scene["voice_at"] * SR)
        m = min(len(audio), total - s)
        track[s : s + m] += audio[:m]
    # Gentle presence lift around 3 kHz so the voice sits on top of the bed.
    presence = sosfilt(butter(2, [2500, 4500], "band", fs=SR, output="sos"), track)
    return track + 0.25 * presence


def duck(voice: np.ndarray) -> np.ndarray:
    """Music gain from the voice envelope: down ~9 dB under speech, quick attack, slow release."""
    env = np.abs(voice)
    k = int(0.05 * SR)
    env = np.convolve(env, np.ones(k) / k, mode="same")
    on = (env > 0.01).astype(float)
    # Stay ducked through the short pauses between sentences, so the bed does not pump up and down.
    speech = np.flatnonzero(on)
    for a in np.flatnonzero((np.diff(speech) > 1) & (np.diff(speech) < DUCK_BRIDGE * SR)):
        on[speech[a] : speech[a + 1]] = 1.0
    attack, release = int(0.06 * SR), int(0.45 * SR)
    smooth = np.convolve(on, np.ones(attack) / attack, mode="same")
    smooth = np.maximum(smooth, np.convolve(on, np.ones(release) / release, mode="same"))
    return 1 - 0.65 * np.clip(smooth, 0, 1)


def main() -> None:
    timeline = json.loads((OUT / "timeline.json").read_text())
    music = build_music(timeline)
    total = len(music)
    effects = sfx(timeline, total)
    voice = voice_track(timeline, total)
    gain = duck(voice)[:, None]
    voice2 = np.stack([voice, voice], axis=1)
    bed = music * MUSIC_GAIN * gain + effects * SFX_GAIN
    mix = bed + voice2
    mix /= max(1.0, np.max(np.abs(mix)) / 0.95)
    sf.write(OUT / "mix.wav", mix.astype(np.float32), SR, subtype="FLOAT")
    # Stems for level checks: the mastering step normalises the full mix to -14 LUFS.
    sf.write(OUT / "stem-bed.wav", bed.astype(np.float32), SR, subtype="FLOAT")
    sf.write(OUT / "stem-voice.wav", voice2.astype(np.float32), SR, subtype="FLOAT")
    print(f"mix {total / SR:.2f}s peak {np.max(np.abs(mix)):.2f}")


if __name__ == "__main__":
    main()
