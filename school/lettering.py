"""Shape on-screen teaching text in Latin and Devanagari before compositing."""

import os
import re
from functools import lru_cache
from pathlib import Path
from threading import Lock

import freetype
import uharfbuzz as hb
from PIL import Image, ImageChops

_lock = Lock()


@lru_cache(maxsize=2)
def font(dev):
    path = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
    file = path / ("Nirmala.ttc" if dev else "arialbd.ttf")
    index = 1 if dev else 0
    face = freetype.Face(str(file), index)
    face.set_pixel_sizes(0, 64)
    shaped = hb.Font(hb.Face(file.read_bytes(), index))
    shaped.scale = (4096, 4096)
    return shaped, face


@lru_cache(maxsize=512)
def strip(text):
    with _lock:
        x = 0
        glyphs = []
        for run in re.findall(
            r"[\u0900-\u097f\u200c\u200d]+|[^\u0900-\u097f\u200c\u200d]+", text
        ):
            f, face = font(ord(run[0]) >= 0x900 and ord(run[0]) <= 0x97F)
            buf = hb.Buffer()
            buf.add_str(run)
            buf.guess_segment_properties()
            hb.shape(f, buf)
            for g, pos in zip(buf.glyph_infos, buf.glyph_positions, strict=True):
                face.load_glyph(g.codepoint, freetype.FT_LOAD_RENDER)
                slot = face.glyph
                b = slot.bitmap
                if b.width and b.rows:
                    tile = Image.frombytes("L", (b.width, b.rows), bytes(b.buffer))
                    glyphs.append(
                        (
                            tile,
                            round(x + pos.x_offset / 64) + 24 + slot.bitmap_left,
                            100 - round(pos.y_offset / 64) - slot.bitmap_top,
                        )
                    )
                x += pos.x_advance / 64
        layer = Image.new("L", (max(1, round(x) + 60), 150))
        for tile, a, b in glyphs:
            prev = layer.crop((a, b, a + tile.width, b + tile.height))
            layer.paste(ImageChops.lighter(prev, tile), (a, b))
        return layer.crop(layer.getbbox() or (0, 0, 1, 1))


@lru_cache(maxsize=192)
def fitted(text, w, h, size):
    words = text.split()
    if not words:
        return Image.new("L", (1, 1))
    lines = []
    for word in words:
        if not lines or strip(lines[-1] + " " + word).width * size > 64 * w:
            lines.append(word)
        else:
            lines[-1] += " " + word
    masks = [strip(line) for line in lines]
    width = max(x.width for x in masks)
    height = sum(x.height for x in masks) + (len(lines) - 1) * 20
    block = Image.new("L", (width, height))
    top = 0
    for mask in masks:
        block.paste(mask, ((width - mask.width) // 2, top))
        top += mask.height + 20
    factor = min(size / 64, w / width, h / height)
    return block.resize(
        (max(1, round(width * factor)), max(1, round(height * factor))),
        Image.Resampling.LANCZOS,
    )


def write(im, text, x, y, w, h, size, color):
    mask = fitted(text, w, h, size)
    left, top = round(x - mask.width / 2), round(y - mask.height / 2)
    im.paste(color, (left, top, left + mask.width, top + mask.height), mask)
