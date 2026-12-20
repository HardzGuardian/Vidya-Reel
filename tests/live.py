import os
import sys

import uvicorn

from db.local import setup

os.environ["VIDYA_HF_ENABLE"]="0"
name = sys.argv[1]
assert name.startswith("browser_") and name.isidentifier()
os.environ["VIDYA_DATABASE_URL"] = setup(name)
os.environ["VIDYA_STORAGE"] = ".vr/" + name
uvicorn.run("school.main:app", host="127.0.0.1", port=8791, log_level="warning")
