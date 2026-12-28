import asyncio

from app.config import Settings
from app.main import BodySizeLimitMiddleware


def run_asgi(middleware_class, chunks):
    sent = []
    pending = list(chunks)

    async def receive():
        if pending:
            body = pending.pop(0)
            return {"type": "http.request", "body": body, "more_body": bool(pending)}
        return {"type": "http.disconnect"}

    async def app(scope, receive, send):
        received = bytearray()
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                break
            received.extend(message.get("body", b""))
            if not message.get("more_body", False):
                break
        await send({"type": "http.response.start", "status": 200, "headers": []})
        # Separate response chunks prove that streaming responses pass through.
        await send({"type": "http.response.body", "body": bytes(received[:2]), "more_body": True})
        await send({"type": "http.response.body", "body": bytes(received[2:]), "more_body": False})

    scope = {"type": "http", "method": "POST", "path": "/", "headers": []}

    async def capture(message):
        sent.append(message)

    async def go():
        await middleware_class(app)(scope, receive, capture)

    asyncio.run(go())
    return sent


def test_body_limit_counts_chunked_request_bytes_and_preserves_streaming():
    middleware = lambda app: BodySizeLimitMiddleware(app, max_bytes=5)
    ok = run_asgi(middleware, [b"ab", b"c", b"de"])
    assert ok[0]["status"] == 200
    assert [item.get("body", b"") for item in ok[1:]] == [b"ab", b"cde"]

    too_large = run_asgi(middleware, [b"abc", b"def"])
    assert too_large[0]["status"] == 413
    assert b"Request too large" in too_large[1]["body"]


def test_render_environment_enables_production(monkeypatch):
    monkeypatch.delenv("RENDER", raising=False)
    assert Settings(_env_file=None, environment="development").production is False
    monkeypatch.setenv("RENDER", "true")
    assert Settings(_env_file=None, environment="development").production is True
    monkeypatch.delenv("RENDER", raising=False)
    assert Settings(_env_file=None, environment="production").production is True
