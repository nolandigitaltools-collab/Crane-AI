import hashlib
import secrets
import time
from collections import defaultdict, deque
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
    if not user.email_verified:
        raise HTTPException(403, "Please verify your email address before continuing")
    return user


def admin_user(user: User = Depends(current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Administrator access required")
    return user


# Sliding-window limiter held in memory: correct for one server process.
# Move to Redis before running several API instances.
_hits: dict[str, deque] = defaultdict(deque)


def rate_limit(key: str, limit: int, window: int = 60) -> None:
    q, t = _hits[key], time.monotonic()
    while q and q[0] <= t - window:
        q.popleft()
    if len(q) >= limit:
        raise HTTPException(429, "Too many requests. Please wait a minute.")
    q.append(t)
