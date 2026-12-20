"""Narrate short captions in a separate process. No shell, network or school data required."""

import ctypes as ct
import json
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import espeakng_loader

from .store import ROOT


def narrate(text, language, art, dest):
    engine = espeakng_loader.load_library()
    rate = engine.espeak_Initialize(2, 0, espeakng_loader.get_data_path().encode(), 0)
    if (
        rate <= 0
        or engine.espeak_SetVoiceByName(
            {"English": b"en", "Hindi": b"hi", "Marathi": b"mr"}[language]
        )
        != 0
    ):
        raise ValueError("Unsupported language")
    engine.espeak_SetParameter(1, 150, 0)
    audio = bytearray()

    @ct.CFUNCTYPE(ct.c_int, ct.c_void_p, ct.c_int, ct.c_void_p)
    def receive(buf, n, _event):
        if buf and n:
            audio.extend(ct.string_at(buf, n * 2))
        return 0

    engine.espeak_SetSynthCallback(receive)
    with tempfile.TemporaryDirectory() as folder:
        tmp = Path(folder)
        chunks = []
        for word in text.replace("{", "").replace("}", "").replace("\\", "").split():
            if (
                not chunks
                or len(chunks[-1]) + len(word) > 39
                or chunks[-1].endswith((".", "?", "!", "।"))
            ):
                chunks.append(word)
            else:
                chunks[-1] += " " + word

        def stamp():
            ms = int(len(audio) * 500 / rate)
            return f"00:{ms // 60000:02}:{ms // 1000 % 60:02},{ms % 1000:03}"

        subs = []
        for i, chunk in enumerate(chunks):
            start = stamp()
            line = chunk.encode()
            if engine.espeak_Synth(line, len(line) + 1, 0, 1, 0, 1, None, None) != 0:
                raise ValueError("Speech error")
            subs.append(f"{i + 1}\n{start} --> {stamp()}\n{chunk}\n\n")
        if len(audio) < rate:
            raise ValueError("Empty audio")
        with wave.open(str(tmp / "audio.wav"), "wb") as wav:
            wav.setparams((1, 2, rate, 0, "NONE", "NONE"))
            wav.writeframes(audio)
        (tmp / "lines.srt").write_text("".join(subs), encoding="utf8")
        style = "FontName=Nirmala UI,Fontsize=17,Bold=1,Outline=1,Shadow=0,MarginV=36,Alignment=2"
        filters = f"scale=540:960:force_original_aspect_ratio=increase,crop=540:960,subtitles=lines.srt:force_style='{style}'"
        subprocess.run(
            [
                "ffmpeg",
                "-nostdin",
                "-loglevel",
                "error",
                "-loop",
                "1",
                "-framerate",
                "24",
                "-i",
                str(ROOT / f"art/portrait{art}.webp"),
                "-i",
                "audio.wav",
                "-vf",
                filters,
                "-c:v",
                "libx264",
                "-tune",
                "stillimage",
                "-preset",
                "veryfast",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
                "-movflags",
                "+faststart",
                "-shortest",
                "-y",
                str(dest),
            ],
            cwd=tmp,
            check=True,
            timeout=130,
        )


if __name__ == "__main__":
    narrate(*json.loads(sys.stdin.buffer.read()))
