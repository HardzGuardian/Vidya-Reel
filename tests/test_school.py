from .support import isolate

folder = isolate()
from fastapi.testclient import TestClient

from school.auth import connect, setup_file
from school.main import app


def client():
    return TestClient(app, base_url="http://localhost", headers={"X-Vidya": "school"})


def signup(c, name, role, code=""):
    return c.post(
        "/api/register",
        json={
            "username": name,
            "name": name,
            "role": role,
            "school": "Test School",
            "password": "only-for-tests",
            "code": code,
        },
    )


def login(c, name):
    return c.post("/api/login", json={"username": name, "password": "only-for-tests"})


def test_school(tmp_path):
    with client() as admin:
        token = setup_file.read_text()
        assert signup(admin, "owner", "admin", token).is_success
        assert signup(client(), "another", "admin", token).status_code == 403
        t, s = client(), client()
        assert signup(t, "teacher", "teacher").json()["pending"]
        assert login(t, "teacher").status_code == 403
        assert admin.put("/api/users/2", json={"status": "active"}).is_success
        assert login(t, "teacher").is_success
        room = t.post("/api/classes", json={"title": "Science"}).json()
        assert signup(s, "student", "student", room["code"]).is_success
        assert s.post("/api/classes", json={"title": "Bad"}).status_code == 403
        assert s.get("/api/users").status_code == 403
        from uuid import uuid4

        data = dict(
            profile=s.get("/api/me").json()["user"]["practice_id"],
            round_id=str(uuid4()),
            game="match",
            outcome="solved",
            tries=5,
            hints=0,
        )
        assert t.post("/api/practice", json=data).status_code == 403
        assert (
            s.post("/api/practice", json={**data, "profile": str(uuid4())}).status_code
            == 403
        )
        assert s.post("/api/practice", json=data).is_success
        assert s.post("/api/practice", json=data).is_success
        assert s.get("/api/practice").json() == [dict(game="match", rounds=1, best=5)]
        from .library import check_library

        check_library(t, s)
        from .provider import check_provider

        check_provider(admin, t, s)
        from .publishing import check_publication

        check_publication(admin, t, s, client, signup, login, tmp_path)
        uid = s.get("/api/me").json()["user"]["id"]
        assert t.put(f"/api/classes/1/members/{uid}", json={"active": False}).is_success
        assert (
            s.post("/api/classes/join", json={"code": room["code"]}).status_code == 403
        )
        assert s.get("/api/classes").json() == []
        with connect() as db:
            db.execute("update classes set expires=now()-interval '1 day'")
        assert signup(client(), "late", "student", room["code"]).status_code == 400
        assert t.post("/api/classes/1/renew").is_success
        assert signup(client(), "late", "student", room["code"]).status_code == 400
        assert s.post("/api/logout").is_success
        assert s.get("/api/classes").status_code == 401
        assert login(s, "student").is_success
        with connect() as db:
            db.execute(
                "update sessions set expires=now()-interval '1 day' where user_id=%s",
                (uid,),
            )
        assert s.get("/api/classes").status_code == 401
        assert admin.put("/api/users/2", json={"status": "disabled"}).is_success
        assert t.get("/api/classes").status_code == 401
