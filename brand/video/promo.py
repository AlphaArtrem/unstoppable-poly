"""Render the narrated 16:9 promo (1920x1080, 30 fps) from out/timeline.json and out/mix.wav.

Pipeline (repo root; the Kokoro venv has Pillow, numpy, scipy, soundfile):
  PY=~/.cache/usp-video/venv/bin/python
  $PY -I brand/video/voice.py      # narration.json -> out/voice/*.wav
  python3 -I brand/video/timeline.py  # voice -> beat-snapped scenes, phrase marks, captions
  $PY -I brand/video/score.py      # music bed + SFX + ducked voice -> out/mix.wav
  $PY -I brand/video/promo.py      # frames + mix -> out/usp-promo-16x9.mp4 (-14 LUFS)
  $PY -I brand/video/promo.py --stills   # contact sheet only
  $PY -I brand/video/promo.py --hero     # opening slide -> brand/readme-hero.png (README image)
  $PY -I brand/video/promo.py --social   # closing slide, no fine print -> brand/social-preview.png

Every visual beat is keyed to a phrase mark, so on-screen items appear as the word is spoken.
Screens play inside a drawn laptop. Each shot is one screen with one eased push-in, then the camera
holds still while the cursor leads the highlight between the parts of that screen; picture, dim, ring
and cursor share one transform. Claims: claims.md (C1-C19).
"""

from __future__ import annotations

import json
import math
import os
import subprocess
import sys
from dataclasses import dataclass
from functools import lru_cache
from multiprocessing import Pool
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from render import (  # noqa: E402  (shared brand helpers from the v1 renderer)
    CORAL, EDGE, FAINT, INK, MINT, MUTED, TEXT,
    clamp, ease_in_out, ease_out, font, mark, place, text_sprite,
)

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
OUT = HERE / "out"
W, H, FPS = 1920, 1080, 30
M = 120  # side margin
SHOTS = "website/static/img/screenshots/"
PANEL = (17, 22, 27)
REPO_URL = "github.com/AlphaArtrem/unstoppable-poly"


# ---------- primitives ----------


def reveal(frame, sprite, x, y, t, at, dur=0.45, rise=30):
    k = ease_out((t - at) / dur)
    place(frame, sprite, x, y, k, (1 - k) * rise)
    return k


def centred(frame, sprite, y, t, at, **kw):
    return reveal(frame, sprite, (W - sprite.width) // 2, y, t, at, **kw)


@lru_cache(maxsize=None)
def pill(text: str, kind: str, size: int, fg: tuple, bg: tuple, outline: tuple | None = None, pad: int = 26) -> Image.Image:
    body = text_sprite(text, kind, size, fg, max_w=1800)
    h = int(size * 1.9)
    img = Image.new("RGBA", (body.width + 2 * pad, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, img.width - 1, h - 1), radius=h // 2, fill=bg, outline=outline, width=2 if outline else 0)
    img.alpha_composite(body, (pad, int((h - size * 1.18) / 2)))
    return img


@lru_cache(maxsize=None)
def tick_item(text: str, size: int = 46) -> Image.Image:
    body = text_sprite(text, "bold", size, TEXT, max_w=900)
    box = int(size * 0.95)
    img = Image.new("RGBA", (body.width + box + 26, max(body.height, box + 8)), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    top = int(size * 0.12)
    d.rounded_rectangle((0, top, box, top + box), radius=10, fill=(20, 48, 40), outline=MINT, width=2)
    s = box / 10
    d.line([(2.6 * s, top + 5.2 * s), (4.3 * s, top + 6.9 * s), (7.6 * s, top + 3.4 * s)], fill=MINT, width=max(3, int(s * 0.9)), joint="curve")
    img.alpha_composite(body, (box + 26, 0))
    return img


def kicker(frame, text, x, y, t, at=0.0, colour=MINT):
    k = text_sprite(text, "monobold", 26, colour, track=4)
    return reveal(frame, k, x, y, t, at)


@lru_cache(maxsize=None)
def screenshot(name: str) -> Image.Image:
    return Image.open(ROOT / SHOTS / f"{name}.png").convert("RGB")


# ---------- laptop: a generic notebook in the brand palette (no maker's artwork) ----------

SW, SH = 1280, 800  # every screenshot is this size; rects below are in these pixels
BEZEL = 13


@lru_cache(maxsize=None)
def laptop(cw: int) -> tuple[Image.Image, tuple[int, int], tuple[int, int, int]]:
    """Laptop around a cw-wide picture. Returns (sprite, picture offset, (picture h, bar h, lid h))."""
    s = 3
    ch = round(cw * SH / SW)
    bar = max(16, round(cw * 0.024))  # strip above the app where the camera notch sits
    lid_w, lid_h = cw + 2 * BEZEL, bar + ch + 2 * BEZEL
    over = round(cw * 0.046)  # how far the base sticks out past the lid
    base_h, pad = round(cw * 0.03), 40
    w, h = lid_w + 2 * (over + pad), lid_h + base_h + 2 * pad
    x0, y0 = over + pad, pad

    shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse((pad, y0 + lid_h + base_h - 12, w - pad, y0 + lid_h + base_h + 18), fill=(0, 0, 0, 190))
    shadow = shadow.filter(ImageFilter.GaussianBlur(11))

    big = Image.new("RGBA", (w * s, h * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)

    def box(a, b, c, e):
        return (a * s, b * s, c * s - 1, e * s - 1)

    # Lid: metal rim, black bezel, then the strip beside the notch.
    d.rounded_rectangle(box(x0 - 2, y0 - 2, x0 + lid_w + 2, y0 + lid_h + 8), radius=24 * s, fill=(74, 84, 95))
    d.rounded_rectangle(box(x0, y0, x0 + lid_w, y0 + lid_h + 8), radius=22 * s, fill=(4, 6, 8))
    px, py = x0 + BEZEL, y0 + BEZEL
    d.rounded_rectangle(box(px, py, px + cw, py + bar + 14), radius=11 * s, fill=(24, 30, 36))
    d.rectangle(box(px, py + bar, px + cw, py + bar + 14), fill=INK)
    nw = round(cw * 0.115)
    nx = px + (cw - nw) // 2
    d.rounded_rectangle(box(nx, py - 8, nx + nw, py + bar - 3), radius=8 * s, fill=(4, 6, 8))
    cy, r = py + (bar - 3) / 2 - 1, 2.6
    d.ellipse(box(px + cw / 2 - r, cy - r, px + cw / 2 + r, cy + r), fill=(38, 52, 66))

    # Base: seen from the front edge, lit from above, with the finger recess in the middle.
    bx0, bx1, by0 = pad, w - pad, y0 + lid_h
    grad = Image.new("RGBA", (1, base_h * s))
    for i in range(base_h * s):
        k = i / (base_h * s)
        top, bottom = (92, 103, 115), (34, 41, 48)
        grad.putpixel((0, i), tuple(int(a + (b - a) * k**0.7) for a, b in zip(top, bottom)) + (255,))
    base_img = grad.resize(((bx1 - bx0) * s, base_h * s))
    mask = Image.new("L", base_img.size, 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle((0, -base_h * s, mask.width - 1, mask.height - 1), radius=int(base_h * 0.75) * s, fill=255)
    big.paste(base_img, (bx0 * s, by0 * s), mask)
    d.rectangle(box(bx0, by0, bx1, by0 + 2), fill=(126, 138, 151))
    rw = round(cw * 0.15)
    rx = (w - rw) // 2
    d.rounded_rectangle(box(rx, by0 - 8, rx + rw, by0 + round(base_h * 0.36)), radius=7 * s, fill=(44, 52, 60), corners=(False, False, True, True))
    d.rectangle(box(x0 + 20, by0 - 3, x0 + lid_w - 20, by0), fill=(4, 6, 8))
    shadow.alpha_composite(big.resize((w, h), Image.Resampling.LANCZOS))
    return shadow, (px, py + bar), (ch, bar, lid_h)


@lru_cache(maxsize=None)
def screen_mask(w: int, h: int) -> Image.Image:
    """Square at the top (it meets the notch strip), rounded at the bottom like the display."""
    mask = Image.new("L", (w * 3, h * 3), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, -60, w * 3 - 1, h * 3 - 1), radius=33, fill=255)
    return mask.resize((w, h), Image.Resampling.LANCZOS)


@lru_cache(maxsize=None)
def pointer() -> Image.Image:
    """Arrow cursor with its tip at (12, 8), drawn at twice its on-screen size."""
    s = 4
    img = Image.new("RGBA", (92 * s, 112 * s), (0, 0, 0, 0))
    tip = [(12, 8), (12, 78), (28, 63), (39, 90), (52, 84), (41, 58), (63, 57)]
    pts = [(x * s, y * s) for x, y in tip]
    shade = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(shade).polygon([(x + 3 * s, y + 6 * s) for x, y in pts], fill=(0, 0, 0, 170))
    img.alpha_composite(shade.filter(ImageFilter.GaussianBlur(4 * s)))
    d = ImageDraw.Draw(img)
    d.line(pts + pts[:2], fill=INK, width=7 * s, joint="curve")
    d.polygon(pts, fill=(248, 250, 252))
    return img.resize((92, 112), Image.Resampling.LANCZOS)


# ---------- shots: one screen, one push-in, then the cursor leads the highlight around it ----------

PUSH_AT, PUSH_DUR = 0.25, 1.0  # the cursor sets off first, then the camera follows
RING_DUR = 0.6
CURSOR_DUR = 0.75
CROSSFADE = 0.3


@dataclass(frozen=True)
class Shot:
    start: float
    name: str
    view: tuple  # (x, y, width) of the picture once pushed in; the height follows the 16:10 screen
    rings: tuple  # ((time, rect), ...): the highlight eases to each rect from its time
    cursor: tuple  # ((time, (x, y), clicks), ...): the pointer eases to each point from its time
    swap: tuple | None = None  # (time, screenshot): the screen's own state change after a click


def track(points, t, dur):
    """Value at t of a track that starts at its first point and eases to each later one."""
    cur = points[0][1]
    for at, value in points[1:]:
        k = ease_in_out((t - at) / dur)
        cur = tuple(a + (b - a) * k for a, b in zip(cur, value))
    return cur


def push(shot: Shot, t: float) -> float:
    return ease_in_out((t - shot.start - PUSH_AT) / PUSH_DUR)


def window(shot: Shot, t: float) -> tuple[float, float, float]:
    u = push(shot, t)
    vx, vy, vw = shot.view
    return vx * u, vy * u, SW + (vw - SW) * u


def picture(shot: Shot, t: float, cw: int, ch: int) -> Image.Image:
    """The screen at time t with dim and ring, all through the same window transform."""
    x0, y0, vw = window(shot, t)
    scale = vw / cw
    src = screenshot(shot.name)
    if shot.swap and t > shot.swap[0]:
        src = Image.blend(src, screenshot(shot.swap[1]), clamp((t - shot.swap[0]) / 0.16))
    pic = src.transform((cw, ch), Image.Transform.AFFINE, (scale, 0, x0, 0, scale, y0), Image.Resampling.BICUBIC)
    u = push(shot, t)
    if u <= 0:
        return pic
    # Overlay drawn at 2x so the ring glides in half-pixel steps with the picture.
    rx0, ry0, rx1, ry1 = track(shot.rings, t, RING_DUR)
    r = [2 * v for v in ((rx0 - x0) / scale, (ry0 - y0) / scale, (rx1 - x0) / scale, (ry1 - y0) / scale)]
    hole = Image.new("L", (cw * 2, ch * 2), int(100 * u))
    ImageDraw.Draw(hole).rounded_rectangle(r, radius=24, fill=0)
    ring = Image.new("L", (cw * 2, ch * 2), 0)
    ImageDraw.Draw(ring).rounded_rectangle((r[0] - 6, r[1] - 6, r[2] + 6, r[3] + 6), radius=30, outline=int(255 * u), width=7)
    pic.paste((0, 0, 0), (0, 0), hole.reduce(2))
    pic.paste(MINT, (0, 0), ring.reduce(2))
    return pic


def cursor_tracks(seq, cw):
    """Per shot, its cursor points starting from wherever the pointer was on the display."""
    out, on_screen = [], (cw * 0.52, cw * 0.56)
    for i, s in enumerate(seq):
        x0, y0, vw = window(s, s.start)
        origin = (x0 + on_screen[0] * vw / cw, y0 + on_screen[1] * vw / cw)
        pts = ((s.start, origin),) + tuple((at, p) for at, p, _ in s.cursor)
        out.append(pts)
        if i + 1 < len(seq):
            end = seq[i + 1].start
            x, y = track(pts, end, CURSOR_DUR)
            x0, y0, vw = window(s, end)
            on_screen = ((x - x0) * cw / vw, (y - y0) * cw / vw)
    return out


def draw_cursor(pic, shot, points, t, cw):
    x0, y0, vw = window(shot, t)
    sx, sy = track(points, t, CURSOR_DUR)
    x, y = (sx - x0) * cw / vw, (sy - y0) * cw / vw
    press = 0.0
    for at, _, clicks in shot.cursor:
        age = t - at - CURSOR_DUR
        if clicks and 0 <= age < 0.5:
            press = max(press, math.sin(math.pi * clamp(age / 0.22)))
            p, r = age / 0.5, 8 + 30 * ease_out(age / 0.5)
            wave = Image.new("RGBA", (96 * 2, 96 * 2), (0, 0, 0, 0))
            ImageDraw.Draw(wave).ellipse((96 - 2 * r, 96 - 2 * r, 96 + 2 * r, 96 + 2 * r), fill=MINT + (int(70 * (1 - p)),), outline=MINT + (int(230 * (1 - p)),), width=6)
            pic.paste(MINT, (int(x) - 48, int(y) - 48), wave.reduce(2).getchannel("A"))
    # Fractional placement keeps the slow ends of each move smooth.
    z = 2 * (1 + 0.14 * press)
    left, top = math.floor(x) - 10, math.floor(y) - 8
    ox, oy = x - left, y - top
    arrow = pointer().transform((64, 72), Image.Transform.AFFINE, (z, 0, 12 - ox * z, 0, z, 8 - oy * z), Image.Resampling.BICUBIC)
    pic.paste(arrow.convert("RGB"), (left, top), arrow.getchannel("A"))


def screen_scene(frame, seq, t, x, y, cw):
    """Draw the laptop with its lid's top-left corner at (x, y) and play seq on it."""
    body, (px, py), (ch, _, _) = laptop(cw)
    i = max(k for k, s in enumerate(seq) if k == 0 or t >= s.start)
    pic = picture(seq[i], t, cw, ch)
    if i > 0 and t < seq[i].start + CROSSFADE:
        before = picture(seq[i - 1], seq[i].start, cw, ch)
        pic = Image.blend(before, pic, ease_in_out((t - seq[i].start) / CROSSFADE))
    draw_cursor(pic, seq[i], cursor_tracks(seq, cw)[i], t, cw)
    full = body.copy()
    full.paste(pic, (px, py), screen_mask(cw, ch))
    k = ease_out(t / 0.5)
    place(frame, full, x - (px - BEZEL), y - 40, k, (1 - k) * 40)


# ---------- glyphs (vector, drawn once) ----------


@lru_cache(maxsize=None)
def glyph(kind: str, size: int = 96) -> Image.Image:
    s = 4
    img = Image.new("RGBA", (size * s, size * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    u = size * s / 24
    lw = int(2 * u)
    if kind == "key":
        d.ellipse((2 * u, 7 * u, 12 * u, 17 * u), outline=MINT, width=lw)
        d.line([(12 * u, 12 * u), (22 * u, 12 * u)], fill=MINT, width=lw)
        d.line([(18 * u, 12 * u), (18 * u, 16 * u)], fill=MINT, width=lw)
        d.line([(21 * u, 12 * u), (21 * u, 15 * u)], fill=MINT, width=lw)
    elif kind == "home":
        d.rounded_rectangle((3 * u, 4 * u, 21 * u, 16 * u), radius=2 * u, outline=MINT, width=lw)
        d.line([(9 * u, 20 * u), (15 * u, 20 * u)], fill=MINT, width=lw)
        d.line([(12 * u, 16 * u), (12 * u, 20 * u)], fill=MINT, width=lw)
    elif kind == "click":
        d.polygon([(6 * u, 4 * u), (6 * u, 19 * u), (10 * u, 15.5 * u), (13 * u, 21 * u), (15.5 * u, 20 * u), (12.5 * u, 14.5 * u), (18 * u, 14 * u)], outline=MINT, width=lw)
    elif kind == "spark":
        for cx, cy, r in ((11, 12, 8), (19, 5, 3.2)):
            pts = []
            for k in range(8):
                ang = k * math.pi / 4
                rr = r if k % 2 == 0 else r * 0.28
                pts.append((cx * u + rr * u * math.cos(ang), cy * u + rr * u * math.sin(ang)))
            d.polygon(pts, fill=MINT)
    elif kind == "news":
        d.rounded_rectangle((3 * u, 4 * u, 21 * u, 20 * u), radius=2 * u, outline=MINT, width=lw)
        for yy, x1 in ((9, 18), (13, 18), (17, 13)):
            d.line([(7 * u, yy * u), (x1 * u, yy * u)], fill=MINT, width=lw)
    return img.resize((size, size), Image.Resampling.LANCZOS)


# ---------- background ----------


@lru_cache(maxsize=1)
def backdrop() -> Image.Image:
    """Grid larger than the frame so it can drift; mint glow bottom right, coral faint top left.

    PIL's radial gradient is 180 at the middle of each edge (255 only in the corners), so the glow
    fades to nothing at 180; otherwise its square outline shows.
    """
    gw, gh = W + 80, H + 80
    bg = Image.new("RGB", (gw, gh), INK)
    d = ImageDraw.Draw(bg)
    for x in range(0, gw, 48):
        d.line((x, 0, x, gh), fill=(22, 28, 34))
    for y in range(0, gh, 48):
        d.line((0, y, gw, y), fill=(22, 28, 34))
    for colour, (px, py), size, strength in ((MINT, (gw - 900, gh - 800), 1700, 0.12), (CORAL, (-700, -800), 1500, 0.05)):
        glow = Image.radial_gradient("L").resize((size, size)).point(lambda v, s=strength: int(max(0, 180 - v) * 255 / 180 * s))
        mask = Image.new("L", (gw, gh), 0)
        mask.paste(glow, (px, py))
        bg = Image.composite(Image.new("RGB", (gw, gh), colour), bg, mask)
    return bg


@lru_cache(maxsize=1)
def vignette() -> Image.Image:
    g = Image.radial_gradient("L").resize((W, int(W * 0.75))).crop((0, (int(W * 0.75) - H) // 2, W, (int(W * 0.75) - H) // 2 + H))
    alpha = g.point(lambda v: int(max(0, v - 120) * 0.9))
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    layer.putalpha(alpha)
    return layer


def base(gt: float) -> Image.Image:
    off = (gt * 9) % 48  # slow diagonal drift keeps still scenes alive
    return backdrop().crop((int(off), int(off), int(off) + W, int(off) + H)).convert("RGBA")


def bug(frame, t):
    """Small brand bug, top left, on the body scenes."""
    k = ease_out(t / 0.4)
    place(frame, mark(46, 1.0), M, 56, k)
    place(frame, text_sprite("Unstoppable Poly", "bold", 28, TEXT), M + 62, 63, k)


# ---------- scenes (t is seconds into the scene; mk = phrase marks, scene-relative) ----------


def s_hook(f, t, mk, dur):
    size = 210
    f.alpha_composite(mark(size, t / 0.9), ((W - size) // 2, 170))
    a = text_sprite("Prediction markets.", "bold", 128, TEXT, max_w=1800)
    centred(f, a, 470, t, mk["Prediction markets"] - 0.05, rise=40)
    b = text_sprite("From anywhere.", "bold", 128, MINT, max_w=1800)
    centred(f, b, 630, t, mk["From anywhere"] - 0.05, rise=40)


def s_intro(f, t, mk, dur):
    x = M
    size = 120
    k = ease_out((t - mk["Unstoppable Poly"] + 0.25) / 0.5)
    place(f, mark(size, 1.0), x, 250, k, (1 - k) * 30)
    name = text_sprite("Unstoppable Poly", "bold", 88, TEXT, max_w=900)
    reveal(f, name, x, 400, t, mk["Unstoppable Poly"] - 0.1)
    sub = text_sprite("A Polymarket trading terminal you run yourself.", "medium", 44, MUTED, max_w=680)
    reveal(f, sub, x, 540, t, mk["a Polymarket trading terminal"] - 0.1)
    term = pill("$ npm start  →  127.0.0.1:3737", "mono", 30, MINT, PANEL, EDGE)
    reveal(f, term, x, 700, t, mk["a Polymarket trading terminal"] + 0.9)
    screen_scene(f, [
        Shot(0.0, "home", (4, 86, 970), ((0, (18, 172, 960, 441)),), ((0.2, (730, 330), False),)),
    ], t - 0.3, 960, 230, 830)


def s_unstoppable(f, t, mk, dur):
    bug(f, t)
    kicker(f, "UNSTOPPABLE BY DESIGN", M, 190, t)
    y = 260
    for label, key in (("Hosted service", "No hosted service"), ("Tracking", "No tracking"), ("Geo-blocking", "no geo-blocking")):
        at = mk[key]
        s = text_sprite(label, "bold", 92, TEXT, max_w=1000)
        # As "No ..." is spoken the word fades back and a soft grey line is drawn through it.
        p = ease_in_out((t - at - 0.2) / 0.45)
        k = ease_out((t - at + 0.15) / 0.45)
        rise = (1 - k) * 30
        place(f, s, M, y, k * (1 - p), rise)
        place(f, text_sprite(label, "bold", 92, FAINT, max_w=1000), M, y, k * p, rise)
        if p > 0:
            mid = y + int(92 * 0.62)
            strike = Image.new("RGBA", (s.width + 28, 6), (0, 0, 0, 0))
            ImageDraw.Draw(strike).rounded_rectangle((0, 0, max(6, strike.width * p) - 1, 5), radius=3, fill=MUTED)
            place(f, strike, M - 14, mid - 3, 1.0)
        y += 140
    line = text_sprite("Polymarket's order book decides by IP.", "medium", 44, MINT, max_w=900)
    reveal(f, line, M, y + 40, t, mk["Polymarket's order book"] - 0.1)
    # The brand mark: a wall the price line breaks through, drawn across the scene.
    size = 470
    f.alpha_composite(mark(size, clamp(t / (mk["Polymarket's order book"] + 0.6))), (W - M - size - 40, 300))


def s_access(f, t, mk, dur):
    bug(f, t)
    col2 = 1010
    kicker(f, "WEBSITE BLOCKED, API OPEN", M, 190, t)
    reveal(f, text_sprite("Works out of the box", "bold", 72, TEXT, max_w=820), M, 240, t, 0.1)
    reveal(f, text_sprite("Run it locally where only the website is blocked.", "medium", 34, MUTED, max_w=800), M, 345, t, 0.6)
    chips = [("IE", "Ireland"), ("JP", "Japan"), ("NL", "Netherlands"), ("KR", "South Korea")]
    keys = ["Ireland", "Japan", "the Netherlands", "South Korea"]
    for i, ((code, name), key) in enumerate(zip(chips, keys)):
        c = chip(code, name)
        reveal(f, c, M + (i % 2) * 400, 450 + (i // 2) * 120, t, mk[key] - 0.15)
    ok = pill("It just works", "bold", 32, MINT, (20, 48, 40))
    reveal(f, ok, M, 715, t, mk["it just works"] - 0.1)

    # Right column: always-on VPS options, on "Need it running 24/7?"
    a = mk["Need it running"] - 0.1
    kicker(f, "ALWAYS ON", col2, 190, t, a)
    reveal(f, text_sprite("A small server, 24/7", "bold", 72, TEXT, max_w=820), col2, 240, t, a + 0.1)
    reveal(f, text_sprite("In an API-open region. Prices checked 2026-12-22.", "medium", 34, MUTED, max_w=800), col2, 345, t, a + 0.4)
    rows = [("Oracle Always Free", "$0"), ("Vultr, IPv4", "$3.50"), ("AWS Lightsail, Ireland", "$5")]
    for i, (label, price) in enumerate(rows):
        r = price_row(label, price)
        reveal(f, r, col2, 450 + i * 112, t, a + 1.6 + 0.9 * i)


@lru_cache(maxsize=None)
def chip(code: str, name: str) -> Image.Image:
    w, h = 370, 92
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius=18, fill=PANEL, outline=EDGE, width=2)
    d.rounded_rectangle((16, 16, 96, h - 17), radius=10, fill=(20, 48, 40))
    cf = font("monobold", 30)
    d.text((56 - cf.getlength(code) / 2, 27), code, font=cf, fill=MINT)
    d.text((118, 24), name, font=font("bold", 38), fill=TEXT)
    return img


@lru_cache(maxsize=None)
def price_row(label: str, price: str) -> Image.Image:
    w, h = 780, 96
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius=18, fill=PANEL, outline=EDGE, width=2)
    d.text((30, 26), label, font=font("medium", 38), fill=TEXT)
    pf, uf = font("monobold", 44), font("mono", 26)
    unit = "/mo"
    px = w - 30 - uf.getlength(unit) - 8 - pf.getlength(price)
    d.text((px, 22), price, font=pf, fill=MINT)
    d.text((w - 30 - uf.getlength(unit), 40), unit, font=uf, fill=MUTED)
    return img


def feature_list(f, t, items, x, y, size=46, gap=88):
    for label, at in items:
        reveal(f, tick_item(label, size), x, y, t, at - 0.12, rise=20)
        y += gap


def s_trade(f, t, mk, dur):
    bug(f, t)
    kicker(f, "EVERYTHING YOU NEED TO TRADE", M, 190, t)
    reveal(f, text_sprite("The full trading flow", "bold", 54, TEXT, max_w=620), M, 240, t, 0.1)
    feature_list(f, t, [
        ("Live markets and search", mk["Search live markets"]),
        ("Charts", mk["Read the charts"]),
        ("Live order book", mk["Watch the live order book"]),
        ("Limit and market orders", mk["Place limit and market orders"]),
        ("Portfolio", mk["Track your portfolio"]),
        ("Deposit and withdraw", mk["Deposit and withdraw"]),
    ], M, 360, size=42, gap=82)
    # Rects measured on the 1280x800 captures. Chart, book and ticket are one screen, so one shot.
    chart, book, ticket = mk["Read the charts"], mk["Watch the live order book"], mk["Place limit and market orders"]
    folio, funds = mk["Track your portfolio"], mk["Deposit and withdraw"]
    limit_click = ticket + 0.8 + CURSOR_DUR
    deposit_click = funds - 0.5 + CURSOR_DUR
    screen_scene(f, [
        Shot(0.0, "search", (420, 0, 800), ((0, (590, 9, 963, 420)),), ((0.2, (800, 30), False), (mk["Search live markets"], (850, 122), False))),
        Shot(chart - 0.5, "event", (276, 176, 998),
             ((0, (292, 238, 928, 552)), (book - 0.15, (292, 564, 634, 796)), (ticket - 0.15, (940, 238, 1260, 796))),
             ((chart - 0.45, (640, 420), False), (book - 0.4, (408, 672), False), (ticket - 0.4, (993, 399), False), (ticket + 0.8, (1048, 399), True)),
             (limit_click + 0.08, "ticket-limit")),
        Shot(folio - 0.5, "portfolio", (8, 5, 1264),
             ((0, (18, 172, 948, 288)), (funds - 0.25, (1108, 120, 1266, 160))),
             ((folio - 0.45, (580, 192), False), (funds - 0.5, (1166, 148), True))),
        Shot(deposit_click + 0.25, "deposit", (160, 98, 960), ((0, (356, 120, 924, 680)),), ((deposit_click + 0.5, (650, 366), False),)),
    ], t, 778, 185, 1000)


def s_pro(f, t, mk, dur):
    bug(f, t)
    kicker(f, "PLUS PRO TOOLS", M, 190, t)
    reveal(f, text_sprite("Built in, run by the app", "bold", 54, TEXT, max_w=620), M, 240, t, 0.1)
    feature_list(f, t, [
        ("TWAP", mk["TWAP orders"]),
        ("Take-profit and stop-loss", mk["Take-profit"]),
        ("Price alerts", mk["Price alerts"]),
        ("CSV export", mk["And CSV export"]),
    ], M, 360, size=42, gap=82)
    tpsl, alerts, csv = mk["Take-profit"], mk["Price alerts"], mk["And CSV export"]
    screen_scene(f, [
        # TWAP form and the TP / SL tab share the ticket's Pro panel, so the highlight moves between them.
        Shot(0.0, "automate-twap", (476, 292, 800),
             ((0, (948, 422, 1252, 728)), (tpsl - 0.15, (951, 424, 1105, 476))),
             ((0.2, (1196, 460), False), (tpsl - 0.4, (1054, 460), False))),
        Shot(alerts - 0.5, "alerts", (6, 88, 984), ((0, (18, 246, 978, 514)),), ((alerts - 0.45, (790, 372), False),)),
        Shot(csv - 0.5, "portfolio", (476, 92, 800), ((0, (1082, 306, 1252, 343)),), ((csv - 0.45, (1168, 334), False),)),
    ], t, 778, 185, 1000)


@lru_cache(maxsize=None)
def soon_card(icon: str, title: str, body: str) -> Image.Image:
    w, h = 800, 330
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius=26, fill=PANEL, outline=EDGE, width=2)
    img.alpha_composite(glyph(icon, 84), (44, 44))
    img.alpha_composite(text_sprite(title, "bold", 52, TEXT, max_w=w - 90), (44, 150))
    img.alpha_composite(text_sprite(body, "medium", 32, MUTED, max_w=w - 90), (44, 225))
    return img


def s_soon(f, t, mk, dur):
    bug(f, t)
    tag = pill("COMING SOON", "monobold", 28, INK, MINT)
    centred(f, tag, 180, t, 0.0)
    head = text_sprite("Make better predictions", "bold", 80, TEXT, max_w=1600)
    centred(f, head, 270, t, 0.15)
    cards = [
        (soon_card("spark", "AI market analysis", "AI-assisted analysis of a market."), mk["AI market analysis"]),
        (soon_card("news", "Live news and data", "News and data for a market, in one place."), mk["live news"]),
    ]
    for i, (c, at) in enumerate(cards):
        x = (W - 2 * c.width - 60) // 2 + i * (c.width + 60)
        k = reveal(f, c, x, 430, t, at - 0.15, dur=0.55, rise=50)
        # A mint sweep along the top edge as each card lands.
        p = ease_in_out((t - at) / 0.9)
        if 0 < p < 1:
            d = ImageDraw.Draw(f)
            sx = x + 26 + (c.width - 52) * p
            d.line([(max(x + 26, sx - 160), 431), (sx, 431)], fill=MINT + (int(230 * k),), width=4)
    note = text_sprite("On the roadmap. Neither exists yet; scope and timing may change.", "regular", 28, FAINT, max_w=1600)
    centred(f, note, 810, t, mk["to help you"])


@lru_cache(maxsize=None)
def tile(icon: str, title: str, body: str, mono: bool = False) -> Image.Image:
    w, h = 560, 400
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius=26, fill=PANEL, outline=EDGE, width=2)
    img.alpha_composite(glyph(icon, 92), (44, 44))
    head = text_sprite(title, "monobold" if mono else "bold", 44, MINT if mono else TEXT, max_w=w - 80)
    img.alpha_composite(head, (44, 170))
    img.alpha_composite(text_sprite(body, "medium", 32, MUTED, max_w=w - 80), (44, 170 + head.height + 10))
    return img


def s_keys(f, t, mk, dur):
    bug(f, t)
    head = text_sprite("Your keys. Your machine. Your click.", "bold", 72, TEXT, max_w=1700)
    centred(f, head, 190, t, 0.0)
    tiles = [
        (tile("key", "Keys stay with you", "Browser wallet, or a key only the local server reads."), mk["Your keys"]),
        (tile("home", "127.0.0.1", "Listens on your own machine only.", mono=True), mk["It only listens"]),
        (tile("click", "Your click, every order", "Nothing trades without your confirmation."), mk["every order"]),
    ]
    total = 3 * 560 + 2 * 40
    for i, (tl, at) in enumerate(tiles):
        reveal(f, tl, (W - total) // 2 + i * 600, 360, t, at - 0.15, dur=0.5, rise=50)


def s_close(f, t, mk, dur):
    size = 170
    k = ease_out(t / 0.5)
    place(f, mark(size, 1.0), (W - size) // 2, 130, k, (1 - k) * 20)
    name = text_sprite("Unstoppable Poly", "bold", 120, TEXT, max_w=1800)
    centred(f, name, 330, t, mk["Unstoppable Poly"] - 0.15)
    sub = text_sprite("Open source  ·  MIT licensed  ·  Self-hosted", "medium", 44, MUTED, max_w=1800)
    centred(f, sub, 490, t, mk["Open source"] - 0.1)
    url = pill(REPO_URL, "monobold", 40, INK, MINT, pad=40)
    k2 = centred(f, url, 600, t, mk["GitHub"] - 0.1)
    if k2 > 0.99:  # soft pulse ring on the call to action
        p = ((t - mk["GitHub"] - 0.4) % 1.8) / 1.8
        ring = Image.new("RGBA", (url.width + 60, url.height + 60), (0, 0, 0, 0))
        g = int(30 * p)
        ImageDraw.Draw(ring).rounded_rectangle((30 - g, 30 - g, url.width + 29 + g, url.height + 29 + g), radius=url.height // 2 + g, outline=MINT + (int(140 * (1 - p)),), width=3)
        place(f, ring, (W - url.width) // 2 - 30, 570, 1.0)
    fine = [
        "Independent; not affiliated with or endorsed by Polymarket. Trades real money: use at your own risk.",
        "VPN, proxy or VPS use is your call: check Polymarket's terms. Not for sanctioned jurisdictions.",
    ]
    for i, line in enumerate(fine):
        centred(f, text_sprite(line, "regular", 26, FAINT, max_w=1800), 940 + i * 36, t, 0.6)


def social_preview() -> Image.Image:
    """Closing slide as a 1280x640 still: no fine print, centred on what is visible, not on text boxes."""
    h = W // 2
    top = (H - h) // 2
    frame = base(0)
    frame.alpha_composite(vignette())
    frame = frame.crop((0, top, W, top + h))

    def visible(img: Image.Image) -> Image.Image:
        return img.crop(img.getchannel("A").getbbox())

    # The mark's outermost ring is background-coloured, so trim it before measuring.
    tile, rim = mark(170, 1.0), 5
    label = visible(text_sprite(REPO_URL, "monobold", 40, INK, max_w=1800))
    url = pill(REPO_URL, "monobold", 40, MINT, MINT, pad=40).copy()  # mint on mint: the empty pill
    url.alpha_composite(label, ((url.width - label.width) // 2, (url.height - label.height) // 2))
    parts = [
        tile.crop((rim, rim, tile.width - rim, tile.height - rim)),
        text_sprite("Unstoppable Poly", "bold", 120, TEXT, max_w=1800),
        text_sprite("Open source  ·  MIT licensed  ·  Self-hosted", "medium", 44, MUTED, max_w=1800),
        url,
    ]
    parts = [visible(p) for p in parts]
    gap = 52
    y = (h - sum(p.height for p in parts) - gap * (len(parts) - 1)) // 2
    for p in parts:
        frame.alpha_composite(p, ((W - p.width) // 2, y))
        y += p.height + gap
    return frame.convert("RGB").resize((1280, 640), Image.Resampling.LANCZOS)


SCENES = {
    "v01-hook": (s_hook, False),
    "v02-intro": (s_intro, False),
    "v03-unstoppable": (s_unstoppable, True),
    "v04-access": (s_access, True),
    "v05-trade": (s_trade, True),
    "v06-pro": (s_pro, True),
    "v07-soon": (s_soon, True),
    "v08-keys": (s_keys, True),
    "v09-close": (s_close, False),
}


# ---------- captions ----------


@lru_cache(maxsize=None)
def caption_sprite(text: str) -> Image.Image:
    body = text_sprite(text, "medium", 40, TEXT, max_w=1500)
    pad_x, pad_y = 30, 14
    img = Image.new("RGBA", (body.width + 2 * pad_x, body.height + 2 * pad_y - 10), (0, 0, 0, 0))
    ImageDraw.Draw(img).rounded_rectangle((0, 0, img.width - 1, img.height - 1), radius=16, fill=(5, 7, 9, 205))
    img.alpha_composite(body, (pad_x, pad_y))
    return img


def captions(frame, gt, cues):
    for c in cues:
        if c["start"] - 0.05 <= gt <= c["end"]:
            s = caption_sprite(c["text"])
            a = min(ease_out((gt - c["start"] + 0.05) / 0.12), ease_out((c["end"] - gt) / 0.12))
            place(frame, s, (W - s.width) // 2, H - 70 - s.height, a)
            return


# ---------- frame + encode ----------


def render_frame(timeline, scene, gt):
    t = gt - scene["start"]
    mk = {k: v - scene["start"] for k, v in scene["marks"].items()}
    draw, with_captions = SCENES[scene["id"]]
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw(layer, t, mk, scene["duration"])
    first = scene is timeline["scenes"][0]
    last = scene is timeline["scenes"][-1]
    fade = min(1.0 if first else ease_out(t / 0.18), 1.0 if last else ease_out((scene["duration"] - t) / 0.14))
    if last:
        fade = min(fade, ease_out((scene["duration"] - t) / 0.8))
    frame = base(gt)
    frame.alpha_composite(vignette())  # under the content, so it never greys text near the edges
    place(frame, layer, 0, 0, fade)
    if with_captions:
        captions(frame, gt, timeline["captions"])
    return frame.convert("RGB")


def scene_at(timeline, gt):
    for s in timeline["scenes"]:
        if gt < s["start"] + s["duration"]:
            return s
    return timeline["scenes"][-1]


TIMELINE: dict = {}


def load_timeline() -> None:
    TIMELINE.update(json.loads((OUT / "timeline.json").read_text()))


def frame_at(gt: float) -> Image.Image:
    return render_frame(TIMELINE, scene_at(TIMELINE, gt), gt)


def frame_bytes(n: int) -> bytes:
    return frame_at(n / FPS).tobytes()


def main() -> int:
    load_timeline()
    timeline = TIMELINE
    if "--hero" in sys.argv:
        hook = timeline["scenes"][0]
        hero = ROOT / "brand" / "readme-hero.png"
        frame_at(hook["start"] + hook["duration"] - 0.4).save(hero, optimize=True)  # fully drawn, before the fade
        print(hero)
        return 0
    if "--social" in sys.argv:
        out = ROOT / "brand" / "social-preview.png"
        social_preview().save(out, optimize=True)
        print(out)
        return 0
    if "--stills" in sys.argv:
        picks = []
        for s in timeline["scenes"]:
            marks = sorted(s["marks"].values())
            picks.append(s["start"] + s["duration"] - 0.4)
            if len(marks) > 2:
                picks.append(marks[len(marks) // 2] + 0.5)
        tw, th = 640, 360
        cols = 4
        sheet = Image.new("RGB", (cols * tw, math.ceil(len(picks) / cols) * th), INK)
        for i, gt in enumerate(sorted(picks)):
            sheet.paste(render_frame(timeline, scene_at(timeline, gt), gt).resize((tw, th), Image.Resampling.LANCZOS), ((i % cols) * tw, (i // cols) * th))
        sheet.save(OUT / "stills-16x9.png")
        print(OUT / "stills-16x9.png", len(picks), "frames")
        return 0

    total = timeline["total"]
    frames = round(total * FPS)
    out = OUT / "usp-promo-16x9.mp4"
    cmd = [
        "ffmpeg", "-loglevel", "error", "-y",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-i", str(OUT / "mix.wav"),
        "-map", "0:v", "-map", "1:a",
        "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-profile:v", "high",
        "-af", "loudnorm=I=-14:TP=-1.0:LRA=9", "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
        "-t", f"{frames / FPS:.3f}", "-movflags", "+faststart", str(out),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    # Frames are independent: render them on half the cores, in batches so memory stays bounded.
    with Pool(max(1, (os.cpu_count() or 2) // 2), initializer=load_timeline) as pool:
        for first in range(0, frames, 64):
            for raw in pool.map(frame_bytes, range(first, min(first + 64, frames)), chunksize=4):
                proc.stdin.write(raw)
    proc.stdin.close()
    code = proc.wait()
    if code != 0:
        print(f"ffmpeg failed with exit code {code}", file=sys.stderr)
        return 1
    print(f"{out} frames={frames} seconds={frames / FPS:.2f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
