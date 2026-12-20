import os
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import auth, books, jobs, practice, reels
from .store import ROOT, migrate


@asynccontextmanager
async def startup(app):
    migrate()
    auth.provision()
    stop = threading.Event()
    threading.Thread(target=jobs.worker, args=(stop,), daemon=True).start()
    try:
        yield
    finally:
        stop.set()
        jobs.wake.set()


app = FastAPI(lifespan=startup, docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["127.0.0.1", "localhost", os.getenv("VIDYA_HOST", "localhost")],
)


@app.exception_handler(RequestValidationError)
async def invalid(req, exc):
    err = exc.errors()[0]
    return JSONResponse({"detail": str(err["loc"][-1]) + ": " + err["msg"]}, 422)


@app.middleware("http")
async def protect(req: Request, call_next):
    if req.method not in ("GET", "HEAD"):
        if (
            req.headers.get("x-vidya") != "school"
            or req.headers.get("sec-fetch-site", "same-origin") != "same-origin"
        ):
            return JSONResponse({"detail": "Use the school app."}, 403)
        size = req.headers.get("content-length", "0" if req.method == "DELETE" else "")
        if not size.isdigit() or int(size) > 65 * 1024**2:
            return JSONResponse(
                {"detail": "Request too large or missing a length."}, 413
            )
    resp = await call_next(req)
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["Referrer-Policy"] = "no-referrer"
    resp.headers["Content-Security-Policy"] = (
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'"
    )
    if not req.url.path.startswith("/assets/"):
        resp.headers["Cache-Control"] = "private, no-store"
    return resp


app.include_router(auth.router)


@app.get("/")
def index():
    return FileResponse(ROOT / "dist/school/index.html")


app.mount(
    "/assets", StaticFiles(directory=ROOT / "dist/school/assets", check_dir=False)
)


app.include_router(reels.router)


app.include_router(books.router)
app.include_router(jobs.router)
app.include_router(practice.router)
