import os

# Tests use their own database and fake keys, set before the app is imported.
os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+psycopg://crane:crane@localhost:5432/crane_test")
os.environ["GROQ_API_KEY"] = "test-key"
os.environ["GEMINI_API_KEY"] = ""
os.environ["OPENAI_API_KEY"] = ""
os.environ["ENVIRONMENT"] = "development"
os.environ["PAYMENTS_SANDBOX_SECRET"] = "test-secret-not-for-real-use"
os.environ["BREVO_API_KEY"] = "test-brevo-key"
os.environ["MAIL_FROM"] = "verify@example.com"

import pytest
from fastapi.testclient import TestClient

from app import mailer, providers, security
from app.db import Base, SessionLocal, engine
from app.main import app
from app.seed import seed

_verification_codes: dict[str, str] = {}


@pytest.fixture(autouse=True)
def fresh_db(monkeypatch):
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    security._hits.clear()
    _verification_codes.clear()
    monkeypatch.setattr(mailer, "send_verification",
                        lambda email, code: _verification_codes.__setitem__(email, code))
    with SessionLocal() as db:
        seed(db)
    yield


@pytest.fixture
def fake_model(monkeypatch):
    """Replaces the network call, in tests only. Records what was sent."""
    calls = {"reply": ["Hello ", "there"], "error": None, "messages": None}

    async def stream(kind, base_url, key, model, messages, max_tokens):
        calls["messages"] = messages
        if calls["error"]:
            raise providers.ProviderError(calls["error"])
        for part in calls["reply"]:
            yield providers.Delta(part)
        yield providers.Usage(1000, 500)

    monkeypatch.setattr(providers, "stream", stream)
    return calls


def signup(email="amina@example.com"):
    client = TestClient(app)
    r = client.post("/api/auth/signup", json={"name": "Amina", "email": email, "password": "long-password"})
    assert r.status_code == 201, r.text
    code = _verification_codes.pop(email)
    verified = client.post("/api/auth/verify-email", json={"email": email, "code": code})
    assert verified.status_code == 200, verified.text
    return client
