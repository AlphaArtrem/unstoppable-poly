"""Render the USP promo video from storyboard.json.

Silent, square, text-led: X autoplays muted, so every claim is on screen. Each frame is drawn
with Pillow and piped to ffmpeg as raw RGB. Screens use one eased push-in where the picture,
the dimming and the focus ring share a single transform, then hold.

Usage (repo root):
  python3 -I brand/video/render.py                 # brand/video/out/usp-x-promo.mp4
  python3 -I brand/video/render.py --stills        # contact sheet of key frames only
"""

from __future__ import annotations

import json
import math
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
OUT = HERE / "out"

# Brand palette (brand/README.md).
INK = (11, 14, 17)
EDGE = (42, 50, 59)
GRID = (26, 32, 39)
MINT = (79, 209, 165)
CORAL = (255, 143, 115)
TEXT = (230, 234, 238)
MUTED = (147, 160, 173)
FAINT = (95, 107, 119)

HN = "/System/Library/Fonts/HelveticaNeue.ttc"
MONO = "/System/Library/Fonts/Menlo.ttc"
MARGIN = 70
FADE = 0.28  # scene fade in/out, seconds
REVEAL = 0.45  # element reveal, seconds


@lru_cache(maxsize=None)
def font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    index = {"bold": 1, "medium": 10, "regular": 0}.get(kind)
    if kind == "mono":
        return ImageFont.truetype(MONO, size, index=0)
    if kind == "monobold":
        return ImageFont.truetype(MONO, size, index=1)
    return ImageFont.truetype(HN, size, index=index)


def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, v))


def ease_out(t: float) -> float:
    return 1 - (1 - clamp(t)) ** 3


def ease_in_out(t: float) -> float:
    t = clamp(t)
    return 4 * t**3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


# ---------- sprites: small RGBA images drawn once, placed per frame ----------


def wrap(text: str, f: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = f"{cur} {w}".strip()
        if f.getlength(trial) <= max_w or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


@lru_cache(maxsize=None)
def text_sprite(text: str, kind: str, size: int, fill: tuple, max_w: int = 940, spacing: float = 1.18, track: int = 0) -> Image.Image:
    f = font(kind, size)
    lines = wrap(text, f, max_w)
    line_h = int(size * spacing)
    w = max(int(f.getlength(line) + track * len(line)) for line in lines) + 8
    img = Image.new("RGBA", (w, line_h * len(lines) + int(size * 0.35)), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i, line in enumerate(lines):
        if track:
            x = 0.0
            for ch in line:
                d.text((x, i * line_h), ch, font=f, fill=fill)
                x += f.getlength(ch) + track
        else:
            d.text((0, i * line_h), line, font=f, fill=fill)
    return img


@lru_cache(maxsize=None)
def chip_sprite(text: str) -> Image.Image:
    f = font("medium", 34)
    w = int(f.getlength(text)) + 56
    img = Image.new("RGBA", (w, 72), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((1, 1, w - 2, 70), radius=35, fill=(17, 22, 27), outline=MINT, width=2)
    d.text((28, 16), text, font=f, fill=TEXT)
    return img


@lru_cache(maxsize=None)
def row_sprite(label: str, value: str) -> Image.Image:
    w, h = 1080 - 2 * MARGIN, 92
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius=16, fill=(17, 22, 27), outline=EDGE, width=2)
    d.text((30, 26), label, font=font("medium", 36), fill=TEXT)
    vf = font("monobold", 38)
    d.text((w - 30 - vf.getlength(value), 24), value, font=vf, fill=MINT)
    return img


@lru_cache(maxsize=None)
def bullet_sprite(text: str, size: int = 50) -> Image.Image:
    body = text_sprite(text, "bold", size, TEXT, max_w=1080 - 2 * MARGIN - 50)
    img = Image.new("RGBA", (body.width + 50, body.height), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cy = int(size * 0.58)
    d.rounded_rectangle((0, cy - 9, 18, cy + 9), radius=4, fill=MINT)
    img.alpha_composite(body, (50, 0))
    return img


def mark(size: int, p: float) -> Image.Image:
    """The brand mark, drawn in at progress p (0..1): wall, then the price line, then the arrow."""
    s = 4 * size / 64  # draw at 4x, downsample for clean edges
    big = Image.new("RGBA", (4 * size, 4 * size), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    d.rounded_rectangle((0, 0, 64 * s, 64 * s), radius=15 * s, fill=INK)
    d.rounded_rectangle((1.5 * s, 1.5 * s, 62.5 * s, 62.5 * s), radius=13.5 * s, outline=EDGE, width=int(3 * s))

    def stroke(points, width, color, frac=1.0):
        pts = [(x * s, y * s) for x, y in points]
        lengths = [math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1)]
        remaining = sum(lengths) * clamp(frac)
        drawn = [pts[0]]
        for (a, b), seg in zip(zip(pts, pts[1:]), lengths):
            if remaining <= 0:
                break
            k = min(1.0, remaining / seg)
            drawn.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
            remaining -= seg
        if frac <= 0:
            return
        w = int(width * s)
        if len(drawn) > 1:
            d.line(drawn, fill=color, width=w, joint="curve")
        r = w / 2
        for x, y in drawn:
            d.ellipse((x - r, y - r, x + r, y + r), fill=color)

    wall = ease_out(p / 0.25)
    coral = tuple(int(INK[i] + (CORAL[i] - INK[i]) * wall) for i in range(3))
    if wall > 0:
        stroke([(30, 9), (30, 24)], 5, coral)
        stroke([(30, 47), (30, 55)], 5, coral)
    stroke([(10, 46), (20, 36), (27, 42), (51, 18)], 6, MINT, ease_in_out((p - 0.15) / 0.6))
    stroke([(41, 17), (52, 17), (52, 28)], 6, MINT, ease_out((p - 0.72) / 0.28))
    return big.resize((size, size), Image.Resampling.LANCZOS)


# ---------- frame composition ----------


def background(w: int, h: int) -> Image.Image:
    bg = Image.new("RGB", (w, h), INK)
    d = ImageDraw.Draw(bg)
    for x in range(0, w, 40):
        d.line((x, 0, x, h), fill=GRID)
    for y in range(0, h, 40):
        d.line((0, y, w, y), fill=GRID)
    # Faint mint glow from the bottom right, like the hero banner.
    glow = Image.radial_gradient("L").resize((1400, 1400))
    glow = glow.point(lambda v: int((255 - v) * 0.10))
    layer = Image.new("RGB", (w, h), MINT)
    mask = Image.new("L", (w, h), 0)
    mask.paste(glow, (w - 700, h - 700))
    return Image.composite(layer, bg, mask)


def place(frame: Image.Image, sprite: Image.Image, x: int, y: int, alpha: float, rise: float = 0.0) -> None:
    if alpha <= 0.004:
        return
    if alpha < 0.996:
        sprite = sprite.copy()
        sprite.putalpha(sprite.getchannel("A").point(lambda v: int(v * alpha)))
    frame.alpha_composite(sprite, (int(x), int(y + rise)))


def reveal(frame, sprite, x, y, t, at):
    k = ease_out((t - at) / REVEAL)
    place(frame, sprite, x, y, k, (1 - k) * 26)


def header(frame, scene, t, y0=130, at=0.15):
    """Kicker + heading; returns the y below them."""
    y = y0
    if scene.get("kicker"):
        k = text_sprite(scene["kicker"], "monobold", 26, MINT, track=3)
        reveal(frame, k, MARGIN, y, t, at)
        y += k.height + 22
    if scene.get("heading"):
        hs = text_sprite(scene["heading"], "bold", 66, TEXT)
        reveal(frame, hs, MARGIN, y, t, at + 0.12)
        y += hs.height + 16
    return y


def draw_title(frame, scene, t):
    size = 240
    frame.alpha_composite(mark(size, t / 1.5), ((1080 - size) // 2, 210))
    hs = text_sprite(scene["heading"], "bold", 92, TEXT, max_w=1000)
    reveal(frame, hs, (1080 - hs.width) // 2, 520, t, 1.05)
    y = 520 + hs.height + 10
    for i, line in enumerate(scene["lines"]):
        ls = text_sprite(line, "medium", 42, MUTED, max_w=960)
        reveal(frame, ls, (1080 - ls.width) // 2, y, t, 1.45 + 0.2 * i)
        y += ls.height + 6
    fs = text_sprite(scene["foot"], "mono", 26, MINT)
    reveal(frame, fs, (1080 - fs.width) // 2, 880, t, 2.0)


def draw_points(frame, scene, t):
    y = header(frame, scene, t, y0=230) + 30
    gap = 1.0 if len(scene["items"]) <= 3 else 0.7
    # One size per scene: short punchy items large, longer ones smaller.
    size = 74 if max(len(item) for item in scene["items"]) < 22 else 50
    for i, item in enumerate(scene["items"]):
        bs = bullet_sprite(item, size)
        reveal(frame, bs, MARGIN, y, t, 0.35 + gap * i)
        y += bs.height + (34 if size > 60 else 26)
    if scene.get("sub"):
        ss = text_sprite(scene["sub"], "medium", 40, MUTED)
        reveal(frame, ss, MARGIN, max(y + 30, 800), t, 0.35 + gap * len(scene["items"]))


def draw_statement(frame, scene, t):
    y = header(frame, scene, t, y0=280) + 40
    for i, line in enumerate(scene["lines"]):
        ls = text_sprite(line, "medium", 44, MUTED if i else MINT)
        reveal(frame, ls, MARGIN, y, t, 1.0 + 0.8 * i)
        y += ls.height + 22


def draw_chips(frame, scene, t):
    y = header(frame, scene, t, y0=260) + 50
    x = MARGIN
    for i, chip in enumerate(scene["chips"]):
        cs = chip_sprite(chip)
        if x + cs.width > 1080 - MARGIN:
            x, y = MARGIN, y + cs.height + 20
        reveal(frame, cs, x, y, t, 1.0 + 0.25 * i)
        x += cs.width + 18
    ss = text_sprite(scene["sub"], "medium", 42, MUTED)
    reveal(frame, ss, MARGIN, y + 130, t, 2.2)


def draw_rows(frame, scene, t):
    y = header(frame, scene, t, y0=220) + 40
    for i, (label, value) in enumerate(scene["rows"]):
        rs = row_sprite(label, value)
        reveal(frame, rs, MARGIN, y, t, 0.9 + 0.45 * i)
        y += rs.height + 18
    fs = text_sprite(scene["foot"], "mono", 24, FAINT)
    reveal(frame, fs, MARGIN, y + 20, t, 2.4)


@lru_cache(maxsize=None)
def screenshot(path: str) -> Image.Image:
    return Image.open(ROOT / path).convert("RGB")


CARD = (40, 300, 1000, 625)  # x, y, w, h: same 16:10 aspect as the 1280x800 captures


def draw_screen(frame, scene, t):
    k = text_sprite("INSIDE THE TERMINAL", "monobold", 26, MINT, track=3)
    reveal(frame, k, MARGIN, 120, t, 0.0)
    hs = text_sprite(scene["heading"], "bold", 56, TEXT, max_w=1000)
    reveal(frame, hs, MARGIN, 172, t, 0.08)

    src = screenshot(scene["image"])
    sw, sh = src.size
    cx, cy, cw, ch = CARD
    fx0, fy0, fx1, fy1 = scene["focus"]
    fw, fh = fx1 - fx0, fy1 - fy0
    # One push-in toward the focus rect, then hold; picture, dim and ring share this transform.
    u = ease_in_out((t - 0.3) / (scene["seconds"] * 0.55))
    z_end = clamp(min(sw / (fw * 1.3), sh / (fh * 1.3)), 1.0, 2.1)
    z = 1 + (z_end - 1) * u
    vw, vh = sw / z, sh / z
    centre_x = sw / 2 + ((fx0 + fx1) / 2 - sw / 2) * u
    centre_y = sh / 2 + ((fy0 + fy1) / 2 - sh / 2) * u
    x0 = clamp(centre_x - vw / 2, 0, sw - vw)
    y0 = clamp(centre_y - vh / 2, 0, sh - vh)
    scale = vw / cw
    pic = src.transform((cw, ch), Image.Transform.AFFINE, (scale, 0, x0, 0, scale, y0), Image.Resampling.BICUBIC).convert("RGBA")

    # Focus rect in card coordinates.
    rx0, ry0 = (fx0 - x0) / scale, (fy0 - y0) / scale
    rx1, ry1 = (fx1 - x0) / scale, (fy1 - y0) / scale
    dim = Image.new("RGBA", (cw, ch), (0, 0, 0, int(120 * u)))
    hole = ImageDraw.Draw(dim)
    hole.rounded_rectangle((rx0, ry0, rx1, ry1), radius=14, fill=(0, 0, 0, 0))
    pic.alpha_composite(dim)
    ring = ImageDraw.Draw(pic)
    ring.rounded_rectangle((rx0 - 3, ry0 - 3, rx1 + 3, ry1 + 3), radius=16, outline=MINT + (int(255 * u),), width=4)

    mask = Image.new("L", (cw, ch), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, cw - 1, ch - 1), radius=20, fill=255)
    pic.putalpha(Image.composite(pic.getchannel("A"), mask, mask))
    card_in = ease_out(t / 0.5)
    place(frame, pic, cx, cy, card_in, (1 - card_in) * 30)
    border = Image.new("RGBA", (cw + 4, ch + 4), (0, 0, 0, 0))
    ImageDraw.Draw(border).rounded_rectangle((0, 0, cw + 3, ch + 3), radius=22, outline=EDGE, width=2)
    place(frame, border, cx - 2, cy - 2, card_in, (1 - card_in) * 30)


def draw_closing(frame, scene, t):
    size = 170
    frame.alpha_composite(mark(size, 1.0), ((1080 - size) // 2, 170))
    hs = text_sprite(scene["heading"], "bold", 84, TEXT, max_w=1000)
    reveal(frame, hs, (1080 - hs.width) // 2, 380, t, 0.2)
    url = text_sprite(scene["lines"][0], "monobold", 34, MINT, max_w=1000)
    reveal(frame, url, (1080 - url.width) // 2, 500, t, 0.5)
    ss = text_sprite("Star it, fork it, run it.", "medium", 40, MUTED, max_w=1000)
    reveal(frame, ss, (1080 - ss.width) // 2, 570, t, 0.8)
    y = 840
    for line in scene["fine"]:
        fs = text_sprite(line, "regular", 23, FAINT, max_w=940)
        reveal(frame, fs, MARGIN, y, t, 1.2)
        y += fs.height + 4


DRAW = {
    "title": draw_title,
    "points": draw_points,
    "statement": draw_statement,
    "chips": draw_chips,
    "rows": draw_rows,
    "screen": draw_screen,
    "closing": draw_closing,
}


def render_frame(bg: Image.Image, scene: dict, t: float, first: bool, last: bool) -> Image.Image:
    layer = Image.new("RGBA", bg.size, (0, 0, 0, 0))
    DRAW[scene["type"]](layer, scene, t)
    fade_in = 1.0 if first else ease_out(t / FADE)
    fade_out = 1.0 if last else ease_out((scene["seconds"] - t) / FADE)
    alpha = min(fade_in, fade_out)
    frame = bg.convert("RGBA")
    place(frame, layer, 0, 0, alpha)
    return frame.convert("RGB")


def main() -> int:
    board = json.loads((HERE / "storyboard.json").read_text())
    w, h = board["size"]
    fps = board["fps"]
    scenes = board["scenes"]
    bg = background(w, h)
    OUT.mkdir(exist_ok=True)

    if "--stills" in sys.argv:
        thumbs = []
        for i, sc in enumerate(scenes):
            t = sc["seconds"] * 0.8
            thumbs.append(render_frame(bg, sc, t, i == 0, i == len(scenes) - 1).resize((360, 360)))
        cols = 4
        sheet = Image.new("RGB", (cols * 360, math.ceil(len(thumbs) / cols) * 360), INK)
        for i, th in enumerate(thumbs):
            sheet.paste(th, ((i % cols) * 360, (i // cols) * 360))
        sheet.save(OUT / "stills.png")
        print(OUT / "stills.png")
        return 0

    out = OUT / f"{board['id']}.mp4"
    cmd = [
        "ffmpeg", "-loglevel", "error", "-y",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(fps), "-i", "-",
        "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p",
        "-profile:v", "high", "-movflags", "+faststart", str(out),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    frames = 0
    for i, sc in enumerate(scenes):
        n = round(sc["seconds"] * fps)
        for f in range(n):
            frame = render_frame(bg, sc, f / fps, i == 0, i == len(scenes) - 1)
            proc.stdin.write(frame.tobytes())
            frames += 1
    proc.stdin.close()
    code = proc.wait()
    if code != 0:
        print(f"ffmpeg failed with exit code {code}", file=sys.stderr)
        return 1
    print(f"{out} frames={frames} seconds={frames / fps:.1f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
