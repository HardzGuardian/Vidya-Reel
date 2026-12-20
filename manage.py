"""Local operator commands for the school service."""

import getpass
import os
import sys
import threading
import time
import webbrowser

from school.auth import ph, provision, setup_file
from school.store import connect, migrate

BASE = "http://127.0.0.1:8766/"


def ready():
    import httpx

    try:
        response = httpx.get(BASE + "api/me", timeout=1, trust_env=False)
        return response.status_code == 200 and "school" in response.json()
    except (httpx.HTTPError, ValueError):
        return False


def launch():
    for _ in range(90):
        if ready():
            url = BASE
            if setup_file.is_file():
                url += "#setup=" + setup_file.read_text().strip()
            webbrowser.open(url)
            return
        time.sleep(0.35)
    print("The school app is still starting. Run the launcher again when ready.")


def main():
    args = sys.argv[1:]
    if not os.getenv("VIDYA_DATABASE_URL"):
        from db.local import setup

        setup()
    migrate()
    provision()
    if args and args[0] == "reset":
        name = args[1] if len(args) > 1 else input("Username: ")
        pwd = getpass.getpass("New password (10–128 characters): ")
        if not 10 <= len(pwd) <= 128 or pwd != getpass.getpass("Repeat: "):
            raise SystemExit("Passwords invalid or different")
        with connect() as db:
            row = db.execute(
                "update accounts set password_hash=%s where username=%s returning id",
                (ph.hash(pwd), name.lower()),
            ).fetchone()
            if not row:
                raise SystemExit("Unknown username")
            db.execute("delete from sessions where user_id=%s", (row["id"],))
            db.execute(
                "insert into audit(action,target) values('operator.reset',%s)",
                (row["id"],),
            )
        return
    if args and args[0] in ("setup", "open"):
        if ready():
            launch()
            return
        threading.Thread(target=launch, daemon=True).start()
    import uvicorn

    uvicorn.run("school.main:app", host="127.0.0.1", port=8766)


if __name__ == "__main__":
    main()
