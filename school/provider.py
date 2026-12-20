"""Optional paid Seedance requests. Only an explicit admin approval can perform a POST."""

import os
import uuid
from typing import Literal
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field

from .auth import admin, audit, database, require, teacher, user

router = APIRouter(prefix="/api/provider")
BASE = "https://api.higgsfield.ai"
MODEL = "bytedance/seedance-2.0/text-to-video"
STATES = {"queued", "in_progress", "completed", "failed", "nsfw", "canceled", "deleted"}


def positive(key):
    n = os.environ.get("VIDYA_HF_" + key, "")
    return int(n) if n.isdigit() and len(n) < 9 else 0


def credentials():
    return os.environ.get("VIDYA_HF_KEY", "")


def enabled():
    return bool(
        os.getenv("VIDYA_HF_ENABLE") == "1"
        and ":" in credentials()
        and all(credentials().split(":"))
        and positive("CAP_CENTS")
        and positive("RATE_1E4")
    )


def estimate(seconds):
    # Round up to a cent. The operator supplies their account's 720p USD rate.
    return (positive("RATE_1E4") * seconds + 99) // 100


def committed(db):
    # Charge holds survive timeouts, failures and restarts. Never retry an uncertain submission.
    return db.execute(
        "select coalesce(sum(estimate),0) n from provider_jobs where approved_by is not null"
    ).fetchone()["n"]


class Request(BaseModel):
    prompt: str = Field(min_length=15, max_length=1600)
    duration: int = Field(ge=4, le=15)
    language: Literal["English", "Marathi", "Hindi"]
    estimate: int = Field(gt=0)


class Decision(BaseModel):
    action: Literal["approve", "decline"]
    confirmed_cents: int = 0


@router.get("")
def overview(u=Depends(user), db=Depends(database)):
    require(u["role"] in ("admin", "teacher"))
    rows = db.execute(
        """select j.id,j.teacher,j.prompt,j.duration,j.language,j.state,j.estimate,j.provider_id,j.created_at,a.name
    from provider_jobs j join accounts a on a.id=j.teacher where %s or j.teacher=%s order by (j.state='review') desc,j.created_at desc limit 100""",
        (u["role"] == "admin", u["id"]),
    ).fetchall()
    return {
        "enabled": enabled(),
        "rate": positive("RATE_1E4"),
        "cap": positive("CAP_CENTS"),
        "held": committed(db),
        "jobs": rows,
    }


@router.post("")
def request_job(x: Request, u=teacher, db=Depends(database)):
    require(enabled(), "The school has not enabled paid generation.", 409)
    require(x.estimate == estimate(x.duration), "Refresh the current price.", 409)
    row = db.execute(
        """insert into provider_jobs(teacher,prompt,language,duration,estimate) values(%s,%s,%s,%s,%s)
      on conflict(teacher,prompt,language,duration) do nothing returning id""",
        (u["id"], x.prompt.strip(), x.language, x.duration, x.estimate),
    ).fetchone()
    require(row, "This exact request is already in the history.", 409)
    audit(db, u, "provider.request", row["id"])
    return row


def provider_request(method, path, **kwargs):
    response = httpx.request(
        method,
        BASE + "/" + path,
        headers={"Authorization": "Key " + credentials()},
        timeout=25,
        follow_redirects=False,
        **kwargs,
    )
    response.raise_for_status()
    return response.json()


@router.put("/{jid}")
def decide(jid: int, x: Decision, u=admin, db=Depends(database)):
    db.execute("select pg_advisory_xact_lock(70314521)")
    row = db.execute(
        "select j.*,a.status from provider_jobs j join accounts a on a.id=j.teacher where j.id=%s for update of j",
        (jid,),
    ).fetchone()
    require(row and row["state"] == "review", "This request was already handled.", 409)
    if x.action == "decline":
        db.execute(
            "update provider_jobs set state='declined',updated_at=now() where id=%s",
            (jid,),
        )
        audit(db, u, "provider.decline", jid)
        return {"state": "declined"}
    require(
        enabled() and row["status"] == "active", "Paid generation unavailable.", 409
    )
    require(
        x.confirmed_cents == row["estimate"] == estimate(row["duration"]),
        "The estimate has changed.",
        409,
    )
    require(
        committed(db) + row["estimate"] <= positive("CAP_CENTS"),
        "School spending limit reached.",
        409,
    )
    db.execute(
        "update provider_jobs set state='submitting',approved_by=%s,updated_at=now() where id=%s",
        (u["id"], jid),
    )
    audit(db, u, "provider.approve", jid)
    db.commit()
    try:
        payload = provider_request(
            "POST",
            MODEL,
            json={
                "prompt": row["prompt"],
                "duration": row["duration"],
                "resolution": "720p",
                "aspect_ratio": "9:16",
                "generate_audio": True,
            },
        )
        remote = uuid.UUID(str(payload["request_id"]))
        state = payload.get("status", "queued")
        if state not in STATES:
            state = "queued"
    except (ValueError, KeyError, TypeError, httpx.HTTPError):
        state = "unknown"
        remote = None
    db.execute(
        "update provider_jobs set state=%s,provider_id=%s,updated_at=now() where id=%s",
        (state, remote, jid),
    )
    return {"state": state}


def lookup(jid, u, db):
    row = db.execute(
        "select * from provider_jobs where id=%s and (teacher=%s or %s)",
        (jid, u["id"], u["role"] == "admin"),
    ).fetchone()
    require(row and row["provider_id"], "Provider request unavailable.", 404)
    require(enabled(), "Provider disabled.", 409)
    try:
        result = provider_request("GET", f"requests/{row['provider_id']}/status")
        state = result["status"]
        require(state in STATES, "Provider status unavailable.", 502)
    except (ValueError, KeyError, TypeError, httpx.HTTPError):
        raise HTTPException(502, "Status unavailable. Check again later.") from None
    db.execute(
        "update provider_jobs set state=%s,updated_at=now() where id=%s", (state, jid)
    )
    return result


@router.post("/{jid}/refresh")
def refresh(jid: int, u=Depends(user), db=Depends(database)):
    return {"state": lookup(jid, u, db)["status"]}


@router.get("/{jid}/clip")
def clip(jid: int, u=teacher, db=Depends(database)):
    result = lookup(jid, u, db)
    require(result["status"] == "completed", "Clip is not ready.", 409)
    url = (result.get("video") or {}).get("url", "")
    host = os.environ.get("VIDYA_HF_MEDIA_HOST", "").lower()
    parsed = urlparse(url)
    require(
        host
        and parsed.scheme == "https"
        and parsed.netloc.lower() == host
        and parsed.hostname == host,
        "Ask the operator to verify the provider media host or import from the provider console.",
        409,
    )
    # Never send the API key to the media CDN or follow redirects.
    data = bytearray()
    try:
        with httpx.stream("GET", url, timeout=45, follow_redirects=False) as source:
            source.raise_for_status()
            for chunk in source.iter_bytes(chunk_size=65536):
                data.extend(chunk)
                require(len(data) <= 60 * 1024**2, "Clip exceeds 60 MB.", 413)
    except httpx.HTTPError:
        raise HTTPException(502, "Provider clip unavailable.") from None
    require(data[4:8] == b"ftyp", "Choose an MP4 from the provider console.", 422)
    return Response(content=bytes(data), media_type="video/mp4")
