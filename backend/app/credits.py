"""Credit ledger. Every balance change is one conditional UPDATE plus one ledger row,
in the caller's transaction, so concurrent requests cannot overdraw a wallet."""
import math
from datetime import timedelta

from sqlalchemy import select, update
from sqlalchemy.orm import Session as DB

from .models import CreditTransaction, CreditWallet, Plan, Subscription, now


class InsufficientCredits(Exception):
    pass


def apply(db: DB, user_id: str, amount: int, kind: str, key: str) -> bool:
    """Add (positive) or deduct (negative). Returns False if `key` was already applied."""
    # Lock the wallet first so two calls with the same key are serialised.
    db.execute(select(CreditWallet).where(CreditWallet.user_id == user_id).with_for_update())
    if db.scalar(select(CreditTransaction.id).where(CreditTransaction.idempotency_key == key)):
        return False
    result = db.execute(
        update(CreditWallet)
        .where(CreditWallet.user_id == user_id, CreditWallet.balance + amount >= 0)
        .values(balance=CreditWallet.balance + amount)
    )
    if result.rowcount != 1:
        raise InsufficientCredits()
    db.add(CreditTransaction(user_id=user_id, amount=amount, kind=kind, idempotency_key=key))
    db.flush()
    return True


def cost(input_tokens: int, output_tokens: int, input_rate: int, output_rate: int) -> int:
    if input_tokens + output_tokens == 0:
        return 0
    return max(1, math.ceil((input_tokens * input_rate + output_tokens * output_rate) / 1000))


def renew_if_due(db: DB, user_id: str) -> Subscription:
    """Lazy monthly renewal. Paid plans drop to Free unless a payment renewed them."""
    sub = db.scalar(select(Subscription).where(Subscription.user_id == user_id).with_for_update())
    if sub.period_end > now():
        return sub
    ended = sub.period_end
    sub.plan_id, sub.next_plan_id, sub.status = "free", None, "active"
    sub.period_end = now() + timedelta(days=30)
    reset_balance(db, user_id, db.get(Plan, "free").monthly_credits, f"renew:{user_id}:{ended.isoformat()}")
    return sub


def reset_balance(db: DB, user_id: str, target: int, key: str) -> None:
    wallet = db.scalar(select(CreditWallet).where(CreditWallet.user_id == user_id).with_for_update())
    apply(db, user_id, target - wallet.balance, "plan_reset", key)
