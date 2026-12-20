"""Render and inspect original source examples. Uses only local files."""

import json
import subprocess
import sys
from pathlib import Path
from time import perf_counter

from school.concepts import LESSONS
from school.speech import installed

from .test_lessons import SAMPLES


def run():
    target = Path(".vr/samples").resolve()
    target.mkdir(exist_ok=True)
    for lang, scene, _q, line in SAMPLES:
        if (lang, scene) not in [
            ("English", "inertia"),
            ("Hindi", "evaporation"),
            ("Marathi", "plant"),
            ("English", "circuit"),
        ]:
            continue
        if len(sys.argv) > 1 and lang not in sys.argv[1:]:
            continue
        start = perf_counter()
        path = target / (lang + "-" + scene + ".mp4")
        hook, example, *_ = LESSONS[scene][lang]
        voice = "neural" if installed(lang) else "classic"
        data = ["\n".join([hook, line, example]), lang, 7, str(path), voice, 94, scene]
        subprocess.run(
            [sys.executable, "-m", "school.render"],
            input=json.dumps(data).encode(),
            check=True,
            timeout=155,
        )
        streams = json.loads(
            subprocess.check_output(
                [
                    "ffprobe",
                    "-v",
                    "error",
                    "-show_entries",
                    "stream=codec_name,duration,nb_frames,width,height",
                    "-of",
                    "json",
                    str(path),
                ]
            )
        )["streams"]
        video, audio = streams
        assert video["codec_name"] == "h264" and audio["codec_name"] == "aac"
        assert (video["width"], video["height"]) == (540, 960)
        length = float(video["duration"])
        assert abs(length - float(audio["duration"])) < 0.1 and 4 < length < 60
        for i, ts in enumerate([1, length * 0.68]):
            subprocess.run(
                [
                    "ffmpeg",
                    "-v",
                    "error",
                    "-y",
                    "-ss",
                    str(ts),
                    "-i",
                    str(path),
                    "-frames:v",
                    "1",
                    str(path.with_name(path.stem + str(i) + ".png")),
                ],
                check=True,
            )
        print(
            path.name,
            voice,
            round(length, 2),
            "seconds",
            round(perf_counter() - start, 1),
            "render seconds",
            path.stat().st_size,
            "bytes",
            flush=True,
        )


if __name__ == "__main__":
    run()
