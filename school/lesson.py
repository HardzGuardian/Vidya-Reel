"""Plan a short lesson around a sentence copied from a reviewed class passage."""

import random
import re
import unicodedata

from .concepts import LESSONS

# Both topic and supporting vocabulary must occur in the same sentence.
RULES = {
    "inertia": (
        r"\binertia\b|जडत्व|जड़त्व|जड़त्व",
        r"motion|rest|moving|velocity|गति|गती|वेग|स्थित",
    ),
    "evaporation": (
        r"\bevaporat|वाष्पीकरण|बाष्पीभवन",
        r"vapou?r|liquid|water|gas|पानी|पाणी|भाप|वाफ|द्रव",
    ),
    "circuit": (r"\bcircuit|परिपथ", r"current|charge|path|धारा|प्रवाह|मार्ग"),
    "plant": (
        r"photosynth|प्रकाश\s*संश्लेषण",
        r"sugar|light|energy|glucose|carbon|साखर|शर्करा|ऊर्जा|कार्बन|ग्लुकोज|ग्लूकोज",
    ),
}


def normalize(text):
    return unicodedata.normalize("NFC", text).casefold()


def matches(pattern, line):
    return re.search(normalize(pattern), normalize(line)) is not None


def concept(line):
    return next(
        (
            key
            for key, (term, support) in RULES.items()
            if matches(term, line) and matches(support, line)
        ),
        None,
    )


def tokens(text):
    return re.findall(r"[a-zA-Z\u0900-\u0963]{2,}", text)


def useful(text):
    words = tokens(text)
    return (
        len(words) >= 4
        and len(set(words)) >= 3
        and text.count("�") < 2
        and len("".join(words)) >= len(text) * 0.45
        and not text.strip().endswith("?")
    )


def evidence(question, body):
    # Avoid treating a chapter heading or a line of OCR noise as an explanation.
    candidates = [
        s.strip() for s in re.split(r"(?<=[.!?।])\s+", body) if useful(s.strip())
    ]
    if not candidates:
        return []
    requested = {k for k, (term, _) in RULES.items() if matches(term, question)}
    if requested:
        direct = [s for s in candidates if concept(s) in requested]
        if direct:
            return direct
        if not any(any(matches(RULES[k][0], s) for k in requested) for s in candidates):
            return []
    return candidates


def exercise(question, line, body):
    stop = set(
        "which where whose these those that this their through them when have with into such than what from about explain makes there they also each only being called using occurs वस्तूच्या होता होती होते असते आहे आणि त्याला अपने होता होती इसके द्वारा करते लिए इसमें".split()
    )

    def terms(s):
        return [w for w in tokens(s) if len(w) >= 4 and normalize(w) not in stop]

    prompt = set(map(normalize, terms(question)))
    words = terms(line)
    if not words or len(line) > 215:
        return None
    key = max(words, key=lambda w: (normalize(w) in prompt, len(w)))
    # Replace complete terms only, including repeated occurrences.
    blank = re.sub(
        r"(?<![\w\u0900-\u0963])" + re.escape(key) + r"(?![\w\u0900-\u0963])",
        "____",
        line,
        flags=re.I,
    )
    if "____" not in blank:
        return None
    options = {normalize(key): key}
    for word in terms(body):
        options.setdefault(normalize(word), word)
    if len(options) < 3:
        return None
    return quiz(blank, list(options.values())[:3], line, "Recall")


def quiz(question, options, explanation, kind):
    choices = list(options)
    random.SystemRandom().shuffle(choices)
    return dict(
        question=question,
        A=choices[0],
        B=choices[1],
        C=choices[2],
        correct=choices.index(options[0]),
        explanation=explanation,
        kind=kind,
    )


def plan(src, question, result):
    hit = result["sources"][0]
    lang = src["language"]
    line = result["answer"]
    scene = concept(line)
    recall = exercise(question, line, hit["text"])
    quizzes = []
    if scene:
        hook, example, q, choices, feedback = LESSONS[scene][lang]
        quizzes.append(quiz(q, choices, feedback, "Apply"))
        parts = [hook, line, example]
    else:
        intro, end = {
            "English": (
                "What does this mean?",
                "Can you explain it in your own words?",
            ),
            "Marathi": ("याचा अर्थ काय?", "हे तुमच्या शब्दांत सांगता येईल का?"),
            "Hindi": ("इसका क्या अर्थ है?", "क्या आप इसे अपने शब्दों में समझा सकते हैं?"),
        }[lang]
        hook = question if question.endswith("?") and len(question) <= 95 else intro
        # Use the supplied topic in place of a generic opening when it is short.
        topic = re.sub(
            r"^Explain\s+|\s+को समझाइए$|\s+समजावून सांगा$", "", question, flags=re.I
        ).strip(" .।")
        if hook == intro and 1 < len(topic) <= 52 and not re.search(r"[?!\n]", topic):
            hook = {
                "English": f"What do you know about {topic}?",
                "Hindi": f"{topic} के बारे में आप क्या जानते हैं?",
                "Marathi": f"{topic} बद्दल तुम्हाला काय माहीत आहे?",
            }[lang]
        parts = [hook, line]
        # A concrete example must come directly after the explanation on the same page.
        sentences = re.split(r"(?<=[.!?।])\s+", hit["text"].strip())
        if line in sentences:
            following = sentences[sentences.index(line) + 1 :][:1]
            if (
                following
                and useful(following[0])
                and len(following[0]) <= 200
                and re.match(
                    r"for (?:example|instance)\b|उदाहरण|उदाहरणार्थ|मिसाल",
                    following[0],
                    re.I,
                )
            ):
                parts.append(following[0])
        parts.append(end)
    if recall:
        quizzes.append(recall)
    script = "\n".join(parts)
    result["script"] = (
        script
        if len(script) <= 750 and all(len(p) <= 500 for p in parts)
        else (line if len(line) <= 500 else "")
    )
    result["scene"] = scene or "none"
    result["quizzes"] = quizzes
    result["draft"] = dict(
        title=question[:90],
        chapter=src["title"],
        subject=src["subject"],
        language=lang,
        class_id=src["class_id"],
        source=f"{src['title']} · {src['edition']} · p. {hit['page']}",
        passage=hit["id"],
        **(quizzes[0] if quizzes else {"explanation": line[:600]}),
    )
    return result
