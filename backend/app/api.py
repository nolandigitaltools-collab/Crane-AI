"""User-facing routes."""
from datetime import timedelta
from typing import Literal

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import delete, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session as DB

from . import credits, gateway, mailer, payments, security
from .config import get_settings
from .db import get_db
from .models import (Conversation, CreditTransaction, CreditWallet, Feedback, File, Message,
                     Payment, Plan, Profile, Session, Subscription, UsageRecord, User, now)

router = APIRouter(prefix="/api")
Module = Literal["chat", "research", "study", "business", "translate"]


class Signup(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class Login(BaseModel):
    email: EmailStr
    password: str = Field(max_length=128)


class Forgot(BaseModel):
    email: EmailStr


class VerifyEmail(BaseModel):
    email: EmailStr
    code: str = Field(pattern=r"^\\d{6}$")


class ResendVerification(BaseModel):
    email: EmailStr


class Reset(BaseModel):
    token: str = Field(max_length=200)
    password: str = Field(min_length=8, max_length=128)


def set_cookie(response: Response, token: str) -> None:
    s = get_settings()
    response.set_cookie(security.COOKIE, token, httponly=True, samesite="lax",
                        secure=s.environment == "production", max_age=s.session_days * 86400)


def me_payload(db: DB, user: User) -> dict:
    sub = credits.renew_if_due(db, user.id)
    plan = db.get(Plan, sub.plan_id)
    balance = db.get(CreditWallet, user.id, populate_existing=True).balance
    db.commit()
    return {"id": user.id, "email": user.email, "email_verified": user.email_verified, "role": user.role,
            "name": db.get(Profile, user.id).name, "credits": balance,
            "plan": {"id": plan.id, "name": plan.name, "monthly_credits": plan.monthly_credits},
            "renews_at": sub.period_end, "next_plan_id": sub.next_plan_id,
            "low_credits": balance <= plan.monthly_credits * 0.15}


@router.post("/auth/signup", status_code=201)
def signup(body: Signup, request: Request, tasks: BackgroundTasks, db: DB = Depends(get_db)):
    security.rate_limit(f"signup:{request.client.host}", 10, 3600)
    settings = get_settings()
    if not settings.brevo_api_key or not settings.mail_from:
        raise HTTPException(503, "Email verification is temporarily unavailable. Please try again later.")
    user = User(email=body.email.lower(), password_hash=security.hash_password(body.password),
                email_verified=False)
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An account with this email already exists")
    free = db.get(Plan, "free")
    db.add_all([Profile(user_id=user.id, name=body.name.strip()),
                CreditWallet(user_id=user.id, balance=0),
                Subscription(user_id=user.id, plan_id="free", period_end=now() + timedelta(days=30))])
    code, digest = mailer.make_verification_code(user.id, user.password_hash)
    user.email_verification_code_hash = digest
    user.email_verification_expires_at = now() + timedelta(seconds=mailer.VERIFICATION_LIFETIME)
    user.email_verification_sent_at = now()
    db.commit()
    tasks.add_task(mailer.send_verification, user.email, code)
    return {"verification_required": True, "email": user.email}


@router.post("/auth/verify-email")
def verify_email(body: VerifyEmail, request: Request, response: Response, db: DB = Depends(get_db)):
    email = body.email.lower()
    security.rate_limit(f"verify:{request.client.host}", 20, 900)
    security.rate_limit(f"verify-account:{email}", 8, 900)
    user = db.scalar(select(User).where(User.email == email))
    if not user or user.suspended:
        raise HTTPException(400, "The verification code is invalid or has expired")
    if user.email_verified:
        raise HTTPException(409, "This email address is already verified. Please log in.")
    if (not user.email_verification_code_hash or not user.email_verification_expires_at
            or user.email_verification_expires_at < now()
            or not mailer.verification_code_is_valid(user.id, body.code, user.password_hash,
                                                     user.email_verification_code_hash)):
        raise HTTPException(400, "The verification code is invalid or has expired")
    user.email_verified = True
    user.email_verification_code_hash = None
    user.email_verification_expires_at = None
    free = db.get(Plan, "free")
    credits.apply(db, user.id, free.monthly_credits, "signup", f"signup:{user.id}")
    set_cookie(response, security.create_session(db, user.id))
    db.commit()
    return me_payload(db, user)


@router.post("/auth/resend-verification", status_code=202)
def resend_verification(body: ResendVerification, request: Request, tasks: BackgroundTasks,
                        db: DB = Depends(get_db)):
    email = body.email.lower()
    security.rate_limit(f"verify-resend:{request.client.host}", 10, 3600)
    security.rate_limit(f"verify-resend-account:{email}", 3, 3600)
    user = db.scalar(select(User).where(User.email == email))
    if user and not user.suspended and not user.email_verified:
        sent_at = user.email_verification_sent_at
        if sent_at and (now() - sent_at).total_seconds() < 60:
            raise HTTPException(429, "Please wait a minute before requesting another code.")
        code, digest = mailer.make_verification_code(user.id, user.password_hash)
        user.email_verification_code_hash = digest
        user.email_verification_expires_at = now() + timedelta(seconds=mailer.VERIFICATION_LIFETIME)
        user.email_verification_sent_at = now()
        db.commit()
        tasks.add_task(mailer.send_verification, user.email, code)
    return {"ok": True}


@router.post("/auth/login")
def login(body: Login, request: Request, response: Response, db: DB = Depends(get_db)):
    security.rate_limit(f"login:{request.client.host}:{body.email.lower()}", 8, 300)
    security.rate_limit(f"login-account:{body.email.lower()}", 20, 900)
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not security.verify_password(user.password_hash, body.password):
        raise HTTPException(401, "Wrong email or password")
    if user.suspended:
        raise HTTPException(403, "This account is suspended")
    if not user.email_verified:
        raise HTTPException(403, "Please verify your email address before logging in. Request a new verification code.")
    set_cookie(response, security.create_session(db, user.id))
    db.commit()
    return me_payload(db, user)


@router.post("/auth/forgot", status_code=202)
def forgot(body: Forgot, request: Request, tasks: BackgroundTasks, db: DB = Depends(get_db)):
    email = body.email.lower()
    security.rate_limit(f"forgot:{request.client.host}", 10, 3600)
    security.rate_limit(f"forgot-account:{email}", 3, 3600)
    security.rate_limit("forgot-all", 100, 3600)
    user = db.scalar(select(User).where(User.email == email))
    if user and not user.suspended:
        tasks.add_task(mailer.send_reset, user.email, mailer.make_token(user.id, user.password_hash))
    # Same answer either way, so this cannot be used to find out who has an account.
    return {"ok": True}


@router.post("/auth/reset", status_code=204)
def reset(body: Reset, request: Request, db: DB = Depends(get_db)):
    security.rate_limit(f"reset:{request.client.host}", 20, 3600)
    user = db.get(User, mailer.token_user_id(body.token))
    if not user or user.suspended or not mailer.token_is_valid(body.token, user.password_hash):
        raise HTTPException(400, "This reset link is invalid or has expired")
    user.password_hash = security.hash_password(body.password)
    db.execute(delete(Session).where(Session.user_id == user.id))
    db.commit()


@router.post("/auth/logout", status_code=204)
def logout(request: Request, response: Response, db: DB = Depends(get_db)):
    token = request.cookies.get(security.COOKIE)
    if token:
        security.destroy_session(db, token)
        db.commit()
    response.delete_cookie(security.COOKIE)


@router.get("/me")
def me(user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    return me_payload(db, user)


@router.get("/plans")
def plans(db: DB = Depends(get_db)):
    return [{"id": p.id, "name": p.name, "price_ugx": p.price_ugx, "monthly_credits": p.monthly_credits}
            for p in db.scalars(select(Plan).order_by(Plan.price_ugx.asc().nulls_last()))]


@router.get("/models")
def models(db: DB = Depends(get_db)):
    ready = gateway.available_models(db)
    have = {m.category for m, _ in ready}
    return {"categories": [{"id": k, "label": v, "available": bool(ready) if k == "auto" else k in have}
                           for k, v in gateway.CATEGORIES.items()],
            "models": [{"id": m.id, "label": m.label, "category": m.category, "provider": p.name}
                       for m, p in ready]}


# ---- conversations

def owned(db: DB, user: User, conversation_id: str) -> Conversation:
    c = db.get(Conversation, conversation_id)
    if not c or c.user_id != user.id:
        raise HTTPException(404, "Conversation not found")  # same answer for missing and foreign
    return c


def conversation_json(c: Conversation) -> dict:
    return {"id": c.id, "title": c.title, "module": c.module, "updated_at": c.updated_at}


class NewConversation(BaseModel):
    module: Module = "chat"


class Rename(BaseModel):
    title: str = Field(min_length=1, max_length=200)


@router.get("/conversations")
def list_conversations(q: str = "", user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    query = select(Conversation).where(Conversation.user_id == user.id)
    if q:
        hit = select(Message.conversation_id).where(Message.content.icontains(q, autoescape=True))
        query = query.where(or_(Conversation.title.icontains(q, autoescape=True), Conversation.id.in_(hit)))
    return [conversation_json(c) for c in db.scalars(query.order_by(Conversation.updated_at.desc()).limit(100))]


@router.post("/conversations", status_code=201)
def create_conversation(body: NewConversation, user: User = Depends(security.current_user),
                        db: DB = Depends(get_db)):
    c = Conversation(user_id=user.id, module=body.module)
    db.add(c)
    db.commit()
    return conversation_json(c)


@router.get("/conversations/{cid}")
def get_conversation(cid: str, user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    c = owned(db, user, cid)
    rows = db.scalars(select(Message).where(Message.conversation_id == cid).order_by(Message.position)).all()
    files: dict[str, list[str]] = {}
    for f in db.scalars(select(File).where(File.message_id.in_([m.id for m in rows]))):
        files.setdefault(f.message_id, []).append(f.name)
    return conversation_json(c) | {"messages": [
        {"id": m.id, "role": m.role, "content": m.content, "status": m.status,
         "model": m.model_label, "files": files.get(m.id, [])} for m in rows]}


@router.patch("/conversations/{cid}")
def rename(cid: str, body: Rename, user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    c = owned(db, user, cid)
    c.title = body.title.strip()
    db.commit()
    return conversation_json(c)


@router.delete("/conversations/{cid}", status_code=204)
def remove(cid: str, user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    db.delete(owned(db, user, cid))
    db.commit()


class Send(BaseModel):
    content: str | None = Field(default=None, max_length=20_000)
    model: str = Field(default="auto", max_length=40)
    edit_message_id: str | None = None
    regenerate: bool = False
    file_ids: list[str] = Field(default_factory=list, max_length=3)


@router.post("/conversations/{cid}/stream")
def stream(cid: str, body: Send, user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    security.rate_limit(f"chat:{user.id}", 20)
    c = owned(db, user, cid)
    job = gateway.prepare(db, user, c, body.content, body.model, body.edit_message_id,
                          body.regenerate, body.file_ids)
    return StreamingResponse(gateway.run(job), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"})


class Upload(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    text: str = Field(min_length=1, max_length=40_000)


TEXT_TYPES = (".txt", ".md", ".csv", ".json", ".py", ".js", ".ts", ".html", ".css", ".sql")


@router.post("/files", status_code=201)
def upload(body: Upload, user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    security.rate_limit(f"file:{user.id}", 20)
    if not body.name.lower().endswith(TEXT_TYPES) or "\x00" in body.text:
        raise HTTPException(415, "Only plain text, Markdown, CSV, JSON and code files are supported for now")
    f = File(user_id=user.id, name=body.name, size=len(body.text.encode()), text=body.text)
    db.add(f)
    db.commit()
    return {"id": f.id, "name": f.name}


class Rating(BaseModel):
    rating: Literal[-1, 1]


@router.put("/messages/{mid}/feedback", status_code=204)
def feedback(mid: str, body: Rating, user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    message = db.get(Message, mid)
    if not message or message.role != "assistant":
        raise HTTPException(404, "Message not found")
    owned(db, user, message.conversation_id)
    row = db.scalar(select(Feedback).where(Feedback.user_id == user.id, Feedback.message_id == mid))
    if row:
        row.rating = body.rating
    else:
        db.add(Feedback(user_id=user.id, message_id=mid, rating=body.rating))
    db.commit()


# ---- usage, billing, account

@router.get("/usage")
def usage(user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    records = db.scalars(select(UsageRecord).where(UsageRecord.user_id == user.id)
                         .order_by(UsageRecord.created_at.desc()).limit(100))
    return [{"at": r.created_at, "model": r.model_label, "input_tokens": r.input_tokens,
             "output_tokens": r.output_tokens, "credits": r.credits, "status": r.status,
             "estimated": r.estimated} for r in records]


@router.get("/billing")
def billing(user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    rows = db.scalars(select(Payment).where(Payment.user_id == user.id).order_by(Payment.created_at.desc()))
    return {"sandbox": payments.GATEWAYS["sandbox"].configured(),
            "payments": [{"id": p.id, "at": p.created_at, "plan": p.plan_id, "method": p.method,
                          "amount_ugx": p.amount_ugx, "status": p.status, "gateway": p.gateway} for p in rows]}


class Checkout(BaseModel):
    plan_id: Literal["student", "plus", "pro"]
    method: Literal["mtn_momo", "airtel_money", "card"]


@router.post("/billing/checkout", status_code=201)
def checkout(body: Checkout, user: User = Depends(security.admin_user), db: DB = Depends(get_db)):
    security.rate_limit(f"checkout:{user.id}", 10)
    if not payments.GATEWAYS["sandbox"].configured():
        raise HTTPException(503, "Online payments are not open yet")
    plan = db.get(Plan, body.plan_id)
    p = Payment(user_id=user.id, plan_id=plan.id, gateway="sandbox", method=body.method,
                amount_ugx=plan.price_ugx)
    db.add(p)
    db.commit()
    return {"id": p.id, "status": p.status}


class Downgrade(BaseModel):
    plan_id: Literal["free", "student", "plus"] | None = None


@router.post("/billing/downgrade", status_code=204)
def downgrade(body: Downgrade, user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    """Record a change for the end of the period. Paid periods end on Free until paid again."""
    sub = credits.renew_if_due(db, user.id)
    sub.next_plan_id = body.plan_id
    db.commit()


@router.post("/payments/webhook/{name}")
async def webhook(name: str, request: Request, db: DB = Depends(get_db)):
    adapter = payments.GATEWAYS.get(name)
    event = adapter and adapter.verify(await request.body(), request.headers.get("x-signature", ""))
    if not event:
        raise HTTPException(401, "Invalid callback")
    if not payments.process(db, name, event):
        raise HTTPException(409, "Callback does not match a payment")
    db.commit()
    return {"ok": True}


@router.get("/account/export")
def export(user: User = Depends(security.current_user), db: DB = Depends(get_db)):
    chats = []
    for c in db.scalars(select(Conversation).where(Conversation.user_id == user.id)):
        messages = db.scalars(select(Message).where(Message.conversation_id == c.id).order_by(Message.position))
        chats.append(conversation_json(c) | {"messages": [{"role": m.role, "content": m.content} for m in messages]})
    return {"email": user.email, "name": db.get(Profile, user.id).name, "conversations": chats,
            "files": [{"name": f.name, "text": f.text}
                      for f in db.scalars(select(File).where(File.user_id == user.id))],
            "credit_history": [{"at": t.created_at, "amount": t.amount, "kind": t.kind} for t in
                               db.scalars(select(CreditTransaction).where(CreditTransaction.user_id == user.id))]}


class Confirm(BaseModel):
    password: str = Field(max_length=128)


@router.post("/account/delete", status_code=204)
def delete_account(body: Confirm, response: Response, user: User = Depends(security.current_user),
                   db: DB = Depends(get_db)):
    security.rate_limit(f"delete:{user.id}", 5, 300)
    if not security.verify_password(user.password_hash, body.password):
        raise HTTPException(401, "Wrong password")
    db.execute(delete(User).where(User.id == user.id))
    db.commit()
    response.delete_cookie(security.COOKIE)
