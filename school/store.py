import json
import os
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

ROOT = Path(__file__).resolve().parents[1]
MEDIA = Path(os.getenv("VIDYA_STORAGE", ROOT / ".vr" / "store")).resolve()
MEDIA.mkdir(parents=True, exist_ok=True)


def connect():
    uri = os.getenv("VIDYA_DATABASE_URL")
    if not uri:
        cred = json.loads((ROOT / ".vr/database.json").read_text())["app"]
        uri = f"postgresql://vr_app:{cred}@127.0.0.1:55439/vidyareel"
    return psycopg.connect(uri, row_factory=dict_row, connect_timeout=5)


def migrate():
    with connect() as db:
        db.execute("select pg_advisory_xact_lock(82470123)")
        db.execute(
            "create table if not exists migrations(name text primary key,applied timestamptz default now())"
        )
        for path in sorted((ROOT / "db").glob("[0-9]*.sql")):
            if not db.execute(
                "select 1 from migrations where name=%s", (path.name,)
            ).fetchone():
                db.execute(path.read_text(encoding="utf8"))
                db.execute("insert into migrations(name) values(%s)", (path.name,))


if __name__ == "__main__":
    migrate()
