"""Initialize a private development cluster without using the system service."""

import json
import secrets
import subprocess
import sys
from pathlib import Path

import psycopg
from psycopg import sql

root = Path(__file__).resolve().parents[1] / ".vr"
bin_dir = root / "postgres/bin"
data = root / "cluster"
conf = root / "database.json"
port = 55439


def run(exe, *args, **kwargs):
    return subprocess.run([str(bin_dir / exe), *map(str, args)], **kwargs)


def setup(name="vidyareel"):
    if not conf.exists():
        if data.exists():
            raise RuntimeError("Private database credentials missing")
        conf.write_text(
            json.dumps({k: secrets.token_hex(24) for k in ("owner", "app")})
        )
    keys = json.loads(conf.read_text())
    if not (data / "PG_VERSION").exists():
        pw = root / "init.secret"
        pw.write_text(keys["owner"])
        try:
            run(
                "initdb",
                "-D",
                data,
                "-U",
                "vr_owner",
                "-A",
                "scram-sha-256",
                f"--pwfile={pw}",
                "--encoding=UTF8",
                "--locale=C",
                check=True,
            )
        finally:
            pw.unlink(missing_ok=True)
    if run("pg_ctl", "-D", data, "status", capture_output=True).returncode:
        run(
            "pg_ctl",
            "-D",
            data,
            "-l",
            root / "pg.log",
            "-o",
            f"-h 127.0.0.1 -p {port}",
            "-w",
            "start",
            check=True,
        )
    with owner() as db:
        if not db.execute("SELECT 1 FROM pg_roles WHERE rolname='vr_app'").fetchone():
            db.execute(
                sql.SQL("CREATE USER vr_app PASSWORD {}").format(
                    sql.Literal(keys["app"])
                )
            )
        if not db.execute(
            "SELECT 1 FROM pg_database WHERE datname=%s", (name,)
        ).fetchone():
            db.execute(
                sql.SQL("CREATE DATABASE {} OWNER vr_app").format(sql.Identifier(name))
            )
    with owner(name) as db:
        db.execute("CREATE EXTENSION IF NOT EXISTS vector")
        print(
            name,
            db.execute(
                "SELECT extversion FROM pg_extension WHERE extname='vector'"
            ).fetchone(),
        )
    return f"postgresql://vr_app:{keys['app']}@127.0.0.1:{port}/{name}"


def owner(name="postgres"):
    return psycopg.connect(
        host="127.0.0.1",
        port=port,
        user="vr_owner",
        password=json.loads(conf.read_text())["owner"],
        dbname=name,
        autocommit=True,
    )


if __name__ == "__main__":
    if "stop" in sys.argv:
        run("pg_ctl", "-D", data, "stop", check=True)
    else:
        setup()
