"""Sentence-level synthesis for the isolated rendering process."""

import ctypes as ct
import json
import re
from pathlib import Path

import espeakng_loader
import numpy as np

ROOT = Path(__file__).resolve().parents[1] / "models/voices"
VOICES = {"English": "af_heart", "Hindi": "hf_alpha"}
LANG = {"English": b"en-us", "Hindi": b"hi", "Marathi": b"mr"}


def installed(lang):
    if lang == "Marathi":
        return all(
            (ROOT / f).is_file()
            for f in ("mr-model.onnx", "mr-config.json", "mr-mf_asha.pt")
        )
    return lang in VOICES and all(
        (ROOT / name).is_file()
        for name in ("model_quantized.onnx", "tokenizer.json", VOICES[lang] + ".bin")
    )


def phrases(text):
    # Keep a sentence intact through synthesis. Split only unusually long sentences.
    for sentence in re.split(r"(?<=[.!?।])\s+|\n+", text.strip()):
        line = ""
        for word in sentence.split():
            if line and len(line) + len(word) > 178:
                yield line
                line = ""
            line = (line + " " + word).strip()
        if line:
            yield line


def engine(language):
    lib = espeakng_loader.load_library()
    rate = lib.espeak_Initialize(2, 0, espeakng_loader.get_data_path().encode(), 0)
    if rate <= 0 or lib.espeak_SetVoiceByName(LANG[language]) != 0:
        raise ValueError("Voice not installed")
    return lib, rate


def phonemes(lib, text, language):
    lib.espeak_TextToPhonemes.restype = ct.c_char_p
    output = []
    for piece in re.split(r"([,;:.!?।]+)", text):
        if not piece.strip():
            continue
        if piece[0] in ",;:.!?।":
            output.append(piece.replace("।", "."))
            continue
        cursor = ct.c_char_p(piece.encode())
        while cursor.value:
            phones = lib.espeak_TextToPhonemes(ct.byref(cursor), 1, 2)
            if not phones:
                break
            output.append(phones.decode())
    ipa = re.sub(r"\([a-z-]+\)", "", " ".join(output))
    if language == "English":
        for original, replacement in (
            ("tʃ", "ʧ"),
            ("dʒ", "ʤ"),
            ("aɪ", "I"),
            ("aʊ", "W"),
            ("eɪ", "A"),
            ("oʊ", "O"),
            ("ɔɪ", "Y"),
            ("ɚ", "əɹ"),
            ("ɜː", "ɜɹ"),
            ("ː", ""),
        ):
            ipa = ipa.replace(original, replacement)
    return re.sub(r"\s+([,;:.!?])", r"\1", ipa).strip()


def synthesize(text, language, voice, pace, *, actors=None, questions=None):
    lib, rate = engine(language)
    neural = voice == "neural"
    if neural:
        import onnxruntime as ort

        options = ort.SessionOptions()
        options.intra_op_num_threads = 4
        marathi = language == "Marathi"
        session = ort.InferenceSession(
            str(ROOT / ("mr-model.onnx" if marathi else "model_quantized.onnx")),
            options,
            providers=["CPUExecutionProvider"],
        )
        if marathi:
            from zipfile import ZipFile

            # The voicepack contains a single little-endian float tensor. Never unpickle remote data.
            with ZipFile(ROOT / "mr-mf_asha.pt") as z:
                styles = np.frombuffer(z.read("mf_asha/data/0"), dtype="<f4").reshape(
                    510, 256
                )
            vocab = json.loads((ROOT / "mr-config.json").read_text(encoding="utf8"))[
                "vocab"
            ]
        else:
            styles = np.fromfile(
                ROOT / (VOICES[language] + ".bin"), dtype=np.float32
            ).reshape(-1, 256)
            vocab = json.loads((ROOT / "tokenizer.json").read_text(encoding="utf8"))[
                "model"
            ]["vocab"]
        rate = 24000
    else:
        lib.espeak_SetParameter(1, int(150 * pace / 100), 0)
        buf = bytearray()

        @ct.CFUNCTYPE(ct.c_int, ct.c_void_p, ct.c_int, ct.c_void_p)
        def receive(samples, n, _event):
            if samples and n:
                buf.extend(ct.string_at(samples, n * 2))
            return 0

        lib.espeak_SetSynthCallback(receive)
    timeline = []
    audio = bytearray(b"\0\0" * int(0.12 * rate))
    for position, line in enumerate(phrases(text)):
        if neural:
            phones = phonemes(lib, line, language)
            ids = [vocab[p] for p in phones if p in vocab]
            if not 1 <= len(ids) <= 510:
                raise ValueError("Unsupported sentence")
            outputs = session.run(
                None,
                {
                    "input_ids": np.array([[0, *ids, 0]], dtype=np.int64),
                    "style": styles[[min(len(ids), 509) if marathi else len(ids) - 1]],
                    "speed": np.array(
                        [pace / 100 * (1.12 if marathi else 1)], dtype=np.float32
                    ),
                },
            )
            result = outputs[0].flatten()
            if marathi and len(outputs) > 1:
                durations = outputs[1].flatten()
                result = result[
                    int(durations[0]) * 600 : len(result) - int(durations[-1]) * 600
                ]
            pcm = np.clip(result * 32767, -32767, 32767).astype("<i2")
        else:
            buf.clear()
            data = line.encode()
            if lib.espeak_Synth(data, len(data) + 1, 0, 1, 0, 1, None, None) != 0:
                raise ValueError("Speech error")
            pcm = np.frombuffer(bytes(buf), dtype="<i2")
        audible = np.flatnonzero(np.abs(pcm.astype(np.int32)) > 75)
        if not len(audible):
            if actors:
                raise ValueError("Unable to narrate this scene")
            continue
        pcm = pcm[max(0, audible[0] - rate // 25) : audible[-1] + rate // 12]
        if actors:
            # Small pitch and tempo differences while retaining the chosen language model.
            factor = {"cat": 1.04, "owl": 0.96, "elephant": 0.90, "robot": 1.08}[
                actors[position]
            ]
            pcm = np.interp(
                np.arange(0, len(pcm), factor), np.arange(len(pcm)), pcm
            ).astype("<i2")
        start = len(audio) // 2
        audio.extend(pcm.tobytes())
        timeline.append((line, start / rate, len(audio) / (2 * rate)))
        gap = 0.42 if line.endswith("?") else 0.25
        if questions and position in questions:
            gap = 1.6
        audio.extend(b"\0\0" * int(rate * gap))
    if not timeline:
        raise ValueError("No spoken words")
    # A common gain preserves emphasis between phrases and leaves headroom for AAC.
    pcm = np.frombuffer(audio, dtype="<i2").astype(np.float32)
    pcm *= min(3, 28500 / max(1, float(np.abs(pcm).max())))
    return pcm.astype("<i2").tobytes(), rate, timeline


def captions(timeline):
    def stamp(seconds):
        ms = round(seconds * 1000)
        return f"00:{ms // 60000:02}:{ms // 1000 % 60:02},{ms % 1000:03}"

    subs = []
    for sentence, begin, end in timeline:
        words = sentence.split()
        groups = []
        while words:
            block = [words.pop(0)]
            while (
                words
                and len(" ".join(block)) + 1 + len(words[0]) <= 36
                and len(block) < 7
            ):
                block.append(words.pop(0))
            if len(words) == 1 and len(block) > 2:
                words.insert(0, block.pop())
            groups.append(" ".join(block))
        weights = [max(len(s), 9) for s in groups]
        for i, group in enumerate(groups):
            start = begin + (end - begin) * sum(weights[:i]) / sum(weights)
            stop = begin + (end - begin) * sum(weights[: i + 1]) / sum(weights)
            safe = re.sub(r"[{}<>\\]", "", group)
            subs.append(
                f"{len(subs) + 1}\n{stamp(start)} --> {stamp(stop)}\n{safe}\n\n"
            )
    return "".join(subs)
