"""Scene composition shared by the Studio preview and the offline MP4 encoder."""

from bisect import bisect_right
from functools import lru_cache
from math import cos, pi, sin

import numpy as np
from PIL import Image, ImageChops, ImageDraw

from .cast import CREAM, GOLD, INK, MINT, PALETTE, WHITE, character
from .demos import SCENES, arrow, dot
from .lettering import write
from .story import angle, fraction

CORAL = "#ff9068"
BLUE = "#68d9f5"
PAPER = "#fffaec"


@lru_cache(maxsize=4)
def backdrop(who):
    base, top, _ = PALETTE[who]
    image = Image.new("RGB", (540, 960), base)
    fade = (
        Image.linear_gradient("L")
        .resize((540, 710))
        .transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    )
    image.paste(top, (0, 0, 540, 710), fade)
    d = ImageDraw.Draw(image, "RGBA")
    for x in range(12, 540, 26):
        for y in range(20, 650, 26):
            d.ellipse((x, y, x + 2, y + 2), fill=(255, 255, 255, 23))
    for r in [228, 255, 282]:
        d.ellipse(
            (270 - r, 323 - r, 270 + r, 323 + r), outline=(255, 255, 255, 20), width=2
        )
    return image


def panel(d, box, r, fill):
    a, b, c, e = box
    d.rounded_rectangle((a, b + 6, c, e + 6), r, INK)
    d.rounded_rectangle(box, r, fill)


def place(im, actor, x, y, size):
    layer = actor.resize((size, size), Image.Resampling.LANCZOS)
    im.paste(layer, (x - size // 2, y - size // 2), layer)


def spark(d, x, y, r, fill):
    d.polygon(
        [
            (
                x + cos(i * pi / 4) * r * (0.32 if i % 2 else 1),
                y + sin(i * pi / 4) * r * (0.32 if i % 2 else 1),
            )
            for i in range(8)
        ],
        fill,
    )


def water(d, p):
    panel(d, (36, 230, 504, 603), 26, "#8cdaf2")
    dot(d, 126, 314, 43, GOLD)
    for i in range(9):
        a = i * 2 * pi / 9 + p
        d.line(
            (
                126 + 50 * cos(a),
                314 + 50 * sin(a),
                126 + 61 * cos(a),
                314 + 61 * sin(a),
            ),
            "#ffec87",
            6,
        )
    d.polygon([(193, 539), (353, 335), (479, 493), (497, 536)], "#55888c")
    d.polygon(
        [(306, 395), (353, 335), (400, 395), (369, 383), (351, 402), (336, 381)], WHITE
    )
    d.polygon(
        [
            (172, 537),
            (254, 404),
            (341, 501),
            (417, 427),
            (499, 503),
            (499, 564),
            (172, 564),
        ],
        "#509e74",
    )
    d.rounded_rectangle((39, 519, 501, 600), 23, "#177aac")
    for i in range(5):
        x = 53 + i * 84
        d.arc((x, 541, x + 84, 563), 0, 180, BLUE, 4)
    for i in range(3):
        x = 100 + i * 37
        arrow(d, (x, 507), (x + 11, 420 - 12 * sin(p * 12 + i)), WHITE, 4)
    for i in range(8):
        y = 520 - 156 * ((p * 2.8 + i / 8) % 1)
        dot(d, 77 + 20 * i, y, 4, BLUE)
    for i in range(20):
        x = 318 + (i * 37) % 132
        y = 334 + 113 * ((p * 4 + i * 0.142) % 1)
        d.line((x, y, x - 4, y + 13), "#125d99", 4)
    for a, b, r in [(297, 309, 32), (342, 284, 51), (396, 294, 38), (433, 315, 28)]:
        dot(d, a + 4 * sin(p * 6), b, r, WHITE)
    d.rounded_rectangle((282, 292, 449, 343), 23, WHITE)
    arrow(d, (245, 309), (301, 310), INK)
    arrow(d, (393, 485), (306, 521), WHITE)


def diagram(im, scene, p, t, accent):
    d = ImageDraw.Draw(im)
    v = scene.visual
    label = scene.label
    if v in SCENES:
        panel(d, (32, 216, 508, 601), 28, "#19564e")
        SCENES[v](d, p)
    elif v == "water":
        water(d, p)
    elif v in ("focus", "question"):
        panel(d, (37, 232, 503, 585), 30, PAPER)
        dot(d, 270, 246, 38, accent, INK, 3)
        if v == "question":
            write(im, "?", 270, 244, 55, 50, 52, INK)
        else:
            spark(d, 270, 246, 23, INK)
        write(im, label, 270, 412, 413, 203, 49, INK)
        d.rounded_rectangle((175, 545, 175 + 190 * min(1, p * 3), 554), 4, CORAL)
    elif v == "fraction":
        a, b = fraction(label)
        panel(d, (36, 227, 504, 592), 28, PAPER)
        filled = min(a, int(p * a * 1.8) + 1)
        for i in range(b):
            start = -90 + i * 360 / b
            shade = CORAL if i < filled else "#d8e1df"
            d.pieslice((72, 294, 308, 530), start, start + 360 / b, shade, INK, 3)
        write(im, str(filled), 401, 356, 104, 72, 72, INK)
        d.line((355, 410, 447, 410), INK, 6)
        write(im, str(b), 401, 464, 104, 72, 72, INK)
        dot(d, 190, 412, 5, INK)
    elif v == "angle":
        panel(d, (36, 227, 504, 592), 28, PAPER)
        n = angle(label)
        value = n * min(1, p * 1.9)
        origin = (270, 472)
        d.pieslice((170, 372, 370, 572), 360 - value, 360, "#9cdcd3", INK, 3)
        arrow(d, origin, (460, 472), INK, 6)
        arrow(
            d,
            origin,
            (270 + 186 * cos(value * pi / 180), 472 - 186 * sin(value * pi / 180)),
            INK,
            6,
        )
        dot(d, *origin, 9, CORAL)
        write(im, str(round(value)) + "°", 270, 536, 210, 60, 55, INK)
    elif v in ("steps", "timeline", "compare"):
        labels = [s.strip() for s in label.split("|")]
        stride = 386 / len(labels)
        active = min(len(labels) - 1, int(p * len(labels)))
        if v != "compare":
            d.line((75, 219 + stride * 0.5, 75, 605 - stride * 0.5), WHITE, 4)
        for i, item in enumerate(labels):
            y = int(219 + (i + 0.5) * stride)
            if v == "compare":
                panel(d, (44, y - 75, 496, y + 75), 23, accent if not i else CREAM)
                write(im, item, 270, y, 398, 111, 41, INK)
            else:
                dot(d, 75, y, 28, accent if i <= active else PAPER, INK, 3)
                write(im, str(i + 1), 75, y, 35, 32, 30, INK)
                h = int(min(74, stride * 0.43))
                panel(d, (121, y - h, 502, y + h), 19, accent if i == active else WHITE)
                write(im, item, 311, y, 347, 2 * h - 16, 36, INK)
        if v == "compare":
            write(im, "↕", 270, 412, 60, 28, 35, WHITE)
    elif v == "sound":
        panel(d, (35, 225, 505, 598), 32, "#10273e")
        for x in range(60, 490, 30):
            d.line((x, 257, x, 566), "#21485f", 1)
        for y in range(260, 570, 30):
            d.line((56, y, 485, y), "#21485f", 1)
        d.line((56, 411, 485, 411), WHITE, 2)
        pts = [
            (k, 411 + 94 * sin((k - 270) * pi / 95 * (1 + p) - t * 4.4))
            for k in range(55, 486)
        ]
        d.line(pts, accent, 6)
        dot(d, *pts[215], 11, CORAL, WHITE, 3)
    elif v == "colours":
        panel(d, (36, 227, 504, 601), 28, "#0a1321")
        spread = 110 - 54 * min(1, p * 1.6)
        layer = Image.new("RGB", (450, 352))
        for i, c in enumerate(["red", "#00ff00", "blue"]):
            a = i * 2 * pi / 3 - pi / 2
            channel = Image.new("RGB", layer.size)
            dot(
                ImageDraw.Draw(channel),
                225 + spread * cos(a),
                183 + spread * sin(a),
                94,
                c,
            )
            layer = ImageChops.add(layer, channel)
        im.paste(layer, (45, 235))


def compose(scene, subject, index, count, t, p, volume):
    im = backdrop(scene.presenter).copy()
    d = ImageDraw.Draw(im)
    base, _, accent = PALETTE[scene.presenter]
    actor = character(scene.presenter, t, volume)
    d.rounded_rectangle((30, 32, 360, 91), 29, accent)
    write(im, subject, 195, 61, 300, 43, 28, INK)
    write(im, f"{index + 1:02d} / {count:02d}", 447, 60, 125, 38, 27, WHITE)
    if scene.visual == "host":
        for i, (x, y) in enumerate([(67, 206), (459, 245), (101, 398), (435, 440)]):
            spark(
                d,
                x,
                y + 6 * sin(2 * t + i),
                14 + 6 * sin(t + i),
                GOLD if i % 2 else MINT,
            )
        place(im, actor, 270, 326, 431)
        panel(d, (44, 518, 496, 603), 24, PAPER)
        write(im, scene.label or subject, 270, 560, 404, 68, 35, INK)
    else:
        place(im, actor, 270, 153, 121)
        for x in (153, 387):
            spark(d, x, 156 + 3 * sin(3 * t), 12 + 4 * cos(t), GOLD)
        diagram(im, scene, p, t, accent)
    gap = 7
    w = (472 - gap * (count - 1)) / count
    for i in range(count):
        left = 34 + i * (gap + w)
        d.rounded_rectangle((left, 642, left + w, 649), 3, "#67828a")
        if i <= index:
            d.rounded_rectangle(
                (left, 642, left + min(w, max(6, w * (1 if i < index else p))), 649),
                3,
                accent,
            )
    write(im, "VidyaReel", 270, 884, 196, 35, 23, accent)
    return im


def frames(audio, rate, board, starts):
    samples = np.frombuffer(audio, dtype="<i2").astype(np.float32)
    level = 0.0
    length = len(samples) / rate
    ends = starts[1:] + [length]
    for i in range((len(samples) * 24 + rate - 1) // rate):
        t = i / 24
        k = max(0, bisect_right(starts, t) - 1)
        block = samples[i * rate // 24 : (i + 1) * rate // 24]
        strength = min(1.0, float(np.sqrt(np.mean(block * block))) / 2500)
        level = 0.35 * level + 0.65 * strength
        p = (t - starts[k]) / (ends[k] - starts[k])
        yield compose(
            board.scenes[k], board.subject, k, len(starts), t, p, level
        ).tobytes()
