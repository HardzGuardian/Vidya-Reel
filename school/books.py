import io
import math
import random
import re
import subprocess
from collections import Counter
from typing import Literal

import pymupdf
from fastapi import APIRouter, Depends, Form, HTTPException, UploadFile
from PIL import Image, ImageOps
from pydantic import BaseModel, Field

import rag

from .auth import audit, database, require, teacher, user
from .store import ROOT

router = APIRouter(prefix="/api/books")


def extract(data, lang):
    def ocr(png):
        code = {"English": "eng", "Marathi": "mar", "Hindi": "hin"}[lang]
        return subprocess.run(
            ["node", str(ROOT / "ocr.cjs"), code],
            input=png,
            capture_output=True,
            cwd=ROOT,
            check=True,
            timeout=50,
        ).stdout.decode("utf8")

    if data.startswith(b"%PDF"):
        with pymupdf.open(stream=data, filetype="pdf") as doc:
            if len(doc) > 50:
                raise ValueError
            pages = []
            for page in doc:
                text = page.get_text(sort=True)
                if len(text.strip()) < 15 or text.count("\ufffd") > len(text) * 0.06:
                    scale = min(2.5, 2100 / max(page.rect.width, page.rect.height))
                    text = ocr(
                        page.get_pixmap(matrix=pymupdf.Matrix(scale, scale)).tobytes(
                            "png"
                        )
                    )
                pages.append(text)
    else:
        im = Image.open(io.BytesIO(data))
        if im.width * im.height > 20000000:
            raise ValueError
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((2100, 2100))
        out = io.BytesIO()
        im.save(out, "PNG")
        pages = [ocr(out.getvalue())]
    return [p.strip() for p in pages]


def permission(u):
    if u["role"] == "teacher":
        return " c.teacher=%s ", (u["id"],)
    if u["role"] == "admin":
        return " true ", ()
    return (
        """b.shared AND exists(select 1 from members m join accounts a on a.id=c.teacher
      where m.class_id=c.id and m.active and a.status='active' and m.student=%s)""",
        (u["id"],),
    )


def available(db, u, bid=None):
    where, p = permission(u)
    if bid is not None:
        where += " and b.id=%s"
        p += (bid,)
    return db.execute(
        "select b.*,c.title as class_name from books b join classes c on b.class_id=c.id where "
        + where
        + " order by b.id desc",
        p,
    ).fetchall()


def book(db, u, bid):
    rows = available(db, u, bid)
    require(rows, "Source unavailable.", 404)
    return rows[0]


@router.get("")
def library(db=Depends(database), u=Depends(user)):
    return available(db, u)


@router.post("/extract")
def scan(
    file: UploadFile,
    language: Literal["English", "Marathi", "Hindi"] = Form(),
    u=teacher,
):
    raw = file.file.read(15728641)
    require(len(raw) <= 15728640, "Use a file under 15 MB.", 400)
    try:
        pages = extract(raw, language)
    except Exception:
        raise HTTPException(
            400, "Upload a clear image or a PDF of up to 50 pages."
        ) from None
    require(pages and len("".join(pages)) <= 100000, "Select a shorter chapter.", 400)
    return {"pages": pages}


class Source(BaseModel):
    title: str = Field(min_length=2, max_length=100)
    edition: str = Field(min_length=1, max_length=90)
    class_id: int
    subject: str = Field(min_length=2, max_length=60)
    language: Literal["English", "Hindi", "Marathi"]
    pages: list[str] = Field(min_length=1, max_length=50)


@router.post("")
def index(x: Source, u=teacher, db=Depends(database)):
    require(
        db.execute(
            "select 1 from classes where teacher=%s and id=%s", (u["id"], x.class_id)
        ).fetchone()
    )
    require(
        12 <= sum(len(p.strip()) for p in x.pages) <= 100000,
        "Check extracted text. Use 12–100,000 characters.",
        400,
    )
    parts = list(rag.chunks(x.pages))
    require(0 < len(parts) <= 900, "Check the page text or use fewer pages.", 400)
    row = db.execute(
        "insert into books(title,edition,subject,language,class_id) values(%s,%s,%s,%s,%s) returning id",
        (x.title, x.edition, x.subject, x.language, x.class_id),
    ).fetchone()
    for i, p in enumerate(x.pages, 1):
        db.execute("insert into pages values(%s,%s,%s)", (row["id"], i, p))
    for offset in range(0, len(parts), 16):
        batch = parts[offset : offset + 16]
        vectors = rag.embed([p[1] for p in batch])
        with db.cursor() as cur:
            cur.executemany(
                "insert into passages(book,page,body,embedding) values(%s,%s,%s,%s::vector)",
                [
                    (row["id"], p, text, str(v.tolist()))
                    for (p, text), v in zip(batch, vectors, strict=False)
                ],
            )
    # Give the teacher a starting prompt even when the photo has no heading.
    lines = [
        v.strip()
        for v in re.split(r"[\n.!?।]+", "\n".join(x.pages))
        if len(v.strip()) >= 4
    ]
    topic = next((v for v in lines if 4 <= len(v) <= 58), x.title)[:58]
    if x.language == "English":
        topic = re.split(r"\s+(?:is|are|refers to|means)\s+", topic, flags=re.I)[0]
    row["suggestion"] = {
        "English": f"Explain {topic}",
        "Hindi": f"{topic} को समझाइए",
        "Marathi": f"{topic} समजावून सांगा",
    }[x.language]
    return row


class Share(BaseModel):
    shared: bool


@router.put("/{bid}")
def share(bid: int, x: Share, u=teacher, db=Depends(database)):
    book(db, u, bid)
    db.execute("update books set shared=%s where id=%s", (x.shared, bid))
    audit(db, u, "source.share." + str(x.shared), bid)
    return {"ok": True}


@router.delete("/{bid}")
def remove(bid: int, u=teacher, db=Depends(database)):
    book(db, u, bid)
    db.execute("delete from books where id=%s", (bid,))
    audit(db, u, "source.remove", bid)
    return {"ok": True}


@router.get("/{bid}/pages/{page}")
def read(bid: int, page: int, u=Depends(user), db=Depends(database)):
    book(db, u, bid)
    row = db.execute(
        "select body from pages where book=%s and page=%s", (bid, page)
    ).fetchone()
    require(row, "Page missing.", 404)
    return row


def search(db, bid, question):
    keys = set(rag.words(question))
    if not keys:
        return []
    v = rag.embed([question])[0]
    rows = db.execute(
        "select id,page,body,1-(embedding <=> %s::vector) as sim from passages where book=%s",
        (str(v.tolist()), bid),
    ).fetchall()
    counts = [Counter(rag.words(r["body"])) for r in rows]
    df = Counter(w for cnt in counts for w in cnt)
    size = max(1, len(rows))
    avg = max(1, sum(sum(c.values()) for c in counts) / size)
    matched = []
    for row, f in zip(rows, counts, strict=False):
        length = sum(f.values()) / avg
        bm = sum(
            math.log(1 + (size - df[k] + 0.5) / (df[k] + 0.5))
            * f[k]
            * 2.2
            / (f[k] + 1.2 * (0.25 + 0.75 * length))
            for k in keys
            if k in f
        )
        overlap = len(keys & f.keys()) / len(keys)
        sim = row["sim"]
        if (
            sim >= 0.65
            or (overlap >= 0.25 and sim >= 0.53)
            or (overlap >= 0.5 and sim >= 0.25)
        ):
            matched.append(
                dict(
                    id=row["id"],
                    page=row["page"],
                    text=row["body"],
                    score=0.64 * sim + 0.21 * overlap + 0.15 * bm / (1 + bm),
                )
            )
    return sorted(matched, key=lambda x: -x["score"])[:3]


class Query(BaseModel):
    question: str = Field(min_length=2, max_length=320)


@router.post("/{bid}/ask")
def ask(bid: int, x: Query, u=Depends(user), db=Depends(database)):
    src = book(db, u, bid)
    hits = search(db, bid, x.question)
    require(
        hits, "No supporting passage found. Try a different chapter or question.", 422
    )
    result = rag.quoted_answer(x.question, hits)
    if u["role"] == "teacher":
        line = result["answer"]
        terms = sorted(
            set(re.findall(r"[a-zA-Z\u0900-\u0963]{4,}", line)), key=len, reverse=True
        )
        # Prefer a term the teacher used in the prompt to an arbitrary long word.
        question_words = {
            w.casefold() for w in re.findall(r"[a-zA-Z\u0900-\u0963]{4,}", x.question)
        }
        key = next(
            (w for w in terms if w.casefold() in question_words),
            terms[0] if terms else "",
        )
        other = [
            w
            for w in dict.fromkeys(
                re.findall(r"[a-zA-Z\u0900-\u0963]{4,}", hits[0]["text"])
            )
            if w.casefold() != key.casefold()
        ]
        choices = [key, *(other + ["", ""])[:2]]
        random.SystemRandom().shuffle(choices)
        intro, outro = {
            "English": ("Quick question!", "Ready? Try the quiz."),
            "Marathi": ("एक छोटासा प्रश्न!", "आता प्रश्न सोडवून पाहा."),
            "Hindi": ("एक छोटा सा सवाल!", "अब सवाल का जवाब दीजिए।"),
        }[src["language"]]
        hook = (
            f"{intro} {x.question.strip()} " if x.question.strip().endswith("?") else ""
        )
        script = f"{hook}{line} {outro}"
        result["script"] = script if len(script) <= 500 else line[:500]
        result["draft"] = dict(
            title=x.question[:90],
            subject=src["subject"],
            language=src["language"],
            class_id=src["class_id"],
            source=f"{src['title']} · {src['edition']} · p. {hits[0]['page']}",
            passage=hits[0]["id"],
            explanation=line[:600],
            question=line.replace(key, "____", 1) if key and len(line) <= 215 else "",
            A=choices[0],
            B=choices[1],
            C=choices[2],
            correct=choices.index(key),
        )
    return result
