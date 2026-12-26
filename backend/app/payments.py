"""Payment gateway adapters. A plan is only activated by a verified server-side callback."""
import hashlib
import hmac
import json
from datetime import timedelta
from typing import Protocol

from sqlalchemy import select
from sqlalchemy.orm import Session as DB

from . import credits
from .config import get_settings
from .models import Payment, Plan, Subscription, now

STATUSES = {"PENDING", "SUCCESSFUL", "FAILED", "CANCELLED", "REFUNDED"}
ALLOWED = {"PENDING": {"SUCCESSFUL", "FAILED", "CANCELLED"}, "SUCCESSFUL": {"REFUNDED"}}


class Gateway(Protocol):
    name: str
    methods: tuple[str, ...]

    def configured(self) -> bool: ...
    def verify(self, body: bytes, signature: str) -> dict | None:
        """Return {'payment_id', 'status', 'amount_ugx'} only for an authentic callback."""


class SandboxGateway:
    """Test gateway. Moves no money. MTN, Airtel and card gateways implement the same interface."""
    name = "sandbox"
    methods = ("mtn_momo", "airtel_money", "card")

    def configured(self) -> bool:
        s = get_settings()
        return s.environment != "production" and len(s.payments_sandbox_secret) >= 16

    def sign(self, body: bytes) -> str:
        return hmac.new(get_settings().payments_sandbox_secret.encode(), body, hashlib.sha256).hexdigest()

    def verify(self, body: bytes, signature: str) -> dict | None:
        if not self.configured() or not hmac.compare_digest(self.sign(body), signature):
            return None
        try:
            return json.loads(body)
        except ValueError:
            return None


GATEWAYS: dict[str, Gateway] = {"sandbox": SandboxGateway()}


def process(db: DB, gateway: str, event: dict) -> bool:
    payment = db.scalar(select(Payment).where(Payment.id == str(event.get("payment_id")),
                                              Payment.gateway == gateway).with_for_update())
    status = event.get("status")
    if not payment or status not in STATUSES or event.get("amount_ugx") != payment.amount_ugx:
        return False
    if status == payment.status:
        return True  # duplicate delivery
    if status not in ALLOWED.get(payment.status, set()):
        return False
    payment.status = status
    sub = db.scalar(select(Subscription).where(Subscription.user_id == payment.user_id).with_for_update())
    if status == "SUCCESSFUL":
        plan = db.get(Plan, payment.plan_id)
        sub.plan_id, sub.status, sub.next_plan_id = plan.id, "active", None
        sub.period_end = now() + timedelta(days=30)
        credits.reset_balance(db, payment.user_id, plan.monthly_credits, f"payment:{payment.id}")
    elif status == "REFUNDED" and sub.plan_id == payment.plan_id:
        sub.plan_id, sub.status = "free", "active"
        credits.reset_balance(db, payment.user_id, 0, f"refund:{payment.id}")
    return True
