from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from . import admin, api
from .config import get_settings
from .db import SessionLocal
from .seed import seed


@asynccontextmanager
async def lifespan(_: FastAPI):
    with SessionLocal() as db:
        seed(db)
    yield


production = get_settings().environment == "production"
app = FastAPI(title="Crane AI API", lifespan=lifespan,
              docs_url=None if production else "/docs", openapi_url=None if production else "/openapi.json")


@app.middleware("http")
async def guard(request: Request, call_next):
    # CSRF defence on top of SameSite cookies: browser writes must come from our site.
    origin = request.headers.get("origin")
    if request.method not in ("GET", "HEAD", "OPTIONS") and origin \
            and origin not in get_settings().frontend_origin.split(","):
        return JSONResponse({"detail": "Request blocked: unrecognised origin"}, 403)
    if int(request.headers.get("content-length") or 0) > 300_000:
        return JSONResponse({"detail": "Request too large"}, 413)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@app.get("/api/health")
def health():
    return {"ok": True}


app.include_router(api.router)
app.include_router(admin.router)
