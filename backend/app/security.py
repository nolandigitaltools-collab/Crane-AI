import hashlib
import secrets
import time
from collections import deque
from datetime import timedelta

from argon2 import PasswordHasher
from argon2.exceptions import Argon2Error
from fastapi import Cookie, Depends, HTTPException
from sqlalchemy.orm import Session as DB

from .config import get_settings
from .db import get_db
from .models import Session, User, now

hasher = PasswordHasher()
COOKIE = "crane_session"


def hash_password(password: str) -> str:
    return hasher.hash(password)


def verify_password(stored: str, password: str) -> bool:
    try:
        return hasher.verify(stored, password)
    except Argon2Error:
        return False


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_session(db: DB, user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    days = get_settings().session_days
    db.add(Session(token_hash=_digest(token), user_id=user_id, expires_at=now() + timedelta(days=days)))
    return token


def destroy_session(db: DB, token: str) -> None:
    row = db.get(Session, _digest(token))
    if row:
        db.delete(row)


def current_user(crane_session: str | None = Cookie(default=None), db: DB = Depends(get_db)) -> User:
    row = db.get(Session, _digest(crane_session)) if crane_session else None
    if not row or row.expires_at < now():
        raise HTTPException(401, "Please sign in")
    user = db.get(User, row.user_id)
    if not user or user.suspended:
        raise HTTPException(403, "This account is suspended")
    return user


def admin_user(user: User = Depends(current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Administrator access required")
    return user


# Sliding-window limiter held in memory: correct for one server process.
# Move to a shared store before running several API processes or instances.
_hits: dict[str, deque[float]] = {}
_calls = 0
_MAX_WINDOW_SECONDS = 3600


def rate_limit(key: str, limit: int, window: int = 60) -> None:
    global _calls
    t = time.monotonic()
    q = _hits.get(key)
    if q is not None:
        while q and q[0] <= t - window:
            q.popleft()
        if not q:
            _hits.pop(key, None)
            q = None

    _calls += 1
    if _calls % 64 == 0:
        cutoff = t - _MAX_WINDOW_SECONDS
        stale = [k for k, hits in _hits.items() if not hits or hits[-1] <= cutoff]
        for stale_key in stale:
            _hits.pop(stale_key, None)

    if q is None:
        q = deque()
        _hits[key] = q
    if len(q) >= limit:
        raise HTTPException(429, "Too many requests. Please wait a minute.")
    q.append(t)
