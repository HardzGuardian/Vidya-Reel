"""Build multi-scene originals and validate exported clips. Never contacts a provider."""

import json
import subprocess
import sys
import time
from pathlib import Path

from school.story import Board, Scene

EXAMPLES = {
    "fractions": (
        "Mathematics",
        "English",
        [
            (
                "cat",
                "host",
                "Sharing a pizza",
                "Four friends share one pizza. Each gets an equal slice.",
            ),
            (
                "owl",
                "fraction",
                "1/4",
                "One slice is one quarter. The four tells us how many equal parts there are.",
            ),
            (
                "robot",
                "fraction",
                "3/4",
                "Now count three slices. That's three quarters of the pizza.",
            ),
            (
                "elephant",
                "question",
                "How much is left?",
                "If three slices are gone, what fraction is left?",
            ),
            (
                "cat",
                "focus",
                "1 out of 4",
                "One slice out of four. That's one quarter.",
            ),
        ],
    ),
    "history": (
        "इतिहास",
        "Hindi",
        [
            (
                "elephant",
                "host",
                "भारत के दो खास दिन",
                "पंद्रह अगस्त और छब्बीस जनवरी में क्या अंतर है?",
            ),
            (
                "owl",
                "timeline",
                "1947 | 1950",
                "भारत को पंद्रह अगस्त उन्नीस सौ सैंतालीस को आज़ादी मिली। छब्बीस जनवरी उन्नीस सौ पचास को संविधान लागू हुआ।",
            ),
            (
                "elephant",
                "compare",
                "स्वतंत्रता दिवस | गणतंत्र दिवस",
                "पहले दिन को स्वतंत्रता दिवस कहते हैं। दूसरे को गणतंत्र दिवस।",
            ),
            (
                "owl",
                "question",
                "संविधान कब लागू हुआ?",
                "अब बताइए, संविधान किस साल लागू हुआ था?",
            ),
        ],
    ),
    "grammar": (
        "मराठी",
        "Marathi",
        [
            ("owl", "host", "क्रियापद ओळखा", "वाक्यात कृती दाखवणारा शब्द कसा शोधायचा?"),
            (
                "cat",
                "focus",
                "मीरा धावते.",
                "मीरा धावते. मीरा काय करते? धावते. हे क्रियापद आहे.",
            ),
            ("owl", "question", "समीर हसतो.", "समीर हसतो. या वाक्यात क्रियापद कोणते?"),
            ("cat", "focus", "हसतो", "बरोबर. हसतो हे क्रियापद आहे."),
        ],
    ),
    "computing": (
        "Computer science",
        "English",
        [
            (
                "robot",
                "host",
                "What is an algorithm?",
                "An algorithm is a set of steps to solve a problem.",
            ),
            (
                "robot",
                "steps",
                "Read two numbers | Add them | Show the sum",
                "Let's build one. Read two numbers, add them, then show the result.",
            ),
            (
                "elephant",
                "focus",
                "7 + 5 = 12",
                "For seven and five, the result is twelve.",
            ),
            (
                "robot",
                "question",
                "8 + 6 = ?",
                "What will your algorithm show for eight and six?",
            ),
        ],
    ),
    "art": (
        "Art and design",
        "English",
        [
            (
                "owl",
                "question",
                "Can you mix light?",
                "What happens when coloured lights overlap?",
            ),
            (
                "robot",
                "colours",
                "",
                "Red, green and blue light combine in pairs. Together, at the right brightness, they can make white.",
            ),
            (
                "owl",
                "focus",
                "Light and paint mix differently",
                "Paint mixes differently. Look for the white centre where the three lights meet.",
            ),
        ],
    ),
    "geography": (
        "Geography",
        "English",
        [
            ("elephant", "host", "A drop's journey", "Where does rain come from?"),
            (
                "cat",
                "evaporation",
                "",
                "The sun warms water. Some of it evaporates into the air.",
            ),
            (
                "owl",
                "water",
                "",
                "Water vapour cools and forms tiny droplets in clouds. When drops grow heavy enough, they fall as rain.",
            ),
            (
                "elephant",
                "steps",
                "Evaporation | Condensation | Rain",
                "Can you trace that journey from the sea back to the land?",
            ),
        ],
    ),
    "music": (
        "Music",
        "English",
        [
            (
                "cat",
                "host",
                "Sound and pitch",
                "Pluck a guitar string. Can you see it move?",
            ),
            (
                "robot",
                "sound",
                "",
                "A vibrating string produces sound waves. Faster vibrations give a higher pitch.",
            ),
            (
                "cat",
                "question",
                "What if it vibrates slower?",
                "What do you hear if the string vibrates more slowly?",
            ),
        ],
    ),
}


def example(key):
    subject, language, scenes = EXAMPLES[key]
    return language, Board(
        subject=subject,
        scenes=[
            Scene(presenter=a, visual=v, label=label, narration=n)
            for a, v, label, n in scenes
        ],
    )


def run():
    target = Path(".vr/stories").resolve()
    target.mkdir(exist_ok=True, parents=True)
    for key in sys.argv[1:] or EXAMPLES:
        start = time.perf_counter()
        language, board = example(key)
        path = target / (key + ".mp4")
        data = [
            board.script,
            language,
            7,
            str(path),
            "neural",
            100,
            "none",
            board.model_dump(),
        ]
        subprocess.run(
            [sys.executable, "-m", "school.render"],
            input=json.dumps(data).encode(),
            check=True,
            timeout=210,
        )
        video, audio = json.loads(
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
        assert video["codec_name"] == "h264" and audio["codec_name"] == "aac"
        length = float(video["duration"])
        assert (video["width"], video["height"]) == (540, 960)
        assert abs(length - float(audio["duration"])) < 0.10 and 4 < length < 90
        print(
            key,
            len(board.scenes),
            "scenes",
            round(length, 1),
            "seconds",
            path.stat().st_size,
            "bytes",
            round(time.perf_counter() - start, 1),
            "render seconds",
            flush=True,
        )


if __name__ == "__main__":
    run()
