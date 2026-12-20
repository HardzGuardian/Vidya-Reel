"""Narrate short captions in a separate process. No shell, network or school data required."""

import json
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

from .speech import captions, synthesize
from .store import ROOT


def narrate(text, language, art, dest, voice="classic", pace=100, scene="none"):
    audio, rate, timeline = synthesize(text, language, voice, pace)
    with tempfile.TemporaryDirectory() as folder:
        tmp = Path(folder)
        with wave.open(str(tmp / "audio.wav"), "wb") as wav:
            wav.setparams((1, 2, rate, 0, "NONE", "NONE"))
            wav.writeframes(audio)
        (tmp / "lines.srt").write_text(captions(timeline), encoding="utf8")
        style = "FontName=Nirmala UI,Fontsize=15,Bold=1,Outline=1,Shadow=0,MarginV=40,Alignment=2"
        filters = f"scale=540:960:force_original_aspect_ratio=increase,crop=540:960,subtitles=lines.srt:force_style='{style}'"
        animated = art == 7
        source = (
            [
                "-f",
                "rawvideo",
                "-pixel_format",
                "rgb24",
                "-video_size",
                "540x960",
                "-framerate",
                "24",
                "-i",
                "pipe:0",
            ]
            if animated
            else [
                "-loop",
                "1",
                "-framerate",
                "24",
                "-i",
                str(ROOT / f"art/portrait{art}.webp"),
            ]
        )
        command = [
            "ffmpeg",
            "-nostdin",
            "-loglevel",
            "error",
            *source,
            "-i",
            "audio.wav",
            "-vf",
            filters,
            "-c:v",
            "libx264",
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
        ]
        if not animated:
            subprocess.run(command, cwd=tmp, check=True, timeout=130)
            return
        from .presenter import frames

        with subprocess.Popen(command, cwd=tmp, stdin=subprocess.PIPE) as encoder:
            try:
                start = (
                    timeline[0][2]
                    if len(timeline) > 1
                    else min(0.85, timeline[0][2] * 0.25)
                )
                for data in frames(audio, rate, scene, start):
                    encoder.stdin.write(data)
                encoder.stdin.close()
                if encoder.wait(timeout=15):
                    raise ValueError("Video encoding failed")
            finally:
                if encoder.poll() is None:
                    encoder.kill()


if __name__ == "__main__":
    narrate(*json.loads(sys.stdin.buffer.read()))
