import hashlib
import os
import secrets
import threading
import time
from typing import Literal

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from psycopg.errors import UniqueViolation
from pydantic import BaseModel, Field, SecretStr

from .store import MEDIA, connect

router = APIRouter(prefix="/api")
ph = PasswordHasher()
dummy = ph.hash(secrets.token_urlsafe())
cookie = "vidya_session"
setup_file = MEDIA / "bootstrap.key"


def provision():
    with connect() as db:
        db.execute("select pg_advisory_xact_lock(842302)")
        if not db.execute("select 1 from school").fetchone():
            if not setup_file.exists():
                setup_file.write_text(secrets.token_urlsafe(32))
        else:
            setup_file.unlink(missing_ok=True)


def require(ok, message="Access denied", code=403):
    if not ok:
        raise HTTPException(code, message)


def database():
    with connect() as db:
        yield db


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def session(db, uid, response):
    token = secrets.token_urlsafe(32)
    db.execute("delete from sessions where expires<=now()")
    db.execute(
        "insert into sessions(user_id,digest) values(%s,%s)", (uid, digest(token))
    )
    response.set_cookie(
        cookie,
        token,
        httponly=True,
        samesite="lax",
        secure=os.getenv("VIDYA_HTTPS") == "1",
        max_age=604800,
    )


def find_user(req, db):
    return db.execute(
        """select a.id,a.username,a.role,a.name,a.practice_id from sessions s join accounts a on a.id=s.user_id
      where s.digest=%s and s.expires>now() and a.status='active'""",
        (digest(req.cookies.get(cookie, "")),),
    ).fetchone()


def user(req: Request, db=Depends(database)):
    u = find_user(req, db)
    require(u, "Please sign in again.", 401)
    return u


def role(kind):
    def check(u=Depends(user)):
        require(u["role"] == kind)
        return u

    return Depends(check)


admin = role("admin")
teacher = role("teacher")
student = role("student")


def audit(db, u, action, target):
    db.execute(
        "insert into audit(actor,action,target) values(%s,%s,%s)",
        (u["id"], action, target),
    )


_lock = threading.Lock()
_limits = {}


def throttle(req: Request):
    ip = req.client.host
    with _lock:
        now = time.monotonic()
        starts, n = _limits.get(ip, (now, 0))
        if now - starts > 60:
            starts, n = now, 0
        require(n < 40, "Too many requests. Try again in a minute.", 429)
        _limits[ip] = (starts, n + 1)


class Login(BaseModel):
    username: str = Field(pattern=r"^[a-zA-Z0-9_.-]{3,40}$")
    password: SecretStr = Field(min_length=10, max_length=128)


class Signup(Login):
    name: str = Field(min_length=2, max_length=70)
    role: Literal["teacher", "student", "admin"]
    school: str = Field(default="", max_length=100)
    code: str = Field(default="", max_length=100)


@router.get("/me")
def me(req: Request, db=Depends(database)):
    return dict(
        user=find_user(req, db), school=db.execute("select name from school").fetchone()
    )


def enroll(db, uid, code):
    room = db.execute(
        """select c.id from classes c join accounts a on a.id=c.teacher where code=%s and expires>now() and a.status='active' for update of c""",
        (code.strip().upper(),),
    ).fetchone()
    require(room, "Class code is invalid or expired.", 400)
    member = db.execute(
        """insert into members(class_id,student) values(%s,%s)
    on conflict(class_id,student) do update set active=true where members.active returning student""",
        (room["id"], uid),
    ).fetchone()
    require(member, "Your access was revoked. Contact the teacher.")


@router.post("/register", dependencies=[Depends(throttle)])
def register(x: Signup, res: Response, db=Depends(database)):
    require(len(x.name.strip()) >= 2, "Enter a display name.", 400)
    if x.role == "admin":
        db.execute("select pg_advisory_xact_lock(842302)")
        require(
            not db.execute("select 1 from school").fetchone()
            and setup_file.exists()
            and secrets.compare_digest(digest(x.code), digest(setup_file.read_text())),
            "Setup link is invalid or already used.",
        )
        require(len(x.school.strip()) >= 2, "Enter a school name.", 400)
        db.execute("insert into school(name) values(%s)", (x.school.strip(),))
    else:
        require(
            db.execute("select 1 from school").fetchone(), "Set up the school first."
        )
    pending = x.role == "teacher"
    try:
        uid = db.execute(
            "insert into accounts(username,name,role,password_hash,status) values(%s,%s,%s,%s,%s) returning id",
            (
                x.username.lower(),
                x.name.strip(),
                x.role,
                ph.hash(x.password.get_secret_value()),
                "pending" if pending else "active",
            ),
        ).fetchone()["id"]
    except UniqueViolation:
        raise HTTPException(409, "Username already taken.") from None
    if x.role == "student":
        enroll(db, uid, x.code)
    if not pending:
        session(db, uid, res)
    db.commit()
    if x.role == "admin":
        setup_file.unlink(missing_ok=True)
    return dict(pending=pending)


@router.post("/login", dependencies=[Depends(throttle)])
def login(x: Login, res: Response, db=Depends(database)):
    u = db.execute(
        "select * from accounts where username=%s for update", (x.username.lower(),)
    ).fetchone()
    try:
        ph.verify(u["password_hash"] if u else dummy, x.password.get_secret_value())
    except VerifyMismatchError:
        raise HTTPException(401, "Incorrect username or password.") from None
    require(
        u and u["status"] == "active", "Your account is awaiting approval or disabled."
    )
    session(db, u["id"], res)
    return dict(ok=True)


@router.post("/logout")
def logout(req: Request, res: Response, db=Depends(database)):
    db.execute(
        "delete from sessions where digest=%s", (digest(req.cookies.get(cookie, "")),)
    )
    res.delete_cookie(cookie)
    return dict(ok=True)


@router.get("/users")
def users(u=admin, db=Depends(database)):
    return db.execute(
        "select id,name,username,role,status from accounts order by status='pending' desc,id"
    ).fetchall()


class Status(BaseModel):
    status: Literal["active", "disabled"]


@router.put("/users/{uid}")
def set_status(uid: int, x: Status, u=admin, db=Depends(database)):
    require(
        db.execute(
            "update accounts set status=%s where id=%s and role!='admin' returning id",
            (x.status, uid),
        ).fetchone()
    )
    db.execute("delete from sessions where user_id=%s", (uid,))
    audit(db, u, "account." + x.status, uid)
    return dict(ok=True)


class Room(BaseModel):
    title: str = Field(min_length=2, max_length=65)


class Invite(BaseModel):
    code: str = Field(max_length=30)


def new_code():
    return secrets.token_hex(5).upper()


@router.post("/classes")
def create_room(x: Room, u=teacher, db=Depends(database)):
    require(len(x.title.strip()) >= 2, "Enter a class name.", 400)
    return db.execute(
        "insert into classes(teacher,title,code) values(%s,%s,%s) returning id,title,code",
        (u["id"], x.title.strip(), new_code()),
    ).fetchone()


@router.post("/classes/join", dependencies=[Depends(throttle)])
def join(x: Invite, u=student, db=Depends(database)):
    enroll(db, u["id"], x.code)
    return dict(ok=True)


@router.get("/classes")
def rooms(u=Depends(user), db=Depends(database)):
    if u["role"] == "student":
        return db.execute(
            """select c.id,c.title,a.name as teacher_name from classes c join members m on m.class_id=c.id
         join accounts a on a.id=c.teacher where m.student=%s and m.active and a.status='active' order by c.id""",
            (u["id"],),
        ).fetchall()
    rows = db.execute(
        """select c.*,a.name as teacher_name from classes c join accounts a on c.teacher=a.id where c.teacher=%s or %s order by c.id""",
        (u["id"], u["role"] == "admin"),
    ).fetchall()
    for row in rows:
        row["members"] = db.execute(
            """select a.id,a.name,a.username,m.active from members m join accounts a on a.id=m.student where m.class_id=%s order by a.name""",
            (row["id"],),
        ).fetchall()
    return rows


@router.post("/classes/{cid}/renew")
def renew(cid: int, u=teacher, db=Depends(database)):
    require(
        db.execute(
            "update classes set code=%s, expires=now()+interval '7 days' where id=%s and teacher=%s returning id",
            (new_code(), cid, u["id"]),
        ).fetchone()
    )
    return dict(ok=True)


class Access(BaseModel):
    active: bool


@router.put("/classes/{cid}/members/{uid}")
def change_member(cid: int, uid: int, x: Access, u=teacher, db=Depends(database)):
    require(
        db.execute(
            """update members set active=%s from classes c where c.id=class_id and c.teacher=%s and c.id=%s and student=%s returning student""",
            (x.active, u["id"], cid, uid),
        ).fetchone()
    )
    audit(db, u, f"class.{cid}.access.{x.active}", uid)
    return dict(ok=True)
