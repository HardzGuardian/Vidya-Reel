import json
import logging
import subprocess
import sys
import threading
import time
import uuid
from io import BytesIO
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import FileResponse
from psycopg.types.json import Jsonb
from pydantic import BaseModel, Field, ValidationError

from .auth import database, require, teacher
from .speech import LANG, installed
from .store import MEDIA, ROOT, connect
from .story import Board, Cast, Plan, arrange

router = APIRouter(prefix="/api/renders")
wake = threading.Event()


class Render(BaseModel):
    script: str = Field(min_length=6, max_length=750)
    storyboard: Board | None = None
    language: Literal["English", "Marathi", "Hindi"]
    artwork: int = Field(ge=0, le=7)
    voice: Literal["classic", "neural"] = "classic"
    pace: int = Field(default=100, ge=85, le=115)
    scene: Literal["none", "inertia", "evaporation", "circuit", "plant"] = "none"


@router.get("/voices")
def voices(u=teacher):
    return [lang for lang in LANG if installed(lang)]


@router.post("/plan")
def plan(x: Plan, u=teacher):
    try:
        return arrange(x)
    except ValidationError as err:
        raise HTTPException(422, err.errors()[0]["msg"]) from None


@router.get("/characters/{who}")
def portrait(who: Cast, u=teacher):
    from .cast import character

    buf = BytesIO()
    character(who, 0.2, 0.3).resize((196, 196)).save(buf, format="PNG")
    return Response(buf.getvalue(), media_type="image/png")


@router.post("/preview")
def preview(board: Board, position: int = 0, u=teacher):
    from .sequence import compose

    require(0 <= position < len(board.scenes), "Choose a scene.", 422)
    im = compose(
        board.scenes[position],
        board.subject,
        position,
        len(board.scenes),
        0.9,
        0.78,
        0.4,
    )
    buf = BytesIO()
    im.crop((0, 0, 540, 670)).resize((324, 402)).save(buf, format="PNG")
    return Response(buf.getvalue(), media_type="image/png")


def output(jid):
    return MEDIA / f"render-{jid}.mp4"


@router.post("")
def submit(x: Render, u=teacher, db=Depends(database)):
    if x.storyboard:
        require(
            x.artwork == 7 and x.scene == "none",
            "Choose either a storyboard or an illustration.",
            422,
        )
        require(
            x.script == x.storyboard.script,
            "Review the narration after editing your scenes.",
            422,
        )
    else:
        require(len(x.script) <= 500, "Use the storyboard for longer scripts.", 422)
    board = Jsonb(x.storyboard.model_dump()) if x.storyboard else None
    require(any(t.isalpha() for t in x.script), "Enter text to narrate.", 400)
    require(
        x.voice == "classic" or installed(x.language),
        "This neural voice is unavailable. Choose Standard.",
        422,
    )
    require(
        x.artwork == 7 or x.scene == "none",
        "Choose the animated presenter to show an experiment.",
        422,
    )
    require(
        max(map(len, x.script.split())) <= 35,
        "Split long words or links before rendering.",
        422,
    )
    db.execute("select pg_advisory_xact_lock(%s)", (u["id"],))
    existing = db.execute(
        """select id,state from render_jobs where teacher=%s and script=%s
        and language=%s and artwork=%s and voice=%s and pace=%s and scene=%s and version=3 and storyboard is not distinct from %s::jsonb and state!='failed' order by created_at desc limit 1""",
        (u["id"], x.script, x.language, x.artwork, x.voice, x.pace, x.scene, board),
    ).fetchone()
    if existing and (existing["state"] != "ready" or output(existing["id"]).is_file()):
        return existing
    require(
        db.execute(
            "select count(*) n from render_jobs where teacher=%s and state in ('queued','rendering')",
            (u["id"],),
        ).fetchone()["n"]
        < 3,
        "Please wait for your existing renders.",
        429,
    )
    row = db.execute(
        "insert into render_jobs(id,teacher,script,language,artwork,voice,pace,scene,version,storyboard) values(%s,%s,%s,%s,%s,%s,%s,%s,3,%s) returning id,state",
        (
            uuid.uuid4(),
            u["id"],
            x.script,
            x.language,
            x.artwork,
            x.voice,
            x.pace,
            x.scene,
            board,
        ),
    ).fetchone()
    db.commit()
    wake.set()
    return row


@router.get("")
def recent(u=teacher, db=Depends(database)):
    return db.execute(
        "select id,state,script,language,artwork,voice,pace,scene,storyboard from render_jobs where teacher=%s order by created_at desc limit 12",
        (u["id"],),
    ).fetchall()


@router.get("/{jid}")
def status(jid: uuid.UUID, u=teacher, db=Depends(database)):
    row = db.execute(
        "select id,state from render_jobs where id=%s and teacher=%s", (jid, u["id"])
    ).fetchone()
    require(row, "Render not found.", 404)
    return row


@router.get("/{jid}/video")
def clip(jid: uuid.UUID, u=teacher, db=Depends(database)):
    require(
        status(jid, u, db)["state"] == "ready" and output(jid).is_file(),
        "Video unavailable.",
        404,
    )
    return FileResponse(output(jid), media_type="video/mp4")


def process_one():
    with connect() as db:
        db.execute("""update render_jobs set state=case when attempts<3 then 'queued' else 'failed' end
         where state='rendering' and started<now()-interval '4 minutes'""")
        job = db.execute("""update render_jobs set state='rendering',started=now(),attempts=attempts+1 where id=(
          select id from render_jobs where state='queued' order by created_at for update skip locked limit 1) returning *""").fetchone()
    if not job:
        return False
    jid = job["id"]
    try:
        data = [
            job["script"],
            job["language"],
            job["artwork"],
            str(output(jid)),
            job["voice"],
            job["pace"],
            job["scene"],
            job["storyboard"],
        ]
        subprocess.run(
            [sys.executable, "-m", "school.render"],
            input=json.dumps(data).encode(),
            cwd=ROOT,
            timeout=210,
            check=True,
        )
        state = "ready"
    except (OSError, subprocess.SubprocessError):
        logging.exception("Unable to render %s", jid)
        state = "failed"
    with connect() as db:
        db.execute("update render_jobs set state=%s where id=%s", (state, jid))
    return True


def worker(stop):
    while not stop.is_set():
        try:
            if not process_one():
                wake.wait(8)
                wake.clear()
        except Exception:
            logging.exception("Render queue error")
            time.sleep(3)
