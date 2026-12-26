"""Admin routes. Every route requires the admin role; every change is audit logged."""
import json
import re
from datetime import timedelta
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, HttpUrl
from sqlalchemy import func, select
from sqlalchemy.orm import Session as DB

from . import credits, payments, providers, security
from .db import get_db
from .models import (AIModel, AIProvider, AuditLog, CreditWallet, Payment, Plan, Profile, Session,
                     Subscription, UsageRecord, User, now)

router = APIRouter(prefix="/api/admin", dependencies=[Depends(security.admin_user)])


def audit(db: DB, admin: User, action: str, **detail) -> None:
    db.add(AuditLog(actor_id=admin.id, action=action, detail=detail))


@router.get("/overview")
def overview(db: DB = Depends(get_db)):
    month = now() - timedelta(days=30)
    count = lambda q: db.scalar(q) or 0
    return {
        "users": count(select(func.count(User.id))),
        "active_users_30d": count(select(func.count(func.distinct(UsageRecord.user_id)))
                                  .where(UsageRecord.created_at > month)),
        "revenue_ugx_30d_live": count(select(func.sum(Payment.amount_ugx)).where(
            Payment.status == "SUCCESSFUL", Payment.gateway != "sandbox", Payment.created_at > month)),
        "requests_30d": count(select(func.count(UsageRecord.id)).where(UsageRecord.created_at > month)),
        "provider_errors_30d": count(select(func.count(UsageRecord.id)).where(
            UsageRecord.status == "error", UsageRecord.created_at > month)),
        "credits_used_30d": count(select(func.sum(UsageRecord.credits)).where(UsageRecord.created_at > month)),
        "ai_cost_usd_30d": round(count(select(func.sum(UsageRecord.cost_usd))
                                       .where(UsageRecord.created_at > month)), 4),
        "tokens_30d": count(select(func.sum(UsageRecord.input_tokens + UsageRecord.output_tokens))
                            .where(UsageRecord.created_at > month)),
    }


@router.get("/analytics")
def analytics(db: DB = Depends(get_db)):
    since = now() - timedelta(days=30)
    day = func.date(UsageRecord.created_at)
    daily = db.execute(select(day, func.count(), func.sum(UsageRecord.credits), func.sum(UsageRecord.cost_usd))
                       .where(UsageRecord.created_at > since).group_by(day).order_by(day)).all()
    by_model = db.execute(select(UsageRecord.model_label, func.count(), func.sum(UsageRecord.credits),
                                 func.sum(UsageRecord.cost_usd))
                          .where(UsageRecord.created_at > since).group_by(UsageRecord.model_label)).all()
    row = lambda name, r, c, usd: {"name": str(name), "requests": r, "credits": c or 0, "cost_usd": round(usd or 0, 4)}
    return {"daily": [row(*d) for d in daily], "models": [row(*m) for m in by_model]}


@router.get("/users")
def users(q: str = "", db: DB = Depends(get_db)):
    query = (select(User, Profile.name, CreditWallet.balance, Subscription.plan_id)
             .join(Profile, Profile.user_id == User.id).join(CreditWallet, CreditWallet.user_id == User.id)
             .join(Subscription, Subscription.user_id == User.id).order_by(User.created_at.desc()).limit(100))
    if q:
        query = query.where(User.email.icontains(q, autoescape=True) | Profile.name.icontains(q, autoescape=True))
    return [{"id": u.id, "email": u.email, "name": n, "role": u.role, "suspended": u.suspended,
             "credits": b, "plan": p} for u, n, b, p in db.execute(query)]


class UserChange(BaseModel):
    suspended: bool | None = None
    plan_id: Literal["free", "student", "plus", "pro", "business"] | None = None
    credit_adjustment: int | None = Field(default=None, ge=-1_000_000, le=1_000_000)
    request_id: str | None = Field(default=None, max_length=60)


@router.patch("/users/{user_id}", status_code=204)
def change_user(user_id: str, body: UserChange, admin: User = Depends(security.admin_user),
                db: DB = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if body.suspended is not None:
        if user.id == admin.id:
            raise HTTPException(400, "You cannot suspend yourself")
        user.suspended = body.suspended
        if body.suspended:
            for s in db.scalars(select(Session).where(Session.user_id == user.id)):
                db.delete(s)
    if body.plan_id:
        sub = db.scalar(select(Subscription).where(Subscription.user_id == user.id))
        sub.plan_id, sub.period_end = body.plan_id, now() + timedelta(days=30)
    if body.credit_adjustment:
        if not body.request_id:
            raise HTTPException(422, "request_id is required for credit changes")
        try:
            credits.apply(db, user.id, body.credit_adjustment, "admin", f"admin:{body.request_id}")
        except credits.InsufficientCredits:
            raise HTTPException(400, "That would make the balance negative")
    audit(db, admin, "user.update", user_id=user_id, **body.model_dump(exclude_none=True))
    db.commit()


@router.get("/providers")
def list_providers(db: DB = Depends(get_db)):
    since = now() - timedelta(hours=24)
    out = []
    for p in db.scalars(select(AIProvider).order_by(AIProvider.name)):
        stats = dict(db.execute(select(UsageRecord.status, func.count()).join(
            AIModel, AIModel.id == UsageRecord.model_id).where(
            AIModel.provider_id == p.id, UsageRecord.created_at > since).group_by(UsageRecord.status)).all())
        out.append({"id": p.id, "name": p.name, "kind": p.kind, "base_url": p.base_url,
                    "api_key_env": p.api_key_env, "key_configured": bool(providers.api_key(p.api_key_env)),
                    "enabled": p.enabled, "requests_24h": sum(stats.values()),
                    "errors_24h": stats.get("error", 0)})
    return out


class ProviderIn(BaseModel):
    id: str = Field(pattern=r"^[a-z0-9-]{2,30}$")
    name: str = Field(min_length=1, max_length=60)
    kind: Literal["openai", "gemini"]
    base_url: HttpUrl
    # Must look like an AI key variable, so it can never point at DATABASE_URL or APP_SECRET.
    api_key_env: str = Field(pattern=r"^[A-Z][A-Z0-9_]{1,50}_API_KEY$")
    enabled: bool = True


@router.put("/providers/{provider_id}", status_code=204)
def save_provider(provider_id: str, body: ProviderIn, admin: User = Depends(security.admin_user),
                  db: DB = Depends(get_db)):
    if body.base_url.scheme != "https":
        raise HTTPException(422, "Provider URLs must use https")
    data = body.model_dump(mode="json") | {"id": provider_id, "base_url": str(body.base_url).rstrip("/")}
    row = db.get(AIProvider, provider_id)
    if row:
        for k, v in data.items():
            setattr(row, k, v)
    else:
        db.add(AIProvider(**data))
    audit(db, admin, "provider.save", provider=provider_id, base_url=data["base_url"])
    db.commit()


class ModelIn(BaseModel):
    provider_id: str
    model_id: str = Field(min_length=1, max_length=100, pattern=r"^[A-Za-z0-9._:/-]+$")
    label: str = Field(min_length=1, max_length=80)
    category: Literal["reasoning", "fast", "coding", "research", "african"]
    input_rate: int = Field(ge=0, le=100_000)
    output_rate: int = Field(ge=1, le=100_000)
    input_cost_usd: float = Field(default=0, ge=0, le=10_000)
    output_cost_usd: float = Field(default=0, ge=0, le=10_000)
    max_output_tokens: int = Field(default=2048, ge=128, le=32_000)
    enabled: bool = True
    priority: int = Field(default=100, ge=0, le=1000)


@router.get("/models")
def list_models(db: DB = Depends(get_db)):
    return [{"id": m.id, **{k: getattr(m, k) for k in ModelIn.model_fields}}
            for m in db.scalars(select(AIModel).order_by(AIModel.category, AIModel.priority))]


@router.post("/models", status_code=201)
@router.put("/models/{model_id}")
def save_model(body: ModelIn, model_id: str | None = None, admin: User = Depends(security.admin_user),
               db: DB = Depends(get_db)):
    if not db.get(AIProvider, body.provider_id):
        raise HTTPException(422, "Unknown provider")
    row = db.get(AIModel, model_id) if model_id else AIModel()
    if not row:
        raise HTTPException(404, "Model not found")
    for k, v in body.model_dump().items():
        setattr(row, k, v)
    db.add(row)
    db.flush()
    audit(db, admin, "model.save", model=row.id, **body.model_dump())
    db.commit()
    return {"id": row.id}


class PlanIn(BaseModel):
    price_ugx: int | None = Field(default=None, ge=0, le=100_000_000)
    monthly_credits: int = Field(ge=0, le=10_000_000)


@router.put("/plans/{plan_id}", status_code=204)
def save_plan(plan_id: str, body: PlanIn, admin: User = Depends(security.admin_user), db: DB = Depends(get_db)):
    plan = db.get(Plan, plan_id)
    if not plan:
        raise HTTPException(404, "Plan not found")
    plan.price_ugx, plan.monthly_credits = body.price_ugx, body.monthly_credits
    audit(db, admin, "plan.save", plan=plan_id, **body.model_dump())
    db.commit()


@router.get("/payments")
def list_payments(db: DB = Depends(get_db)):
    q = select(Payment, User.email).join(User).order_by(Payment.created_at.desc()).limit(200)
    return [{"id": p.id, "at": p.created_at, "email": e, "plan": p.plan_id, "method": p.method,
             "amount_ugx": p.amount_ugx, "status": p.status, "gateway": p.gateway} for p, e in db.execute(q)]


class SandboxResult(BaseModel):
    status: Literal["SUCCESSFUL", "FAILED", "CANCELLED", "REFUNDED"]


@router.post("/payments/{payment_id}/sandbox", status_code=204)
def sandbox_result(payment_id: str, body: SandboxResult, admin: User = Depends(security.admin_user),
                   db: DB = Depends(get_db)):
    adapter = payments.GATEWAYS["sandbox"]
    p = db.get(Payment, payment_id)
    if not adapter.configured() or not p or p.gateway != "sandbox":
        raise HTTPException(404, "No sandbox payment with that id")
    raw = json.dumps({"payment_id": p.id, "status": body.status, "amount_ugx": p.amount_ugx}).encode()
    if not payments.process(db, "sandbox", adapter.verify(raw, adapter.sign(raw))):
        raise HTTPException(409, "That status change is not allowed")
    audit(db, admin, "payment.sandbox", payment=p.id, status=body.status)
    db.commit()


@router.get("/audit")
def audit_log(db: DB = Depends(get_db)):
    return [{"at": a.created_at, "actor": a.actor_id, "action": a.action, "detail": a.detail}
            for a in db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(200))]
