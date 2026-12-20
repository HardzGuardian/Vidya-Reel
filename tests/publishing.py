import json
import subprocess
import uuid


def check_publication(admin, t, s, client, signup, login, tmp_path):
    clip = tmp_path / "lesson.mp4"
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            "color=c=teal:s=180x320:d=2",
            "-c:v",
            "libx264",
            str(clip),
        ],
        check=True,
    )

    def upload(c, content):
        return c.post(
            "/api/reels",
            files={"file": ("clip.mp4", content)},
            data={
                "details": json.dumps(
                    dict(
                        class_id=1,
                        title="Motion",
                        subject="Physics",
                        language="Marathi",
                        source="Science chapter 1",
                        question="Why do we lean forward?",
                        choices=["Heat", "Inertia", "Light"],
                        correct=1,
                        explanation="Inertia resists changes in motion.",
                    )
                )
            },
        )

    assert upload(t, b"not a movie").status_code == 400
    assert upload(s, clip.read_bytes()).status_code == 403
    result = upload(t, clip.read_bytes())
    assert result.is_success, result.text
    root = "/api/reels/" + str(result.json()["id"])
    second = client()
    assert login(second, "teacher").is_success
    assert second.get(root + "/media").is_success
    assert s.get(root + "/media").status_code == 404
    assert s.get("/api/reels").json() == []
    assert t.put(root, json={"action": "publish"}).status_code == 403
    assert t.put(root, json={"action": "publish", "reviewed": True}).is_success
    assert s.get(root + "/media", headers={"Range": "bytes=0-99"}).status_code == 206
    other = t.post("/api/classes", json={"title": "Another class"}).json()
    outsider = client()
    assert signup(outsider, "outsider", "student", other["code"]).is_success
    assert outsider.get("/api/reels").json() == []
    assert outsider.get(root + "/media").status_code == 404
    assert outsider.get(root + "/media?quality=low").status_code == 404
    assert (
        s.get(root + "/media?quality=low", headers={"Range": "bytes=0-99"}).status_code
        == 206
    )
    assert outsider.get("/api/practice").json() == []
    assert outsider.put(root + "/following", json={"value": True}).status_code == 404
    assert s.put(root + "/following", json={"value": True}).is_success
    assert s.get("/api/reels").json()[0]["following"]
    assert (
        outsider.post(
            root + "/reports", json={"reason": "Playback problem"}
        ).status_code
        == 404
    )
    for _ in range(2):
        assert s.post(root + "/reports", json={"reason": "Playback problem"}).is_success
    assert admin.get("/api/reels").json()[0]["reports"] == ["Playback problem"]
    assert "reports" not in t.get("/api/reels").json()[0]
    assert t.put(root + "/reports", json={}).status_code == 403
    assert admin.put(root + "/reports", json={}).is_success
    assert admin.get("/api/reels").json()[0]["reports"] == []
    assert "correct" not in s.get("/api/reels").json()[0]
    attempt = {"choice": 1, "request_id": str(uuid.uuid4())}
    assert outsider.post(root + "/attempts", json=attempt).status_code == 404
    for _ in range(2):
        assert s.post(root + "/attempts", json=attempt).json()["correct"] == 1
    assert s.post(root + "/attempts", json={**attempt, "choice": 2}).status_code == 409
    assert s.put(root + "/activity", json={"action": "saved", "value": True}).is_success
    assert s.get("/api/reels").json()[0]["saved"]
    assert t.get("/api/reels").json()[0]["attempts"] == 1
    offline = {
        "choice": 1,
        "request_id": str(uuid.uuid4()),
        "offline_profile": s.get("/api/me").json()["user"]["practice_id"],
    }
    assert (
        s.post(
            root + "/attempts", json={**offline, "offline_profile": str(uuid.uuid4())}
        ).status_code
        == 403
    )
    for _ in range(2):
        assert s.post(root + "/attempts", json=offline).is_success
    stats = t.get("/api/reels").json()[0]
    assert stats["offline_rounds"] == 1 and stats["attempts"] == 1
    assert admin.put(root, json={"action": "block"}).is_success
    assert s.post(root + "/attempts", json=offline).status_code == 404
    assert t.put(root, json={"action": "publish", "reviewed": True}).status_code == 403
    assert s.get(root + "/media").status_code == 404
    assert admin.put(root, json={"action": "return"}).is_success
    assert s.get("/api/reels").json() == []
    assert t.put(root, json={"action": "publish", "reviewed": True}).is_success
    assert t.put(root, json={"action": "withdraw"}).is_success
    assert s.get("/api/reels").json() == []
