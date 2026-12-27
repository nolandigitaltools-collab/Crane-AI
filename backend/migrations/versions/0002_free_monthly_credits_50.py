"""Set the Free plan to 50 monthly credits and align existing Free wallets."""

from datetime import datetime, timezone
import uuid

from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(sa.text("UPDATE plans SET monthly_credits = 50 WHERE id = 'free'"))

    rows = conn.execute(sa.text(
        """
        SELECT w.user_id, w.balance
        FROM credit_wallets AS w
        JOIN subscriptions AS s ON s.user_id = w.user_id
        WHERE s.plan_id = 'free' AND w.balance <> 50
        FOR UPDATE
        """
    )).fetchall()

    for row in rows:
        delta = 50 - row.balance
        conn.execute(
            sa.text("UPDATE credit_wallets SET balance = 50 WHERE user_id = :user_id"),
            {"user_id": row.user_id},
        )
        conn.execute(
            sa.text(
                """
                INSERT INTO credit_transactions
                    (id, user_id, amount, kind, idempotency_key, created_at)
                VALUES
                    (:id, :user_id, :amount, 'plan_reset', :key, :created_at)
                """
            ),
            {
                "id": str(uuid.uuid4()),
                "user_id": row.user_id,
                "amount": delta,
                "key": f"migration:free-monthly-50:{row.user_id}",
                "created_at": datetime.now(timezone.utc),
            },
        )


def downgrade() -> None:
    # Restore the previous Free plan allowance. Wallet balances are deliberately
    # not changed during downgrade to avoid unexpectedly granting or removing credits.
    op.execute("UPDATE plans SET monthly_credits = 100 WHERE id = 'free'")
