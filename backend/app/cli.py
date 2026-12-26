"""Usage: python -m app.cli make-admin you@example.com"""
import sys

from sqlalchemy import select

from .db import SessionLocal
from .models import AuditLog, User


def main() -> None:
    if len(sys.argv) != 3 or sys.argv[1] != "make-admin":
        sys.exit(__doc__)
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == sys.argv[2].lower()))
        if not user:
            sys.exit("No such user. Sign up in the app first.")
        user.role = "admin"
        db.add(AuditLog(actor_id=user.id, action="admin.grant_cli", detail={}))
        db.commit()
    print("Done.")


if __name__ == "__main__":
    main()
