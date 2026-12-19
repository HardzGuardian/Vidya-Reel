import os
import secrets
import tempfile

from db.local import setup


def isolate():
    os.environ["VIDYA_DATABASE_URL"] = setup("test_" + secrets.token_hex(6))
    folder = tempfile.TemporaryDirectory()
    os.environ["VIDYA_STORAGE"] = folder.name
    return folder
