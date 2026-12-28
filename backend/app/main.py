from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from sqlalchemy import text

from . import admin, api
from .config import get_settings
from .db import SessionLocal
from .seed import seed


MAX_REQUEST_BYTES = 300_000


class BodySizeLimitMiddleware:
    """Buffer request bodies up to the limit; pass responses through unchanged."""

    def __init__(self, app, max_bytes: int = MAX_REQUEST_BYTES):
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        body = bytearray()
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            if message["type"] != "http.request":
                continue
            chunk = message.get("body", b"")
            if len(body) + len(chunk) > self.max_bytes:
                response = JSONResponse({"detail": "Request too large"}, status_code=413)
                await response(scope, receive, send)
                return
            body.extend(chunk)
            if not message.get("more_body", False):
                break

        buffered = bytes(body)
        first = True

        async def replay_receive():
            nonlocal first
            if first:
                first = False
                return {"type": "http.request", "body": buffered, "more_body": False}
            return await receive()

        async def security_headers(message):
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", []))
                headers.append((b"x-content-type-options", b"nosniff"))
                if get_settings().production:
                    headers.append((b"strict-transport-security",
                                    b"max-age=31536000; includeSubDomains"))
                message["headers"] = headers
            await send(message)

        await self.app(scope, replay_receive, security_headers)


@asynccontextmanager
async def lifespan(_: FastAPI):
    with SessionLocal() as db:
        seed(db)
    yield


settings = get_settings()
app = FastAPI(title="Crane AI API", lifespan=lifespan,
              docs_url=None if settings.production else "/docs",
              openapi_url=None if settings.production else "/openapi.json")
app.add_middleware(BodySizeLimitMiddleware)


@app.middleware("http")
async def guard(request, call_next):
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
    return await call_next(request)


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
