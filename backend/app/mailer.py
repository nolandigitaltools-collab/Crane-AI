"""Password reset links and the email that carries them (Brevo HTTP API)."""
import hashlib
import hmac
import logging
import secrets
import time

import httpx

from .config import get_settings

log = logging.getLogger(__name__)
LIFETIME = 30 * 60
VERIFICATION_LIFETIME = 10 * 60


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


def make_verification_code(user_id: str, password_hash: str) -> tuple[str, str]:
    """Create a short-lived six-digit code and a keyed digest for storage."""
    code = f"{secrets.randbelow(1_000_000):06d}"
    digest = hmac.new(password_hash.encode(), f"verify:{user_id}:{code}".encode(), hashlib.sha256).hexdigest()
    return code, digest


def verification_code_is_valid(user_id: str, code: str, password_hash: str, stored_digest: str) -> bool:
    expected = hmac.new(password_hash.encode(), f"verify:{user_id}:{code}".encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(stored_digest.encode(), expected.encode())


def send_verification(email: str, code: str) -> None:
    s = get_settings()
    if not s.brevo_api_key or not s.mail_from:
        log.error("Verification email not sent: BREVO_API_KEY or MAIL_FROM is missing")
        return
    try:
        r = httpx.post("https://api.brevo.com/v3/smtp/email", timeout=15,
                       headers={"api-key": s.brevo_api_key},
                       json={"sender": {"name": "Crested Crane AI by TURNELS", "email": s.mail_from},
                             "to": [{"email": email}],
                             "subject": "Verify your Crested Crane AI email address",
                             "textContent": (
                                 "Hello,\\n\\nThank you for creating a Crested Crane AI account. "
                                 "Please enter the verification code below on the sign-up page to confirm "
                                 "that this email address belongs to you.\\n\\n"
                                 f"Your verification code: {code}\\n\\n"
                                 "This code expires in 10 minutes and can be used only once. "
                                 "For your security, do not share this code with anyone. "
                                 "Crested Crane AI and TURNELS will never ask you to disclose it.\\n\\n"
                                 "If you did not create this account, you can safely ignore this email.\\n\\n"
                                 "Kind regards,\\nCrested Crane AI by TURNELS"
                             )})
        if r.is_error:
            log.error("Verification email refused by Brevo: HTTP %s %s", r.status_code, r.text[:200])
        else:
            log.info("Verification email accepted by Brevo")
    except httpx.HTTPError as e:
        log.error("Verification email failed: %s", type(e).__name__)
