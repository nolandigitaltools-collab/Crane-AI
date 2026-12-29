"""Database schema. Credits are whole integers so balances never drift."""
import uuid
from datetime import datetime, timezone

from sqlalchemy import (JSON, Boolean, CheckConstraint, DateTime, ForeignKey, Integer,
                        String, Text, UniqueConstraint, Float)
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


def uid() -> str:
    return str(uuid.uuid4())


def now() -> datetime:
    return datetime.now(timezone.utc)


def pk():
    return mapped_column(String(36), primary_key=True, default=uid)


def fk(target: str, nullable: bool = False, **kw):
    return mapped_column(ForeignKey(target, ondelete="CASCADE"), nullable=nullable, index=True, **kw)


def ts(index: bool = False):
    return mapped_column(DateTime(timezone=True), default=now, index=index)


class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = pk()
    email: Mapped[str] = mapped_column(String(320), unique=True)
    password_hash: Mapped[str] = mapped_column(String(300))
    role: Mapped[str] = mapped_column(String(10), default="user")
    suspended: Mapped[bool] = mapped_column(Boolean, default=False)
    email_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    email_verification_code_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    email_verification_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    email_verification_sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = ts()


class Profile(Base):
    __tablename__ = "profiles"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    name: Mapped[str] = mapped_column(String(100))


class Session(Base):
    __tablename__ = "sessions"
    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = fk("users.id")
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Plan(Base):
    __tablename__ = "plans"
    id: Mapped[str] = mapped_column(String(20), primary_key=True)
    name: Mapped[str] = mapped_column(String(40))
    price_ugx: Mapped[int | None] = mapped_column(Integer, nullable=True)
    monthly_credits: Mapped[int] = mapped_column(Integer)


class Subscription(Base):
    __tablename__ = "subscriptions"
    id: Mapped[str] = pk()
    user_id: Mapped[str] = fk("users.id", unique=True)
    plan_id: Mapped[str] = mapped_column(ForeignKey("plans.id"))
    status: Mapped[str] = mapped_column(String(15), default="active")
    next_plan_id: Mapped[str | None] = mapped_column(ForeignKey("plans.id"), nullable=True)
    period_end: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class CreditWallet(Base):
    __tablename__ = "credit_wallets"
    __table_args__ = (CheckConstraint("balance >= 0", name="ck_wallet_nonneg"),)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    balance: Mapped[int] = mapped_column(Integer, default=0)


class CreditTransaction(Base):
    __tablename__ = "credit_transactions"
    __table_args__ = (UniqueConstraint("idempotency_key"),)
    id: Mapped[str] = pk()
    user_id: Mapped[str] = fk("users.id")
    amount: Mapped[int] = mapped_column(Integer)
    kind: Mapped[str] = mapped_column(String(20))
    idempotency_key: Mapped[str] = mapped_column(String(100))
    created_at: Mapped[datetime] = ts(True)


class AIProvider(Base):
    __tablename__ = "ai_providers"
    id: Mapped[str] = mapped_column(String(30), primary_key=True)
    name: Mapped[str] = mapped_column(String(60))
    kind: Mapped[str] = mapped_column(String(10))  # openai | gemini
    base_url: Mapped[str] = mapped_column(String(300))
    api_key_env: Mapped[str] = mapped_column(String(60))  # name of the variable, never the key
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)


class AIModel(Base):
    __tablename__ = "ai_models"
    id: Mapped[str] = pk()
    provider_id: Mapped[str] = fk("ai_providers.id")
    model_id: Mapped[str] = mapped_column(String(100))
    label: Mapped[str] = mapped_column(String(80))
    category: Mapped[str] = mapped_column(String(20))
    input_rate: Mapped[int] = mapped_column(Integer)   # credits per 1,000 input tokens
    output_rate: Mapped[int] = mapped_column(Integer)  # credits per 1,000 output tokens
    # What the provider charges you, in USD per million tokens (0 = not entered yet).
    input_cost_usd: Mapped[float] = mapped_column(Float, default=0)
    output_cost_usd: Mapped[float] = mapped_column(Float, default=0)
    max_output_tokens: Mapped[int] = mapped_column(Integer, default=2048)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    priority: Mapped[int] = mapped_column(Integer, default=100)


class Conversation(Base):
    __tablename__ = "conversations"
    id: Mapped[str] = pk()
    user_id: Mapped[str] = fk("users.id")
    workspace_id: Mapped[str | None] = fk("workspaces.id", nullable=True)
    title: Mapped[str] = mapped_column(String(200), default="New chat")
    module: Mapped[str] = mapped_column(String(20), default="chat")
    created_at: Mapped[datetime] = ts()
    updated_at: Mapped[datetime] = ts(True)


class Message(Base):
    __tablename__ = "messages"
    id: Mapped[str] = pk()
    conversation_id: Mapped[str] = fk("conversations.id")
    position: Mapped[int] = mapped_column(Integer)
    role: Mapped[str] = mapped_column(String(10))
    content: Mapped[str] = mapped_column(Text)
    model_label: Mapped[str | None] = mapped_column(String(80), nullable=True)
    status: Mapped[str] = mapped_column(String(12), default="complete")
    created_at: Mapped[datetime] = ts()


class UsageRecord(Base):
    __tablename__ = "usage_records"
    id: Mapped[str] = pk()
    user_id: Mapped[str] = fk("users.id")
    model_id: Mapped[str | None] = mapped_column(ForeignKey("ai_models.id", ondelete="SET NULL"), nullable=True)
    model_label: Mapped[str] = mapped_column(String(80))
    input_tokens: Mapped[int] = mapped_column(Integer, default=0)
    output_tokens: Mapped[int] = mapped_column(Integer, default=0)
    estimated: Mapped[bool] = mapped_column(Boolean, default=False)
    credits: Mapped[int] = mapped_column(Integer, default=0)
    cost_usd: Mapped[float] = mapped_column(Float, default=0)
    status: Mapped[str] = mapped_column(String(12))
    created_at: Mapped[datetime] = ts(True)


class Payment(Base):
    __tablename__ = "payments"
    id: Mapped[str] = pk()
    user_id: Mapped[str] = fk("users.id")
    plan_id: Mapped[str] = mapped_column(ForeignKey("plans.id"))
    gateway: Mapped[str] = mapped_column(String(30))
    method: Mapped[str] = mapped_column(String(20))
    amount_ugx: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(12), default="PENDING")
    created_at: Mapped[datetime] = ts(True)


class File(Base):
    __tablename__ = "files"
    id: Mapped[str] = pk()
    user_id: Mapped[str] = fk("users.id")
    name: Mapped[str] = mapped_column(String(200))
    size: Mapped[int] = mapped_column(Integer)
    text: Mapped[str] = mapped_column(Text)
    message_id: Mapped[str | None] = fk("messages.id", nullable=True)
    created_at: Mapped[datetime] = ts()


class Feedback(Base):
    __tablename__ = "feedback"
    __table_args__ = (UniqueConstraint("user_id", "message_id"),)
    id: Mapped[str] = pk()
    user_id: Mapped[str] = fk("users.id")
    message_id: Mapped[str] = fk("messages.id")
    rating: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = ts()


class Workspace(Base):
    __tablename__ = "workspaces"
    id: Mapped[str] = pk()
    owner_id: Mapped[str] = fk("users.id")
    name: Mapped[str] = mapped_column(String(100))
    created_at: Mapped[datetime] = ts()


class WorkspaceMember(Base):
    __tablename__ = "workspace_members"
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    role: Mapped[str] = mapped_column(String(10), default="member")


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id: Mapped[str] = pk()
    actor_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action: Mapped[str] = mapped_column(String(60))
    detail: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = ts(True)
