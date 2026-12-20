import json
import shutil
import subprocess
import tempfile
import uuid
from pathlib import Path
from threading import BoundedSemaphore
from typing import Literal

from fastapi import APIRouter, Depends, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from .auth import admin, audit, database, require, student, teacher, user
from .store import MEDIA

router = APIRouter(prefix="/api/reels")


class Draft(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    passage: int | None = None
    chapter: str = Field(default="", max_length=100)
    sequence_no: int = Field(default=1, ge=1, le=999)
    class_id: int
    title: str = Field(min_length=2, max_length=90)
    subject: str = Field(min_length=2, max_length=60)
    language: Literal["English", "Hindi", "Marathi"]
    source: str = Field(min_length=2, max_length=320)
    question: str = Field(min_length=4, max_length=220)
    choices: list[str] = Field(min_length=3, max_length=3)
    correct: int = Field(ge=0, le=2)
    explanation: str = Field(min_length=3, max_length=600)


class Submission(BaseModel):
    offline_profile: uuid.UUID | None = None
    request_id: uuid.UUID
    choice: int = Field(ge=0, le=2)


class Reaction(BaseModel):
    action: Literal["liked", "saved"]
    value: bool


class Decision(BaseModel):
    action: Literal["publish", "withdraw", "block", "return"]
    reviewed: bool = False


def media_file(key):
    return MEDIA / (str(key) + ".mp4")


def prepare(file, key):
    require(
        file.size and 0 < file.size <= 60 * 1024**2,
        "Upload a video smaller than 60 MB.",
        400,
    )
    with tempfile.TemporaryDirectory(dir=MEDIA) as tmp:
        src = Path(tmp) / "in.mp4"
        dest = Path(tmp) / "out.mp4"
        with src.open("wb") as stream:
            shutil.copyfileobj(file.file, stream)
        try:
            probe = subprocess.run(
                [
                    "ffprobe",
                    "-v",
                    "error",
                    "-protocol_whitelist",
                    "file",
                    "-f",
                    "mov",
                    "-select_streams",
                    "v:0",
                    "-show_entries",
                    "stream=duration,width,height",
                    "-of",
                    "json",
                    str(src),
                ],
                capture_output=True,
                timeout=12,
                check=True,
            )
            info = json.loads(probe.stdout)["streams"][0]
            require(
                0 < float(info["duration"]) <= 300
                and 0 < int(info["width"]) * int(info["height"]) <= 9000000,
                "Video must be up to five minutes and 9 megapixels.",
                400,
            )
            subprocess.run(
                [
                    "ffmpeg",
                    "-nostdin",
                    "-v",
                    "error",
                    "-protocol_whitelist",
                    "file",
                    "-f",
                    "mov",
                    "-i",
                    str(src),
                    "-map",
                    "0:v:0",
                    "-map",
                    "0:a:0?",
                    "-map_metadata",
                    "-1",
                    "-map_chapters",
                    "-1",
                    "-vf",
                    "scale=min(720\\,iw):min(1280\\,ih):force_original_aspect_ratio=decrease:force_divisible_by=2",
                    "-r",
                    "30",
                    "-pix_fmt",
                    "yuv420p",
                    "-c:v",
                    "libx264",
                    "-preset",
                    "veryfast",
                    "-crf",
                    "23",
                    "-c:a",
                    "aac",
                    "-movflags",
                    "+faststart",
                    "-t",
                    "300",
                    str(dest),
                ],
                capture_output=True,
                check=True,
                timeout=180,
            )
            dest.replace(media_file(key))
        except (ValueError, KeyError, IndexError, subprocess.SubprocessError):
            raise HTTPException(
                400, "Cannot process this clip. Choose a playable MP4."
            ) from None


# All reads, even byte ranges and quiz submissions, check current membership.
def access(u):
    if u["role"] == "admin":
        return "true", ()
    if u["role"] == "teacher":
        return "c.teacher=%s", (u["id"],)
    return (
        """r.state='published' and a.status='active' and exists(
        select 1 from members m where m.class_id=r.class_id and m.student=%s and m.active)""",
        (u["id"],),
    )


FROM = (
    " from reels r join classes c on c.id=r.class_id join accounts a on a.id=c.teacher "
)


def authorized(db, u, rid, lock=""):
    where, p = access(u)
    row = db.execute(
        "select r.*,c.teacher " + FROM + "where r.id=%s and " + where + lock, (rid, *p)
    ).fetchone()
    require(row, "Reel unavailable.", 404)
    return row


@router.get("")
def listing(u=Depends(user), db=Depends(database)):
    where, p = access(u)
    fields = """r.id,r.title,r.chapter,r.sequence_no,r.subject,r.language,r.class_id,r.source,r.question,r.choices,r.state,c.title class_name,a.name teacher_name,r.published_at"""
    if u["role"] == "student":
        fields += """,coalesce(v.liked,false) liked,coalesce(v.saved,false) saved,
        exists(select 1 from follows where teacher=c.teacher and student=%s) as following,
        exists(select 1 from reports where reel=r.id and student=%s and resolved_at is null) as reported,
        (select right_answer from attempts where reel=r.id and student=%s order by created_at desc limit 1) as latest"""
        joins = " left join activity v on v.reel=r.id and v.student=%s "
        p = (u["id"], u["id"], u["id"], u["id"], *p)
    else:
        fields += """,r.correct,r.explanation,r.citation,
          (select count(distinct student) from attempts where reel=r.id and not offline) answered,
          (select count(*) from attempts where reel=r.id and not offline) attempts,
          (select count(*) from attempts where reel=r.id and offline) offline_rounds,
          (select count(*) from attempts where reel=r.id and right_answer and not offline) successes"""
        if u["role"] == "admin":
            fields += """,array(select reason from reports where reel=r.id and resolved_at is null order by created_at desc) as reports"""
        joins = ""
    return db.execute(
        "select "
        + fields
        + FROM
        + joins
        + " where "
        + where
        + " order by coalesce(r.published_at,r.created_at) desc,r.id desc",
        p,
    ).fetchall()


@router.post("")
def create(file: UploadFile, details: str = Form(), u=teacher, db=Depends(database)):
    try:
        x = Draft.model_validate_json(details)
    except ValidationError:
        raise HTTPException(
            400, "Complete all fields including a source, question and explanation."
        ) from None
    require(
        len({s.casefold() for s in x.choices}) == 3
        and all(0 < len(s) <= 140 for s in x.choices),
        "Enter three different answers.",
        400,
    )
    require(
        db.execute(
            "select 1 from classes where id=%s and teacher=%s", (x.class_id, u["id"])
        ).fetchone()
    )
    quote = None
    if x.passage is not None:
        ref = db.execute(
            "select p.body,p.page,b.title,b.edition from passages p join books b on p.book=b.id where p.id=%s and b.class_id=%s",
            (x.passage, x.class_id),
        ).fetchone()
        require(ref, "Choose a passage that belongs to this class.", 400)
        quote = ref["body"]
        x.source = f"{ref['title']} · {ref['edition']} · p. {ref['page']}"
    key = uuid.uuid4()
    prepare(file, key)
    try:
        row = db.execute(
            """insert into reels(class_id,title,subject,language,source,media,question,choices,correct,explanation)
        values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) returning id""",
            (
                x.class_id,
                x.title,
                x.subject,
                x.language,
                x.source,
                key,
                x.question,
                x.choices,
                x.correct,
                x.explanation,
            ),
        ).fetchone()
        db.execute(
            "update reels set passage=%s,citation=%s,chapter=%s,sequence_no=%s where id=%s",
            (x.passage, quote, x.chapter, x.sequence_no, row["id"]),
        )
        db.commit()
        return row
    except Exception:
        media_file(key).unlink(missing_ok=True)
        raise


_transcode = BoundedSemaphore(1)


def compact(path):
    # A derived cache. Only the master must be backed up.
    target = path.with_suffix(".360.mp4")
    if not target.exists():
        with _transcode:
            if not target.exists():
                with tempfile.TemporaryDirectory(dir=MEDIA) as tmp:
                    dest = Path(tmp) / "small.mp4"
                    try:
                        subprocess.run(
                            [
                                "ffmpeg",
                                "-v",
                                "error",
                                "-nostdin",
                                "-i",
                                str(path),
                                "-vf",
                                r"scale=min(360\,iw):min(640\,ih):force_original_aspect_ratio=decrease:force_divisible_by=2",
                                "-r",
                                "20",
                                "-c:v",
                                "libx264",
                                "-preset",
                                "veryfast",
                                "-crf",
                                "28",
                                "-maxrate",
                                "425k",
                                "-bufsize",
                                "850k",
                                "-c:a",
                                "aac",
                                "-ac",
                                "1",
                                "-b:a",
                                "48k",
                                "-movflags",
                                "+faststart",
                                str(dest),
                            ],
                            check=True,
                            timeout=150,
                            capture_output=True,
                        )
                        dest.replace(target)
                    except (OSError, subprocess.SubprocessError):
                        return path
    return target if target.stat().st_size < path.stat().st_size else path


@router.get("/{rid}/media")
def video(
    rid: int,
    quality: Literal["standard", "low"] = "standard",
    u=Depends(user),
    db=Depends(database),
):
    row = authorized(db, u, rid)
    path = media_file(row["media"])
    require(path.is_file(), "Media unavailable.", 404)
    if quality == "low":
        path = compact(path)
        authorized(db, u, rid)
    return FileResponse(path, media_type="video/mp4")


@router.put("/{rid}")
def moderate(rid: int, x: Decision, u=Depends(user), db=Depends(database)):
    row = authorized(db, u, rid, " for update of r")
    if x.action == "publish":
        require(
            u["role"] == "teacher"
            and x.reviewed
            and row["state"] in ("draft", "withdrawn"),
            "Review this draft first.",
        )
        db.execute(
            "update reels set state='published',published_at=now(),reviewed_at=now() where id=%s",
            (rid,),
        )
    else:
        if x.action == "withdraw":
            require(u["role"] == "teacher" and row["state"] == "published")
        else:
            require(
                u["role"] == "admin"
                and (x.action == "block" or row["state"] == "blocked")
            )
        db.execute(
            "update reels set state=%s where id=%s",
            (
                {"block": "blocked", "return": "draft", "withdraw": "withdrawn"}[
                    x.action
                ],
                rid,
            ),
        )
    if x.action == "block":
        resolve(rid, u, db)
    audit(db, u, "reel." + x.action, rid)
    return dict(ok=True)


@router.post("/{rid}/attempts")
def attempt(rid: int, x: Submission, u=student, db=Depends(database)):
    row = authorized(db, u, rid, " for share of r")
    if x.offline_profile is not None:
        require(
            x.offline_profile == u["practice_id"],
            "Sign in with the original student account.",
            403,
        )
    db.execute(
        """insert into attempts(student,request_id,reel,choice,right_answer,offline) values(%s,%s,%s,%s,%s,%s)
    on conflict(student,request_id) do nothing""",
        (
            u["id"],
            x.request_id,
            rid,
            x.choice,
            row["correct"] == x.choice,
            x.offline_profile is not None,
        ),
    )
    saved = db.execute(
        "select reel,choice from attempts where student=%s and request_id=%s",
        (u["id"], x.request_id),
    ).fetchone()
    require(
        saved["reel"] == rid and saved["choice"] == x.choice,
        "Request already used for another answer.",
        409,
    )
    return dict(correct=row["correct"], explanation=row["explanation"])


@router.put("/{rid}/activity")
def reaction(rid: int, x: Reaction, u=student, db=Depends(database)):
    authorized(db, u, rid)
    col = "liked" if x.action == "liked" else "saved"
    db.execute(
        f"insert into activity(student,reel,{col}) values(%s,%s,%s) on conflict(student,reel) do update set {col}=excluded.{col}",
        (u["id"], rid, x.value),
    )
    return dict(ok=True)


class Following(BaseModel):
    value: bool


@router.put("/{rid}/following")
def follow(rid: int, x: Following, u=student, db=Depends(database)):
    row = authorized(db, u, rid)
    ids = (u["id"], row["teacher"])
    if x.value:
        db.execute(
            "insert into follows(student,teacher) values(%s,%s) on conflict do nothing",
            ids,
        )
    else:
        db.execute("delete from follows where student=%s and teacher=%s", ids)
    return {"ok": True}


class Report(BaseModel):
    reason: Literal[
        "Incorrect information",
        "Inappropriate content",
        "Playback problem",
        "Other concern",
    ]


@router.post("/{rid}/reports")
def report(rid: int, x: Report, u=student, db=Depends(database)):
    authorized(db, u, rid, " for share of r")
    db.execute(
        """insert into reports(student,reel,reason) values(%s,%s,%s)
        on conflict(student,reel) do update set reason=excluded.reason,resolved_at=null,created_at=now()
        where reports.resolved_at is not null""",
        (u["id"], rid, x.reason),
    )
    return {"ok": True}


@router.put("/{rid}/reports")
def resolve(rid: int, u=admin, db=Depends(database)):
    authorized(db, u, rid, " for update of r")
    db.execute(
        "update reports set resolved_at=now() where reel=%s and resolved_at is null",
        (rid,),
    )
    audit(db, u, "reel.reports_resolved", rid)
    return {"ok": True}
