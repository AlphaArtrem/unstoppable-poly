"""Render the narrated 16:9 promo (1920x1080, 30 fps) from out/timeline.json and out/mix.wav.

Pipeline (repo root; the Kokoro venv has Pillow, numpy, scipy, soundfile):
  PY=~/.cache/usp-video/venv/bin/python
  $PY -I brand/video/voice.py      # narration.json -> out/voice/*.wav
  python3 -I brand/video/timeline.py  # voice -> beat-snapped scenes, phrase marks, captions
  $PY -I brand/video/score.py      # music bed + SFX + ducked voice -> out/mix.wav
  $PY -I brand/video/promo.py      # frames + mix -> out/usp-promo-16x9.mp4 (-14 LUFS)
  $PY -I brand/video/promo.py --stills   # contact sheet only

Every visual beat is keyed to a phrase mark, so on-screen items appear as the word is spoken.
Each screenshot shot is one eased push-in toward its focus rect (picture, dim and ring share one
transform), then holds. Claims: claims.md (C1-C19).
"""

from __future__ import annotations

import json
import math
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw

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


@lru_cache(maxsize=None)
def card_mask(w: int, h: int, r: int = 22) -> Image.Image:
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=r, fill=255)
    return mask


def shot(name: str, focus, u: float, cw: int, ch: int) -> Image.Image:
    """Screenshot pushed in toward focus by eased progress u, with dim and ring on one transform."""
    src = screenshot(name)
    sw, sh = src.size
    fx0, fy0, fx1, fy1 = focus
    z_end = clamp(min(sw / ((fx1 - fx0) * 1.25), sh / ((fy1 - fy0) * 1.25)), 1.0, 2.2)
    z = 1 + (z_end - 1) * u
    vw, vh = sw / z, sh / z
    cx = sw / 2 + ((fx0 + fx1) / 2 - sw / 2) * u
    cy = sh / 2 + ((fy0 + fy1) / 2 - sh / 2) * u
    x0 = clamp(cx - vw / 2, 0, sw - vw)
    y0 = clamp(cy - vh / 2, 0, sh - vh)
    scale = vw / cw
    pic = src.transform((cw, ch), Image.Transform.AFFINE, (scale, 0, x0, 0, scale, y0), Image.Resampling.BICUBIC).convert("RGBA")
    rx0, ry0, rx1, ry1 = ((fx0 - x0) / scale, (fy0 - y0) / scale, (fx1 - x0) / scale, (fy1 - y0) / scale)
    dim = Image.new("RGBA", (cw, ch), (0, 0, 0, int(130 * u)))
    ImageDraw.Draw(dim).rounded_rectangle((rx0, ry0, rx1, ry1), radius=14, fill=(0, 0, 0, 0))
    pic.alpha_composite(dim)
    ImageDraw.Draw(pic).rounded_rectangle((rx0 - 3, ry0 - 3, rx1 + 3, ry1 + 3), radius=16, outline=MINT + (int(255 * u),), width=4)
    pic.putalpha(card_mask(cw, ch))
    return pic


def shot_sequence(frame, seq, t, box, dur):
    """seq: [(start, name, focus)], cut on phrase marks; each shot pushes in over ~1.6 s then holds."""
    x, y, cw, ch = box
    card_in = ease_out(t / 0.5)
    border = Image.new("RGBA", (cw + 6, ch + 6), (0, 0, 0, 0))
    ImageDraw.Draw(border).rounded_rectangle((0, 0, cw + 5, ch + 5), radius=25, outline=EDGE, width=3)
    place(frame, border, x - 3, y - 3, card_in, (1 - card_in) * 40)
    for i, (start, name, focus) in enumerate(seq):
        end = seq[i + 1][0] if i + 1 < len(seq) else dur
        if not (start - 0.001 <= t < end + 0.15):
            continue
        span = min(1.8, max(0.8, (end - start) * 0.8))
        u = ease_in_out((t - start - 0.1) / span)
        pic = shot(name, focus, u, cw, ch)
        a = card_in if i == 0 else ease_out((t - start) / 0.16)
        if t > end:  # brief overlap so the next shot crossfades over this one
            a = 1.0
        place(frame, pic, x, y, a, (1 - card_in) * 40 if i == 0 else 0)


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
    """Grid larger than the frame so it can drift; mint glow bottom right, coral faint top left."""
    gw, gh = W + 80, H + 80
    bg = Image.new("RGB", (gw, gh), INK)
    d = ImageDraw.Draw(bg)
    for x in range(0, gw, 48):
        d.line((x, 0, x, gh), fill=(22, 28, 34))
    for y in range(0, gh, 48):
        d.line((0, y, gw, y), fill=(22, 28, 34))
    for colour, (px, py), size, strength in ((MINT, (gw - 900, gh - 800), 1700, 0.12), (CORAL, (-700, -800), 1500, 0.05)):
        glow = Image.radial_gradient("L").resize((size, size)).point(lambda v, s=strength: int((255 - v) * s))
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
    term = pill("$ npm start  →  127.0.0.1:3000", "mono", 30, MINT, PANEL, EDGE)
    reveal(f, term, x, 700, t, mk["a Polymarket trading terminal"] + 0.9)
    shot_sequence(f, [(0.0, "home", (18, 172, 960, 440))], t - 0.3, (980, 250, 820, 512), dur)


def s_unstoppable(f, t, mk, dur):
    bug(f, t)
    kicker(f, "UNSTOPPABLE BY DESIGN", M, 190, t)
    y = 260
    for label, key in (("Hosted service", "No hosted service"), ("Telemetry", "No telemetry"), ("Country gate", "no country gate")):
        at = mk[key]
        s = text_sprite(label, "bold", 92, TEXT, max_w=1000)
        k = reveal(f, s, M, y, t, at - 0.15)
        # Coral strike drawn across the word as "No ..." is spoken.
        p = ease_in_out((t - at - 0.15) / 0.35)
        if p > 0:
            # Dim the word as it is struck, then draw the strike on top.
            place(f, Image.new("RGBA", (s.width, 110), INK + (int(120 * p),)), M, y, 1.0)
            mid = y + int(92 * 0.62)
            ImageDraw.Draw(f).line([(M - 8, mid), (M - 8 + (s.width + 8) * p, mid)], fill=CORAL + (int(255 * k),), width=9)
        y += 140
    line = text_sprite("The order book only sees the connection you trade from.", "medium", 44, MINT, max_w=900)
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
    reveal(f, text_sprite("The full trading flow", "bold", 64, TEXT, max_w=700), M, 240, t, 0.1)
    feature_list(f, t, [
        ("Live markets and search", mk["live markets"]),
        ("Charts", mk["charts"]),
        ("Live order book", mk["live order book"]),
        ("Limit and market orders", mk["limit and market orders"]),
        ("Portfolio", mk["portfolio"]),
        ("Deposit and withdraw", mk["deposits"]),
    ], M, 360, size=42, gap=82)
    shot_sequence(f, [
        (0.0, "search", (590, 10, 960, 420)),
        (mk["charts"], "event", (260, 270, 1110, 545)),
        (mk["live order book"], "event", (520, 545, 1110, 790)),
        (mk["limit and market orders"], "ticket-limit", (980, 220, 1262, 760)),
        (mk["portfolio"], "portfolio", (330, 172, 950, 290)),
        (mk["deposits"], "deposit", (356, 120, 924, 680)),
    ], t, (900, 250, 900, 562), dur)


def s_pro(f, t, mk, dur):
    bug(f, t)
    kicker(f, "PLUS PRO TOOLS", M, 190, t)
    reveal(f, text_sprite("Built in, run by the app", "bold", 64, TEXT, max_w=700), M, 240, t, 0.1)
    feature_list(f, t, [
        ("TWAP", mk["TWAP"]),
        ("Take-profit and stop-loss", mk["take-profit"]),
        ("Price alerts", mk["price alerts"]),
        ("CSV export", mk["CSV export"]),
    ], M, 380, size=46, gap=92)
    shot_sequence(f, [
        (0.0, "automate-twap", (978, 370, 1262, 785)),
        (mk["price alerts"], "alerts", (20, 240, 980, 500)),
        (mk["CSV export"], "portfolio", (1060, 290, 1270, 355)),
    ], t, (900, 250, 900, 562), dur)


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
    place(frame, layer, 0, 0, fade)
    frame.alpha_composite(vignette())
    if with_captions:
        captions(frame, gt, timeline["captions"])
    return frame.convert("RGB")


def scene_at(timeline, gt):
    for s in timeline["scenes"]:
        if gt < s["start"] + s["duration"]:
            return s
    return timeline["scenes"][-1]


def main() -> int:
    timeline = json.loads((OUT / "timeline.json").read_text())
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
    for n in range(frames):
        gt = n / FPS
        proc.stdin.write(render_frame(timeline, scene_at(timeline, gt), gt).tobytes())
    proc.stdin.close()
    code = proc.wait()
    if code != 0:
        print(f"ffmpeg failed with exit code {code}", file=sys.stderr)
        return 1
    print(f"{out} frames={frames} seconds={frames / FPS:.2f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
