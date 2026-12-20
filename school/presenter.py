"""An original 2D classroom presenter, drawn frame by frame at 24 fps."""

from math import cos, pi, sin

import numpy as np
from PIL import Image, ImageDraw, ImageFont

INK = "#312235"
GINGER = "#fa9236"
CREAM = "#fff1c7"
DARK = "#0e302f"
LIGHT = "#cff9d1"
FPS = 24


def classroom():
    im = Image.new("RGB", (1080, 1920), DARK)
    d = ImageDraw.Draw(im)
    for y in range(0, 1540, 40):
        for x in range(0, 1080, 40):
            d.ellipse((x, y, x + 4, y + 4), fill="#23504a")
    d.rounded_rectangle(
        (46, 48, 1034, 1352), 60, fill="#19564e", outline="#347065", width=5
    )
    d.rounded_rectangle((372, 95, 708, 179), 41, fill="#d4fc80")
    try:
        font = ImageFont.truetype("arialbd.ttf", 44)
    except OSError:
        font = ImageFont.load_default(size=44)
    d.text((540, 137), "VidyaReel", font=font, anchor="mm", fill=DARK)
    for x, y, r in [
        (150, 296, 44),
        (914, 479, 54),
        (895, 235, 23),
        (96, 860, 25),
        (194, 954, 38),
    ]:
        d.polygon(
            [
                (
                    x + r * cos(a * pi / 4) * (1 if a % 2 == 0 else 0.26),
                    y + r * sin(a * pi / 4) * (1 if a % 2 == 0 else 0.26),
                )
                for a in range(8)
            ],
            fill="#f8d378",
        )
    for i in range(3):
        a = i * pi / 3
        d.line(
            [
                (
                    270 + 72 * cos(b / 18) * cos(a) - 28 * sin(b / 18) * sin(a),
                    247 + 72 * cos(b / 18) * sin(a) + 28 * sin(b / 18) * cos(a),
                )
                for b in range(115)
            ],
            fill=LIGHT,
            width=4,
        )
    d.ellipse((262, 239, 278, 255), fill=LIGHT)
    return im


def frame(background, t, level):
    im = background.copy()
    d = ImageDraw.Draw(im)

    def ellipse(x, y, rx, ry, fill, stroke=INK, width=8):
        d.ellipse((x - rx, y - ry, x + rx, y + ry), fill, stroke, width)

    # Tail, jacket, shirt and bow tie.
    lift = 30 * sin(t * 3)
    points = [
        (600 + 330 * sin(0.025 * i), 1230 - 3 * i + lift * sin(i / 60))
        for i in range(95)
    ]
    for color, width in [(INK, 108), (GINGER, 90)]:
        for point in points:
            ellipse(*point, width // 2, width // 2, color, None)
    ellipse(540, 1220, 292, 269, "#5f88d8")
    ellipse(540, 1040, 138, 233, CREAM)
    for side in (-1, 1):
        d.polygon(
            [(540, 1124), (540 + side * 113, 1062), (540 + side * 109, 1186)],
            fill="#fb6863",
            outline=INK,
            width=9,
        )
    ellipse(540, 1120, 42, 38, "#ef514e")
    # Nods, gaze, ear flick and eyelids use independent timing.
    x = 540 + int(20 * sin(t * 1.9))
    y = 733 + int(10 * cos(4 * t) + level * 12)
    for side in (-1, 1):
        ear = x + side * (286 + 16 * max(0, sin(t * 6 + side)) ** 10)
        d.polygon(
            [(x + side * 348, y - 71), (ear, y - 450), (x + side * 38, y - 265)],
            GINGER,
            INK,
            width=12,
        )
        d.polygon(
            [
                (x + side * 302, y - 130),
                (ear - side * 14, y - 356),
                (x + side * 143, y - 247),
            ],
            "#fc9c8d",
        )
    ellipse(x, y, 365, 322, GINGER)
    for i in (-1, 0, 1):
        top = y - 315 + abs(i) * 12
        d.polygon(
            [
                (x + i * 86 - 32, top),
                (x + i * 86 + 32, top),
                (x + i * 70, top + 95 - abs(i) * 24),
            ],
            "#c95c32",
        )
    ellipse(x, y + 148, 242, 163, CREAM, None)
    for side in (-1, 1):
        a = x + side * 148
        b = y - 4
        ellipse(a, b, 132, 130, "#ffca77", INK, 17)
        blink = max(0.06, min(1, abs((t + 0.97) % 3.42 - 1.71) * 10))
        if blink < 0.18:
            d.arc((a - 62, b - 42, a + 62, b + 37), 175, 365, INK, width=12)
        else:
            ellipse(a, b, 83, 100 * blink, "#fffdec", INK, 6)
            px = a + int(12 * sin(2 * t))
            ellipse(px, b + 2, 54, 75 * blink, "#573646", None)
            ellipse(px, b - 6 * blink, 45, 60 * blink, INK, None)
            ellipse(px - 17, b - 35 * blink, 19, 19 * blink, "white", None)
            ellipse(px + 18, b + 16 * blink, 8, 8 * blink, "white", None)
        d.arc((a - 55, b - 184, a + 56, b - 111), 200, 326, INK, width=10)
        ellipse(x + side * 246, y + 146, 53, 23, "#ff996e", None)
        for i in range(3):
            d.line(
                (x + side * 185, y + 139 + i * 28, x + side * 391, y + 113 + i * 58),
                INK,
                width=6,
            )
    d.line((x - 24, y - 10, x + 24, y - 10), INK, 16)
    d.polygon(
        [(x - 36, y + 90), (x + 36, y + 90), (x, y + 124)], "#e66a69", INK, width=6
    )
    if level > 0.08:
        h = int(13 + 48 * level)
        ellipse(x, y + 159 + h, 62, h, "#5e2638")
        d.chord((x - 43, y + 159 + h, x + 43, y + 151 + 2 * h), 0, 180, fill="#ff8983")
    for side in (-1, 1):
        a = x + side * 40
        d.arc((a - 40, y + 107, a + 40, y + 161), 0, 180, INK, width=8)
    d.rounded_rectangle((20, 1238, 1060, 1920), 42, fill=DARK)
    for a in (337, 743):
        ellipse(a, 1247, 90, 58, GINGER)
        for dx in (-28, 28):
            d.arc((a + dx - 15, 1247, a + dx + 15, 1300), 115, 260, INK, width=5)
    return im.resize((540, 960), Image.Resampling.BILINEAR)


def frames(audio, rate, scene="none", start=0):
    from .demos import compose

    samples = np.frombuffer(audio, dtype="<i2").astype(np.float32)
    bg = classroom()
    level = 0.0
    for i in range((len(samples) * FPS + rate - 1) // rate):
        block = samples[i * rate // FPS : (i + 1) * rate // FPS]
        strength = min(1.0, float(np.sqrt(np.mean(block * block))) / 2700)
        level = 0.35 * level + 0.65 * strength
        yield compose(
            frame(bg, i / FPS, level), scene, i / FPS, start, len(samples) / rate
        ).tobytes()
