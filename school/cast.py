"""Procedurally drawn classroom characters. Coordinates are in a shared 512px frame."""

from math import cos, pi, sin

from PIL import Image, ImageDraw

INK = "#20233d"
CREAM = "#fff3d5"
PINK = "#ff9797"
GOLD = "#ffd358"
MINT = "#a8f1c0"
WHITE = "#ffffff"
PALETTE = {
    "cat": ("#113c3c", "#22615a", "#d0fc7e"),
    "owl": ("#2f2855", "#53468a", "#ffdb85"),
    "robot": ("#0b304e", "#18597c", "#86ffe3"),
    "elephant": ("#45213c", "#853b61", "#ffcf90"),
}


def character(who, t, volume):
    im = Image.new("RGBA", (512, 512))
    d = ImageDraw.Draw(im)

    def oval(x, y, w, h, fill, outline=INK, width=6):
        d.ellipse((x - w, y - h, x + w, y + h), fill, outline, width)

    def box(x, y, w, h, r, fill, outline=INK, width=6):
        d.rounded_rectangle((x, y, x + w, y + h), r, fill, outline, width)

    def poly(pts, color, edge=INK, width=6):
        d.polygon(pts, fill=color)
        if edge:
            d.line([*pts, pts[0]], edge, width, joint="curve")

    def stroke(pts, color, width):
        d.line(pts, color, width, joint="curve")
        for x, y in pts:
            oval(x, y, width / 2, width / 2, color, None)

    def star(x, y, r, color):
        poly(
            [
                (
                    x + r * cos(i * pi / 4) * (1 if i % 2 == 0 else 0.32),
                    y + r * sin(i * pi / 4) * (1 if i % 2 == 0 else 0.32),
                )
                for i in range(8)
            ],
            color,
            None,
        )

    x = 256 + round(7 * sin(t * 1.9))
    y = 243 + round(5 * cos(t * 3.1) + 6 * volume)
    blink = max(0.035, min(1, abs((t + 1.4) % 3.7 - 1.85) * 11))
    shift = round(6 * sin(1.8 * t))
    wave = sin(t * 3.7)

    def eyes(dx, dy, r, iris):
        for side in (-1, 1):
            a = x + side * dx
            b = y + dy
            if blink < 0.24:
                d.arc((a - r, b - 10, a + r, b + 25), 190, 350, INK, 7)
                continue
            oval(a, b, r, r * 1.15 * blink, WHITE, INK, 4)
            a += shift - side * 3
            oval(a, b + 2, r * 0.74, r * 0.97 * blink, iris, None)
            oval(a, b - 1, r * 0.57, r * 0.8 * blink, INK, None)
            oval(a - 7, b - 11 * blink, 8, 9 * blink, WHITE, None)
            oval(a + 7, b + 6 * blink, 3, 3 * blink, WHITE, None)

    def mouth(mx, my):
        if volume > 0.07:
            h = 5 + 20 * volume
            oval(mx, my + 5, 18 + 6 * volume, h, "#5f243f", INK, 4)
            d.chord((mx - 14, my + 4, mx + 14, my + 4 + h - 2), 0, 180, fill=PINK)
        else:
            d.arc((mx - 18, my - 9, mx + 18, my + 10), 5, 175, INK, 5)

    if who == "cat":
        fur = "#ff9b39"
        tail = [
            (334 + 99 * sin(i / 12), 469 - 4 * i + 12 * wave * sin(i / 24))
            for i in range(29)
        ]
        stroke(tail, INK, 54)
        stroke(tail, fur, 43)
        stroke(tail[-4:], CREAM, 42)
        oval(256, 472, 123, 119, "#6c98ff")
        oval(256, 416, 52, 99, CREAM)
        for side in (-1, 1):
            ear = x + side * (128 + 8 * max(0, sin(t * 4 + side)) ** 8)
            poly(
                [(x + side * 158, y - 25), (ear, y - 193), (x + side * 22, y - 102)],
                fur,
            )
            poly(
                [
                    (x + side * 137, y - 65),
                    (ear - 6 * side, y - 151),
                    (x + side * 65, y - 99),
                ],
                PINK,
                None,
            )
        oval(x, y, 166, 145, fur)
        for i in [-1, 0, 1]:
            a = x + i * 36
            top = y - 141 + abs(i) * 6
            poly(
                [(a - 13, top), (a + 13, top), (a, y - 94 - abs(i) * 10)],
                "#d6632c",
                None,
            )
        oval(x, y + 65, 108, 73, CREAM, None)
        for side in (-1, 1):
            a = x + side * 67
            oval(a, y - 7, 61, 60, "#ffcd79", INK, 8)
            d.arc((a - 22, y - 82, a + 22, y - 45), 201, 337, INK, 5)
            oval(x + side * 113, y + 61, 21, 10, PINK, None)
            for i in range(3):
                d.line(
                    (x + side * 83, y + 58 + i * 13, x + side * 185, y + 42 + i * 27),
                    INK,
                    3,
                )
        d.line((x - 10, y - 10, x + 10, y - 10), INK, 7)
        eyes(67, -5, 37, "#956544")
        poly([(x - 13, y + 40), (x + 13, y + 40), (x, y + 53)], "#f66969", INK, 4)
        mouth(x, y + 76)
        for side in [-1, 1]:
            a = 256 + side * 44
            poly([(256, 410), (a, 386), (a, 434)], "#fb5859")
            oval(256 + side * 101, 480 + 6 * side * wave, 44, 30, fur)
        oval(256, 410, 18, 15, "#ff7c5b")
    elif who == "owl":
        oval(256, 393, 132, 132, "#9267bf")
        oval(256, 404, 91, 113, "#f8ca89")
        for dx in (-46, 0, 46):
            for dy in (0, 38):
                d.arc((240 + dx, 387 + dy, 272 + dx, 413 + dy), 0, 180, "#d6885e", 6)
        for side in (-1, 1):
            a = 256 + side * 133
            oval(a, 392 + side * 17 * wave, 43, 76, "#7952a7")
            poly(
                [
                    (x + side * 151, y - 14),
                    (x + side * 174, y - 143),
                    (x + side * 52, y - 112),
                ],
                "#8458b4",
            )
        oval(x, y, 167, 144, "#9361bd")
        for side in (-1, 1):
            a = x + side * 72
            oval(a, y + 4, 81, 99, CREAM, None)
            oval(a, y - 8, 68, 69, "#ffdf91", INK, 6)
            oval(a + side * 26, y + 68, 20, 9, PINK, None)
        eyes(73, -9, 51, "#9f582e")
        poly(
            [(x - 29, y + 66), (x, y + 91 + 29 * volume), (x + 29, y + 66)],
            "#ed822c",
            INK,
            5,
        )
        if volume > 0.1:
            oval(x, y + 70, 17, 15 * volume, INK, None)
        poly(
            [(x - 27, y + 60), (x, y + 43), (x + 27, y + 60), (x, y + 79)], GOLD, INK, 4
        )
        box(x - 92, y - 165, 184, 64, 15, "#36447a")
        poly(
            [(x - 157, y - 163), (x, y - 211), (x + 157, y - 163), (x, y - 121)],
            "#5268ad",
        )
        stroke(
            [(x, y - 162), (x + 121, y - 144), (x + 127 + 6 * wave, y - 91)], GOLD, 6
        )
        oval(x + 127 + 6 * wave, y - 86, 10, 18, GOLD, INK, 3)
        # Open book and moving wing tips
        for side in [-1, 1]:
            poly(
                [
                    (256, 451),
                    (256 + side * 114, 422),
                    (256 + side * 106, 493),
                    (256, 508),
                ],
                "#34c7a1",
            )
            d.line((256, 444, 256 + side * 103, 418), CREAM, 9)
            oval(256 + side * 114, 460, 32, 22, "#9e75cd")
    elif who == "robot":
        y += int(8 * sin(t * 3))
        box(x - 108, y + 100, 216, 138, 56, "#b1f3ff")
        box(x - 73, y + 154, 146, 49, 22, INK)
        for i in range(-3, 4):
            h = 4 + volume * (12 + 5 * cos(t * 15 + i))
            box(x + i * 17 - 4, y + 178 - h, 8, 2 * h, 4, "#77fdca", None)
        for side in (-1, 1):
            a = x + side * 154
            b = y + 140 + round(23 * sin(t * 4 + side))
            stroke([(x + side * 96, y + 155), (a, b)], INK, 31)
            oval(a, b, 38, 46, "#66d6ec")
            oval(a, b, 16, 19, "#d3fbfc", None)
            box(x + side * 176 - 24, y - 38, 48, 82, 20, "#ffbb4a")
        stroke([(x, y - 100), (x + 12 * wave, y - 166)], INK, 10)
        oval(x + 12 * wave, y - 169, 21, 21, GOLD)
        star(x + 12 * wave, y - 169, 12, WHITE)
        box(x - 171, y - 114, 342, 242, 78, "#87dcf5")
        box(x - 166, y - 108, 332, 200, 67, "#d3fbff", None)
        box(x - 143, y - 86, 286, 183, 52, "#1d3048")
        for side in [-1, 1]:
            a = x + side * 65 + shift
            h = 31 * blink
            box(a - 17, y - h - 6, 34, 2 * h + 3, 16, "#76ffce", None)
            if blink > 0.4:
                oval(a - 4, y - h + 5, 6, 6, WHITE, None)
            box(x + side * 99 - 14, y + 33, 28, 8, 4, "#fd9aa0", None)
        if volume > 0.1:
            oval(x, y + 52, 20, 4 + 16 * volume, "#7effd6", None)
        else:
            d.arc((x - 24, y + 28, x + 24, y + 59), 8, 172, "#7effd6", 6)
    else:
        skin = "#9daaf0"
        oval(256, 461, 131, 98, "#f47a60")
        for side in [-1, 1]:
            a = x + side * (145 + 7 * wave)
            oval(a, y, 85, 116, skin)
            oval(a, y + 6, 63, 88, "#ef9cbe", None)
            oval(256 + side * 118, 454, 40, 39, skin)
        oval(x, y - 7, 148, 144, skin)
        for side in (-1, 1):
            a = x + side * 63
            d.arc((a - 25, y - 79, a + 25, y - 47), 200, 336, INK, 6)
            oval(x + side * 96, y + 51, 23, 10, PINK, None)
        eyes(63, -12, 30, "#6060a2")
        box(x - 123, y - 129, 246, 36, 16, GOLD)
        oval(x - 22, y - 144, 92, 47, "#fa8f5d")
        star(x + 24, y - 138, 24, CREAM)
        mouth(x - 30, y + 95)
        path = [
            (
                x + round(102 * (1 - cos(1.59 * i / 35))),
                y + 35 + round(121 * sin(2 * i / 35) + 14 * wave * (i / 35) ** 3),
            )
            for i in range(36)
        ]
        stroke(path, INK, 62)
        stroke(path, skin, 51)
        for pt in path[5:16:5]:
            a, b = pt
            d.arc((a - 13, b - 4, a + 13, b + 5), 0, 180, "#717ad0", 3)
        oval(*path[-1], 24, 20, skin, INK, 4)
        oval(*path[-1], 10, 7, "#785c9e", None)
        box(201, 434, 110, 66, 17, "#fff6d6")
        oval(256, 467, 22, 22, "#5b91bf")
        oval(251, 462, 7, 7, WHITE, None)
    return im
