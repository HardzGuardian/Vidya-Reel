"""Subject-independent storyboard planning. No new claims are added to a script."""

import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .lesson import concept

Cast = Literal["cat", "owl", "robot", "elephant"]
Visual = Literal[
    "host",
    "focus",
    "question",
    "compare",
    "steps",
    "timeline",
    "fraction",
    "angle",
    "water",
    "sound",
    "colours",
    "inertia",
    "plant",
    "evaporation",
    "circuit",
]


def fraction(text):
    match = re.fullmatch(r"\s*(\d{1,2})\s*/\s*(\d{1,2})\s*", text)
    if match:
        a, b = map(int, match.groups())
        if 0 < a <= b <= 16:
            return a, b
    return None


def angle(text):
    value = text.removesuffix("°").strip()
    return int(value) if value.isdecimal() and 0 < int(value) <= 180 else None


class Scene(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    presenter: Cast = "cat"
    visual: Visual = "host"
    narration: str = Field(min_length=1, max_length=500)
    label: str = Field(default="", max_length=96)

    @model_validator(mode="after")
    def valid(self):
        if not any(ch.isalpha() or ch.isdecimal() for ch in self.narration):
            raise ValueError("Add spoken words to each scene.")
        if max(map(len, self.narration.split())) > 35:
            raise ValueError("Split long words before rendering.")
        if self.visual == "fraction" and not fraction(self.label):
            raise ValueError(
                "Use a fraction between 1/16 and 1 with up to 16 equal parts, such as 3/4."
            )
        if self.visual == "angle" and not angle(self.label):
            raise ValueError("Use a whole angle from 1 to 180 degrees.")
        if self.visual in ("compare", "steps", "timeline"):
            parts = self.label.split("|")
            if not 2 <= len(parts) <= (2 if self.visual == "compare" else 4) or any(
                not p.strip() or len(p.strip()) > 36 for p in parts
            ):
                raise ValueError(
                    "Separate short items with |. Use two for comparison or two to four for a sequence."
                )
        if self.visual in ("focus", "question") and not self.label:
            raise ValueError("Enter a short heading.")
        return self


class Board(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    subject: str = Field(min_length=1, max_length=60)
    scenes: list[Scene] = Field(min_length=1, max_length=8)

    @property
    def script(self):
        return "\n".join(s.narration for s in self.scenes)

    @model_validator(mode="after")
    def valid(self):
        if len(self.script) > 750:
            raise ValueError("Keep all scenes together under 751 characters.")
        return self


class Plan(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    subject: str = Field(min_length=1, max_length=60)
    title: str = Field(default="", max_length=90)
    script: str = Field(min_length=1, max_length=750)
    presenter: Cast | None = None


def presenter_for(subject: str, visual: str, host: Cast | None) -> Cast:
    """Keep a host for the introduction and questions. Bring in a specialist for diagrams."""
    if visual in {"fraction", "angle", "circuit", "inertia", "steps", "sound"}:
        return "robot"
    if visual in {"water", "plant", "evaporation", "colours"}:
        return "elephant"
    if visual in {"timeline", "compare"}:
        return "owl"
    if host:
        return host
    for pattern, who in [
        (r"math|computer|computing|coding|physics|गणित|संगणक|कंप्यूटर|भौतिक", "robot"),
        (r"history|literature|social|civics|इतिहास|नागरिक|साहित्य", "owl"),
        (r"geography|biology|environment|\bart\b|भूगोल|पर्यावरण|कला|जीव", "elephant"),
    ]:
        if re.search(pattern, subject, re.I):
            return who
    return "cat"


def short(text, limit=60):
    if len(text) <= limit:
        return text
    return (text[: limit - 1].rsplit(" ", 1)[0] or text[: limit - 1]) + "…"


def scene_idea(line, index, title):
    if line.endswith("?"):
        return "question", short(line, 96)
    demo = concept(line)
    if demo:
        return demo, ""
    ratio = re.search(r"(?<![\d./])(\d{1,2}\s*/\s*\d{1,2})(?![\d/]|\.\d)", line)
    if ratio and fraction(ratio[1]):
        return "fraction", ratio[1]
    degrees = re.search(
        r"(?<![\d.])(\d{1,3})\s*(?:°(?![CF])|degrees?\b|अंश|डिग्री)", line, re.I
    )
    if degrees and angle(degrees[1]) and re.search("angle|कोन|कोण", line, re.I):
        return "angle", degrees[1]
    for kind, pattern in [
        ("sound", r"sound waves?|vibrat(?:e|ing|ion)|ध्वनि|ध्वनी|कंपन"),
        ("water", r"water cycle|जलचक्र|जल चक्र"),
        ("colours", r"additive colo[u]?r|\bRGB\b"),
    ]:
        if re.search(pattern, line, re.I):
            return kind, ""
    years = list(dict.fromkeys(re.findall(r"\b[12]\d{3}\b", line)))
    if 2 <= len(years) <= 4:
        return "timeline", " | ".join(sorted(years))
    steps = [s.strip() for s in re.split(r"→|->", line)]
    if 2 <= len(steps) <= 4 and all(0 < len(s) <= 22 for s in steps):
        return "steps", " | ".join(steps)
    if index == 0:
        return "host", short(title, 45)
    term = re.split(r"\s+(?:is|means|are|refers to|म्हणजे|अर्थ)\s+", line, flags=re.I)[0]
    return "focus", short(term if len(term) < len(line) else line, 58)


def arrange(data: Plan):
    # Explicit lines preserve a teacher's chosen grouping, including multi-sentence examples.
    segments = [s.strip() for s in data.script.splitlines() if s.strip()]
    if len(segments) == 1:
        segments = re.split(r"(?<=[.!?।])\s+", segments[0])
    if len(segments) > 8:
        segments = segments[:7] + [" ".join(segments[7:])]
    scenes = []
    for i, line in enumerate(segments):
        kind, label = scene_idea(line, i, data.title)
        if kind == "focus" and (
            label.casefold() in ("this", "that", "it", "they", "these", "there")
            or len(label) < 2
        ):
            label = short(line, 58)
        scenes.append(
            Scene(
                visual=kind,
                label=label,
                narration=line,
                presenter=presenter_for(data.subject, kind, data.presenter),
            )
        )
    return Board(subject=data.subject, scenes=scenes)
