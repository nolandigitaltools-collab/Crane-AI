import asyncio
import json
from concurrent.futures import ThreadPoolExecutor

import httpx
import pytest
from sqlalchemy import select

from app import credits, gateway, providers
from app.db import SessionLocal
from app.models import CreditWallet, Message, User
from app.payments import GATEWAYS

from .conftest import signup


def new_chat(client):
    return client.post("/api/conversations", json={}).json()["id"]


def send(client, cid, **body):
    return client.post(f"/api/conversations/{cid}/stream", json=body)


def balance(client):
    return client.get("/api/me").json()["credits"]


def test_signup_requires_email_verification():
    from .conftest import _verification_codes
    from fastapi.testclient import TestClient
    from app.main import app
    c = TestClient(app)
    email = "verify-me@example.com"
    r = c.post("/api/auth/signup", json={"name": "Verify Me", "email": email, "password": "long-password"})
    assert r.status_code == 201 and r.json()["verification_required"] is True
    assert c.get("/api/me").status_code == 401
    creds = {"email": email, "password": "long-password"}
    assert c.post("/api/auth/login", json=creds).status_code == 403
    code = _verification_codes.pop(email)
    wrong_code = "999999" if code != "999999" else "000000"
    assert c.post("/api/auth/verify-email", json={"email": email, "code": wrong_code}).status_code == 400
    verified = c.post("/api/auth/verify-email", json={"email": email, "code": code})
    assert verified.status_code == 200 and verified.json()["email_verified"] is True
    assert verified.json()["credits"] == 50
    assert c.post("/api/auth/verify-email", json={"email": email, "code": code}).status_code == 409


def test_login_logout_and_wrong_password():
    c = signup()
    assert c.get("/api/me").json()["credits"] == 50
    c.post("/api/auth/logout")
    assert c.get("/api/me").status_code == 401
    creds = {"email": "amina@example.com", "password": "nope-nope"}
    assert c.post("/api/auth/login", json=creds).status_code == 401
    assert c.post("/api/auth/login", json=creds | {"password": "long-password"}).status_code == 200


def test_stream_persists_and_charges(fake_model):
    c = signup()
    cid = new_chat(c)
    r = send(c, cid, content="hi")
    assert r.status_code == 200 and '"type": "done"' in r.text
    messages = c.get(f"/api/conversations/{cid}").json()["messages"]
    assert [(m["role"], m["content"]) for m in messages] == [("user", "hi"), ("assistant", "Hello there")]
    assert balance(c) == 48  # 1000 in x1 + 500 out x2 = 2 credits
    assert c.get("/api/usage").json()[0]["credits"] == 2


def test_provider_failure_refunds_in_full(fake_model):
    fake_model["error"] = "The AI provider returned an error (500)."
    c = signup()
    r = send(c, new_chat(c), content="hi")
    assert "error (500)" in r.text
    assert balance(c) == 50


def test_edit_and_regenerate_keep_order(fake_model):
    c = signup()
    cid = new_chat(c)
    send(c, cid, content="one")
    send(c, cid, content="two")
    first = c.get(f"/api/conversations/{cid}").json()["messages"][0]["id"]
    send(c, cid, content="one edited", edit_message_id=first)
    fake_model["reply"] = ["again"]
    send(c, cid, regenerate=True)
    got = [m["content"] for m in c.get(f"/api/conversations/{cid}").json()["messages"]]
    assert got == ["one edited", "again"]


def test_users_cannot_reach_each_others_data(fake_model):
    a, b = signup(), signup("brian@example.com")
    cid = new_chat(a)
    send(a, cid, content="secret plan")
    mid = a.get(f"/api/conversations/{cid}").json()["messages"][1]["id"]
    fid = a.post("/api/files", json={"name": "a.txt", "text": "private"}).json()["id"]
    assert b.get(f"/api/conversations/{cid}").status_code == 404
    assert b.patch(f"/api/conversations/{cid}", json={"title": "x"}).status_code == 404
    assert b.delete(f"/api/conversations/{cid}").status_code == 404
    assert send(b, cid, content="hi").status_code == 404
    assert b.put(f"/api/messages/{mid}/feedback", json={"rating": 1}).status_code == 404
    assert send(b, new_chat(b), content="hi", file_ids=[fid]).status_code == 404
    assert b.get("/api/conversations?q=secret").json() == []


def test_attachment_reaches_model(fake_model):
    c = signup()
    fid = c.post("/api/files", json={"name": "notes.txt", "text": "matooke prices"}).json()["id"]
    send(c, new_chat(c), content="summarise", file_ids=[fid])
    assert "matooke prices" in fake_model["messages"][-1]["content"]


def test_unavailable_choice_is_refused_not_swapped(fake_model):
    c = signup()
    r = send(c, new_chat(c), content="hi", model="african")
    assert r.status_code == 503 and balance(c) == 50


def test_no_credits(fake_model):
    c = signup()
    cid = new_chat(c)
    with SessionLocal() as db:
        db.scalar(select(CreditWallet)).balance = 0
        db.commit()
    assert send(c, cid, content="hi").status_code == 402
    assert c.get(f"/api/conversations/{cid}").json()["messages"] == []  # rolled back


def test_concurrent_deductions_never_overdraw():
    signup()
    with SessionLocal() as db:
        uid = db.scalar(select(User.id))

    def spend(i):
        with SessionLocal() as db:
            try:
                credits.apply(db, uid, -10, "usage", f"k{i}")
                db.commit()
                return True
            except credits.InsufficientCredits:
                return False

    with ThreadPoolExecutor(8) as pool:
        assert sum(pool.map(spend, range(8))) == 5
    with SessionLocal() as db:
        assert db.get(CreditWallet, uid).balance == 0


def test_same_key_applies_once():
    signup()
    with SessionLocal() as db:
        uid = db.scalar(select(User.id))
        assert credits.apply(db, uid, -10, "usage", "same")
        assert not credits.apply(db, uid, -10, "usage", "same")


def test_stopping_saves_partial_reply(fake_model):
    c = signup()
    cid = new_chat(c)
    with SessionLocal() as db:
        from app.models import Conversation
        job = gateway.prepare(db, db.scalar(select(User)), db.get(Conversation, cid), "hi", "auto",
                              None, False, [])

    async def stop_early():
        g = gateway.run(job)
        await g.__anext__()
        await g.__anext__()
        await g.aclose()

    asyncio.run(stop_early())
    with SessionLocal() as db:
        reply = db.get(Message, job["reply_id"])
        assert (reply.content, reply.status) == ("Hello ", "stopped")
    assert 40 < balance(c) < 50


def test_payment_needs_signature_and_matching_amount():
    c = signup()
    pid = c.post("/api/billing/checkout", json={"plan_id": "student", "method": "mtn_momo"}).json()["id"]
    assert c.get("/api/me").json()["plan"]["id"] == "free"

    def callback(amount, signature=None):
        raw = json.dumps({"payment_id": pid, "status": "SUCCESSFUL", "amount_ugx": amount}).encode()
        return c.post("/api/payments/webhook/sandbox", content=raw,
                      headers={"x-signature": signature or GATEWAYS["sandbox"].sign(raw)})

    assert callback(5000, "forged").status_code == 401
    assert callback(1).status_code == 409
    assert callback(5000).status_code == 200
    assert callback(5000).status_code == 200  # duplicate delivery
    me = c.get("/api/me").json()
    assert (me["plan"]["id"], me["credits"]) == ("student", 1000)


def test_admin_is_protected_and_can_manage():
    c, other = signup("boss@example.com"), signup()
    assert c.get("/api/admin/users").status_code == 403
    with SessionLocal() as db:
        db.scalar(select(User).where(User.email == "boss@example.com")).role = "admin"
        db.commit()
    target = next(u for u in c.get("/api/admin/users").json() if u["email"] == "amina@example.com")
    body = {"credit_adjustment": 50, "request_id": "abc"}
    c.patch(f"/api/admin/users/{target['id']}", json=body)
    c.patch(f"/api/admin/users/{target['id']}", json=body)
    assert balance(other) == 100
    bad = {"id": "evil", "name": "x", "kind": "openai", "base_url": "https://example.com",
           "api_key_env": "DATABASE_URL"}
    assert c.put("/api/admin/providers/evil", json=bad).status_code == 422
    c.patch(f"/api/admin/users/{target['id']}", json={"suspended": True})
    assert other.get("/api/me").status_code in (401, 403)


def test_foreign_origin_is_blocked():
    c = signup()
    r = c.post("/api/conversations", json={}, headers={"origin": "https://evil.example"})
    assert r.status_code == 403


def test_export_and_delete_account(fake_model):
    c = signup()
    send(c, new_chat(c), content="hi")
    assert c.get("/api/account/export").json()["conversations"][0]["messages"]
    assert c.post("/api/account/delete", json={"password": "long-password"}).status_code == 204
    with SessionLocal() as db:
        assert db.scalar(select(User)) is None and db.scalar(select(Message)) is None


def collect(kind, handler):
    async def go():
        return [x async for x in providers.stream(
            kind, "https://p.test/v1", "k", "m",
            [{"role": "system", "content": "s"}, {"role": "user", "content": "u"}], 100,
            transport=httpx.MockTransport(handler))]
    return asyncio.run(go())


def sse(*events):
    return httpx.Response(200, text="".join(f"data: {json.dumps(e)}\n\n" for e in events))


def test_openai_adapter():
    out = collect("openai", lambda r: sse({"choices": [{"delta": {"content": "Hi"}}]},
                                          {"choices": [], "usage": {"prompt_tokens": 3, "completion_tokens": 1}}))
    assert out == [providers.Delta("Hi"), providers.Usage(3, 1)]


def test_gemini_adapter():
    seen = {}

    def handler(request):
        seen.update(json.loads(request.content), url=str(request.url))
        return sse({"candidates": [{"content": {"parts": [{"text": "Hi"}]}}],
                    "usageMetadata": {"promptTokenCount": 3, "candidatesTokenCount": 1, "thoughtsTokenCount": 2}})

    assert collect("gemini", handler) == [providers.Delta("Hi"), providers.Usage(3, 3)]
    assert seen["systemInstruction"] and ":streamGenerateContent" in seen["url"]


@pytest.mark.parametrize("status,words", [(429, "rate limiting"), (401, "API key"), (500, "500")])
def test_provider_errors_are_readable(status, words):
    with pytest.raises(providers.ProviderError, match=words):
        collect("openai", lambda r: httpx.Response(status))
