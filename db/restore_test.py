"""Restore to a new isolated database and check schema. Never overwrite a database."""

import os
import tempfile
import uuid
from pathlib import Path

from db.local import conf, json, owner, port, run, setup


def drill():
    name = "restore_" + uuid.uuid4().hex[:12]
    env = {**os.environ, "PGPASSWORD": json.loads(conf.read_text())["owner"]}
    with tempfile.TemporaryDirectory() as tmp:
        archive = Path(tmp) / "db.backup"
        opts = ["-h", "127.0.0.1", "-p", port, "-U", "vr_owner"]
        run("pg_dump", *opts, "-Fc", "-f", archive, "vidyareel", check=True, env=env)
        setup(name)
        run(
            "pg_restore",
            *opts,
            "--exit-on-error",
            "-d",
            name,
            archive,
            check=True,
            env=env,
        )
        with owner("vidyareel") as a, owner(name) as b:
            for query in [
                "select name from migrations order by name",
                "select count(*) from accounts",
                "select count(*) from reels",
                "select count(*) from attempts",
                "select extversion from pg_extension where extname='vector'",
            ]:
                assert a.execute(query).fetchall() == b.execute(query).fetchall()
        print("Restore verified", name)


if __name__ == "__main__":
    drill()
