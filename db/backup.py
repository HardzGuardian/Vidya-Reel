"""Backup or recover a local school into a fresh database and private media folder."""

import hashlib
import json
import os
import re
import shutil
import sys
import uuid
from datetime import datetime
from pathlib import Path

from db.local import conf, owner, port, root, run, setup

OPTIONS = ["-h", "127.0.0.1", "-p", port, "-U", "vr_owner"]


def tool(name, *args):
    env = {**os.environ, "PGPASSWORD": json.loads(conf.read_text())["owner"]}
    run(name, *OPTIONS, *args, check=True, env=env)


def checksum(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        while data := f.read(1024 * 1024):
            h.update(data)
    return h.hexdigest()


def references(name):
    with owner(name) as db:
        files = [str(row[0]) + ".mp4" for row in db.execute("select media from reels")]
        files.extend(
            "render-" + str(row[0]) + ".mp4"
            for row in db.execute("select id from render_jobs where state='ready'")
        )
        counts = {
            table: db.execute("select count(*) from " + table).fetchone()[0]
            for table in (
                "accounts",
                "classes",
                "books",
                "passages",
                "reels",
                "attempts",
                "reports",
                "practice",
                "render_jobs",
                "migrations",
            )
        }
        return files, counts


def backup(name="vidyareel"):
    if name != "vidyareel" and not re.fullmatch("browser_[0-9a-f]{10}", name):
        raise ValueError("Only the local school or a browser test can be backed up.")
    setup(name)
    store = root / ("store" if name == "vidyareel" else name)
    dest = (
        root
        / "backups"
        / (
            name
            + "-"
            + datetime.now().strftime("%Y%m%d-%H%M%S")
            + "-"
            + uuid.uuid4().hex[:6]
        )
    )
    dest.mkdir(parents=True)
    tool(
        "pg_dump",
        "-Fc",
        "--exclude-table-data=public.sessions",
        "-f",
        dest / "school.backup",
        name,
    )
    files, counts = references(name)
    for filename in files:
        shutil.copyfile(store / filename, dest / filename)
    manifest = {
        "counts": counts,
        "files": {path.name: checksum(path) for path in dest.iterdir()},
    }
    (dest / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print("Private backup", dest)
    return dest


def restore(dest):
    dest = Path(dest).resolve()
    manifest = json.loads((dest / "manifest.json").read_text())

    def verify(file):
        if checksum(dest / file) != manifest["files"][file]:
            raise ValueError("Backup damaged: " + file)

    verify("school.backup")
    name = "recovered_" + uuid.uuid4().hex[:16]
    setup(name)
    tool("pg_restore", "--exit-on-error", "-d", name, dest / "school.backup")
    files, counts = references(name)
    if counts != manifest["counts"]:
        raise ValueError(
            "Restored table counts differ. Pause writes and retry the backup."
        )
    store = root / name
    store.mkdir()
    with owner(name) as db:
        if db.execute("select count(*) from sessions").fetchone()[0]:
            raise ValueError("Session data unexpectedly present.")
    for file in files:
        verify(file)
        shutil.copyfile(dest / file, store / file)
        if checksum(store / file) != manifest["files"][file]:
            raise ValueError("Could not verify restored video.")
    print("Restored and verified", name, counts, len(files), "MP4 files")
    return name


def preview(name):
    import subprocess

    if not re.fullmatch("recovered_[a-f0-9]{16}", name) or not (root / name).is_dir():
        raise ValueError("Choose a verified recovery folder.")
    with owner() as db:
        if not db.execute(
            "select 1 from pg_database where datname=%s", (name,)
        ).fetchone():
            raise ValueError("Recovery database missing.")
    env = {
        **os.environ,
        "VIDYA_DATABASE_URL": setup(name),
        "VIDYA_STORAGE": str(root / name),
    }
    subprocess.run([sys.executable, "manage.py"], cwd=root.parent, env=env, check=True)


if __name__ == "__main__":
    if os.getenv("VIDYA_DATABASE_URL") or os.getenv("VIDYA_STORAGE"):
        raise SystemExit(
            "Use this command only with the default local database and storage."
        )
    if len(sys.argv) == 1:
        backup()
    elif len(sys.argv) == 3 and sys.argv[1] == "preview":
        setup()
        preview(sys.argv[2])
    elif len(sys.argv) == 3 and sys.argv[1] == "restore":
        restore(sys.argv[2])
    else:
        raise SystemExit(
            "Use python -m db.backup or python -m db.backup restore <trusted backup directory>"
        )
