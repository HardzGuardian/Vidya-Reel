import json
import logging
import subprocess
import sys
import threading
import time
import uuid
from typing import Literal

from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from .auth import database, require, teacher
from .speech import LANG, installed
from .store import MEDIA, ROOT, connect

router = APIRouter(prefix="/api/renders")
wake = threading.Event()


class Render(BaseModel):
    script: str = Field(min_length=6, max_length=500)
    language: Literal["English", "Marathi", "Hindi"]
    artwork: int = Field(ge=0, le=7)
    voice: Literal["classic", "neural"] = "classic"
    pace: int = Field(default=100, ge=85, le=115)
    scene: Literal["none", "inertia", "evaporation", "circuit", "plant"] = "none"


@router.get("/voices")
def voices(u=teacher):
    return [lang for lang in LANG if installed(lang)]


def output(jid):
    return MEDIA / f"render-{jid}.mp4"


@router.post("")
def submit(x: Render, u=teacher, db=Depends(database)):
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
        and language=%s and artwork=%s and voice=%s and pace=%s and scene=%s and version=2 and state!='failed' order by created_at desc limit 1""",
        (u["id"], x.script, x.language, x.artwork, x.voice, x.pace, x.scene),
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
        "insert into render_jobs(id,teacher,script,language,artwork,voice,pace,scene,version) values(%s,%s,%s,%s,%s,%s,%s,%s,2) returning id,state",
        (
            uuid.uuid4(),
            u["id"],
            x.script,
            x.language,
            x.artwork,
            x.voice,
            x.pace,
            x.scene,
        ),
    ).fetchone()
    db.commit()
    wake.set()
    return row


@router.get("")
def recent(u=teacher, db=Depends(database)):
    return db.execute(
        "select id,state,script,language,artwork,voice,pace,scene from render_jobs where teacher=%s order by created_at desc limit 12",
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
        ]
        subprocess.run(
            [sys.executable, "-m", "school.render"],
            input=json.dumps(data).encode(),
            cwd=ROOT,
            timeout=155,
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
