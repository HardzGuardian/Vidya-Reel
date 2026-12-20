"""Animated teaching diagrams in 540 × 960 portrait coordinates."""

from math import cos, pi, sin

from PIL import Image, ImageDraw

from .presenter import CREAM, DARK, INK, LIGHT

GOLD = "#ffce63"
WHITE = "#fffdfa"
MINT = "#c4f590"
SKY = "#89ddff"
CORAL = "#ff866e"


def dot(d, x, y, r, fill, outline=None, w=2):
    d.ellipse((x - r, y - r, x + r, y + r), fill, outline, w)


def arrow(d, a, b, color, width=4):
    x, y = a
    dx, dy = b[0] - x, b[1] - y
    n = max(1, (dx * dx + dy * dy) ** 0.5)
    ux, uy = dx / n, dy / n
    d.line((a, b), fill=color, width=width)
    x, y = b
    d.polygon(
        [
            b,
            (x - 14 * ux + 8 * uy, y - 14 * uy - 8 * ux),
            (x - 14 * ux - 8 * uy, y - 14 * uy + 8 * ux),
        ],
        color,
    )


def inertia(d, p):
    # A ball keeps its velocity while the trolley brakes. Hold the final position.
    d.rounded_rectangle((46, 237, 494, 560), 22, fill="#b8e8f1")
    dot(d, 410, 298, 35, GOLD)
    for i in range(8):
        x = 46 + i * 56
        top = 391 - 42 * sin(1.7 * i)
        d.rectangle((x, top, x + 54, 467), "#87bcc9")
        for j in range(3):
            d.rectangle(
                (x + 12 + j * 13, top + 12, x + 18 + j * 13, top + 28), "#d5f2ea"
            )
    d.rectangle((46, 452, 494, 535), "#45627a")
    for j in range(7):
        d.line((55 + j * 64, 510, 95 + j * 64, 510), CREAM, 5)
    time = min(0.88, p * 1.05)
    x = 165 + 277 * min(0.52, time)
    ball = 165 + 277 * time
    d.rounded_rectangle((x - 111, 420, x + 111, 455), 10, GOLD, INK, 4)
    for dx in (-77, 77):
        dot(d, x + dx, 468, 24, INK)
        dot(d, x + dx, 468, 13, WHITE)
        dot(d, x + dx + 7 * cos(x / 24), 468 + 7 * sin(x / 24), 4, "#537179")
    if time >= 0.52:
        for i in (-1, 0, 1):
            d.line((x - 92 + i * 16, 443, x - 81 + i * 16, 430), INK, 3)
        d.line((x, 344, x, 413), WHITE, 3)
    if time < 0.9:
        arrow(d, (ball - 45, 317), (ball + 46, 317), INK, 5)
    if time > 0.52:
        for off in [35, 42, 49]:
            d.line(
                (ball - 55, 355 + off * 0.65, ball - off + 13, 355 + off * 0.65),
                WHITE,
                3,
            )
    dot(d, ball, 387, 32, CORAL, INK, 4)
    dot(d, ball - 10, 374, 7, WHITE)


def evaporation(d, p):
    d.rounded_rectangle((46, 237, 494, 560), 22, "#154960")
    sun = (135, 316)
    for i in range(12):
        t = i * pi / 6 + p * 0.75
        d.line(
            (
                135 + 46 * cos(t),
                316 + 46 * sin(t),
                135 + 57 * cos(t),
                316 + 57 * sin(t),
            ),
            GOLD,
            4,
        )
    dot(d, *sun, 34, GOLD)
    for i in range(3):
        arrow(d, (170 + i * 23, 374), (200 + i * 23, 416), GOLD, 3)
    y = 429 + p * 26
    d.rounded_rectangle((58, y, 482, 548), 16, "#2183af")
    for i in range(9):
        u = 83 + 46 * i
        dot(d, u, 499 + 6 * sin(p * 12 + i), 10, SKY)
        dot(d, u + 11, 524 - 5 * sin(p * 14 + i), 9, SKY)
    for i in range(7):
        v = (p * 1.45 + i / 7) % 1
        u = 245 + 32 * i + 8 * sin(v * 9)
        dot(d, u, y + 20 - v * 175, 10, SKY, WHITE, 2)
    for u in (287, 397):
        arrow(d, (u, 413), (u, 350), MINT, 3)


def circuit(d, p):
    closed = p > 0.33
    points = [(190, 299), (100, 299), (100, 491), (236, 491)]
    other = [(304, 491), (440, 491), (440, 299), (350, 299)]
    for pts in (points, other):
        d.line(pts, WHITE, 7, joint="curve")
    d.line((190, 299, 350 if closed else 309, 299 if closed else 246), GOLD, 9)
    for u in [190, 350]:
        dot(d, u, 299, 11, GOLD, INK, 3)
    d.rounded_rectangle((225, 463, 315, 518), 10, "#6694ac", INK, 3)
    d.rectangle((227, 466, 257, 515), GOLD)
    d.line((232, 491, 251, 491), INK, 4)
    d.line((242, 481, 242, 501), INK, 4)
    d.line((284, 491, 304, 491), WHITE, 4)
    # Bulb interrupts the top-right wire below the switch.
    if closed:
        for i in range(16):
            a = 2 * pi * i / 16
            d.line(
                (
                    440 + 41 * cos(a),
                    398 + 41 * sin(a),
                    440 + 50 * cos(a),
                    398 + 50 * sin(a),
                ),
                GOLD,
                4,
            )
    dot(d, 440, 398, 31, GOLD if closed else DARK, WHITE, 3)
    for i in (-1, 1):
        d.line((425, 398 + 15 * i, 455, 398 - 15 * i), INK if closed else WHITE, 4)
    if closed:
        track = [(224, 491), (100, 491), (100, 299), (440, 299), (440, 361)]
        for i in range(10):
            dist = (p * 490 + i * 72) % 718
            for a, b in zip(track, track[1:], strict=False):
                n = abs(b[0] - a[0]) + abs(b[1] - a[1])
                if dist <= n:
                    dot(
                        d,
                        a[0] + (b[0] - a[0]) * dist / n,
                        a[1] + (b[1] - a[1]) * dist / n,
                        5,
                        MINT,
                        INK,
                        1,
                    )
                    break
                dist -= n
        for i in range(2):
            dist = (p * 490 + i * 90) % 185
            dot(d, 440 - max(0, dist - 55), 436 + min(55, dist), 5, MINT, INK, 1)


def plant(d, p):
    d.rounded_rectangle((46, 237, 494, 560), 22, "#244e49")
    dot(d, 131, 302, 39, GOLD)
    for i in range(3):
        arrow(d, (160 + 23 * i, 318), (219 + 23 * i, 372), GOLD)
    d.line((237, 536, 247, 451, 306, 376), MINT, 9)
    d.polygon(
        [
            (244, 458),
            (233, 406),
            (267, 368),
            (366, 336),
            (355, 400),
            (321, 441),
            (287, 463),
        ],
        MINT,
    )
    d.line((250, 449, 352, 351), "#458b65", 5)
    for i in range(3):
        d.line((265 + i * 24, 434 - i * 23, 267 + i * 24, 395 - i * 23), "#458b65", 3)
        d.line((265 + i * 24, 434 - i * 23, 302 + i * 24, 430 - i * 23), "#458b65", 3)
    for i in range(3):
        pos = (p * 2 + i / 3) % 1
        dot(d, 131 + 99 * pos, 516 - 65 * pos, 10, SKY)
        u = 442 - 76 * pos
        v = 300 + 61 * pos
        for dx in (-14, 14):
            dot(d, u + dx, v, 8, CORAL)
        dot(d, u, v, 9, INK, WHITE)
    for i in range(1 + int(3 * p)):
        u = 312 + i * 36
        d.regular_polygon((u, 496, 16), 6, fill=CREAM, outline=GOLD, width=2)
    arrow(d, (303, 450), (328, 476), WHITE, 3)


SCENES = {
    "inertia": inertia,
    "evaporation": evaporation,
    "plant": plant,
    "circuit": circuit,
}


def compose(image, scene, t, start, length):
    d = ImageDraw.Draw(image)
    if t >= start and scene in SCENES and length > start:
        avatar = image.crop((76, 128, 464, 573)).resize((144, 165))
        d.rectangle((0, 0, 540, 657), DARK)
        d.rounded_rectangle(
            (28, 22, 512, 591), 30, "#19564e", outline="#347065", width=3
        )
        mask = Image.new("L", avatar.size)
        ImageDraw.Draw(mask).ellipse((0, 0, 143, 164), fill=255)
        d.ellipse((194, 31, 345, 203), fill=DARK, outline="#388473", width=3)
        image.paste(avatar, (198, 35), mask)
        for x in (111, 429):
            for dx, dy, r in [(-17, 18, 9), (11, -8, 17), (22, 26, 5)]:
                a, b = x + dx, 117 + dy
                d.polygon(
                    [
                        (a - r, b),
                        (a - 3, b - 3),
                        (a, b - r),
                        (a + 3, b - 3),
                        (a + r, b),
                        (a + 3, b + 3),
                        (a, b + r),
                        (a - 3, b + 3),
                    ],
                    fill=GOLD if r > 10 else LIGHT,
                )
        progress = (t - start) / (length - start)
        # Repeat a complete experiment for longer explanations.
        cycles = max(1, round((length - start) / 6))
        SCENES[scene](d, min(0.9999, progress * cycles % 1))
    d.rounded_rectangle((43, 648, 497, 654), 3, "#346356")
    d.rounded_rectangle((43, 648, 48 + 449 * min(1, t / length), 654), 3, MINT)
    return image
