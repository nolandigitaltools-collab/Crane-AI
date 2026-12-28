from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy import text

from . import admin, api, gateway
from .config import get_settings
from .db import SessionLocal
from .seed import seed


@asynccontextmanager
async def lifespan(_: FastAPI):
    with SessionLocal() as db:
        seed(db)
    try:
        yield
    finally:
        await gateway.close_cache()


production = get_settings().environment == "production"
app = FastAPI(title="Crane AI API", lifespan=lifespan,
              docs_url=None if production else "/docs", openapi_url=None if production else "/openapi.json")


@app.middleware("http")
async def guard(request: Request, call_next):
    # CSRF defence: allow the configured site origins and the public Render frontend.
    origin = request.headers.get("origin")
    allowed_origins = {
        item.strip().rstrip("/")
        for item in get_settings().frontend_origin.split(",")
        if item.strip()
    }
    allowed_origins.add("https://crane-ai-web.onrender.com")
    if request.method not in ("GET", "HEAD", "OPTIONS") and origin \
            and origin.rstrip("/") not in allowed_origins:
        return JSONResponse({"detail": "Request blocked: unrecognised origin"}, 403)
    if int(request.headers.get("content-length") or 0) > 300_000:
        return JSONResponse({"detail": "Request too large"}, 413)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@app.get("/")
def root():
    return {
        "service": "Crane AI API",
        "status": "operational",
        "health_check": "/health",
    }


@app.get("/health")
@app.get("/api/health")
def health():
    # Keep the existing /api/health URL working while exposing /health for Render.
    try:
        with SessionLocal() as db:
            db.execute(text("SELECT 1"))
        return {"ok": True, "service": "Crane AI API", "database": "connected"}
    except Exception:
        return JSONResponse(
            status_code=503,
            content={"ok": False, "service": "Crane AI API", "database": "unavailable"},
        )


app.include_router(api.router)
app.include_router(admin.router)
