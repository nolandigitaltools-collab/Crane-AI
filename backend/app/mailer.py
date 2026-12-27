"""Password reset links and the email that carries them (Brevo HTTP API)."""
import hashlib
import hmac
import logging
import time

import httpx

from .config import get_settings

log = logging.getLogger(__name__)
LIFETIME = 30 * 60


def _sign(user_id: str, expires: int, password_hash: str) -> str:
    # Keyed with the stored password hash: the link stops working once the password changes.
    return hmac.new(password_hash.encode(), f"reset:{user_id}:{expires}".encode(), hashlib.sha256).hexdigest()


def make_token(user_id: str, password_hash: str) -> str:
    expires = int(time.time()) + LIFETIME
    return f"{user_id}.{expires}.{_sign(user_id, expires, password_hash)}"


def token_user_id(token: str) -> str:
    return token.split(".", 1)[0]


def token_is_valid(token: str, password_hash: str) -> bool:
    try:
        user_id, expires, signature = token.split(".")
        expected = _sign(user_id, int(expires), password_hash)
        return int(expires) >= time.time() and hmac.compare_digest(signature.encode(), expected.encode())
    except ValueError:
        return False


def send_reset(email: str, token: str) -> None:
    s = get_settings()
    if not s.brevo_api_key or not s.mail_from:
        log.error("Password reset email not sent: BREVO_API_KEY or MAIL_FROM is missing")
        return
    link = f"{s.app_url.rstrip('/')}/login#reset={token}"
    try:
        r = httpx.post("https://api.brevo.com/v3/smtp/email", timeout=15,
                       headers={"api-key": s.brevo_api_key},
                       json={"sender": {"name": "Crested Crane AI", "email": s.mail_from},
                             "to": [{"email": email}],
                             "subject": "Reset your Crested Crane AI password",
                             "textContent": "Open this link to choose a new password. It works for 30 minutes.\n\n"
                                            f"{link}\n\nIf you did not ask for this, ignore this email."})
        if r.is_error:
            log.error("Password reset email refused by Brevo: HTTP %s %s", r.status_code, r.text[:200])
        else:
            log.warning("Password reset email accepted by Brevo")
    except httpx.HTTPError as e:
        log.error("Password reset email failed: %s", type(e).__name__)
