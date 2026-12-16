from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import models, auth
from ..database import get_db

router = APIRouter(prefix="/admin", tags=["admin"])

FraudFlag = getattr(models, "FraudFlag", None)


@router.get("/stats")
def admin_stats(
    current_user: models.User = Depends(auth.require_role("admin")),
    db: Session = Depends(get_db),
):
    total_balance = db.query(func.coalesce(func.sum(models.Account.balance), 0)).scalar()
    stats = {
        "total_users": db.query(models.User).count(),
        "total_accounts": db.query(models.Account).count(),
        "frozen_accounts": db.query(models.Account).filter(models.Account.status == "frozen").count(),
        "total_transactions": db.query(models.Transaction).count(),
        "total_balance": float(total_balance),
        "total_flags": 0,
        "pending_flags": 0,
    }
    if FraudFlag is not None:
        stats["total_flags"] = db.query(FraudFlag).count()
        stats["pending_flags"] = db.query(FraudFlag).filter(FraudFlag.reviewed_by.is_(None)).count()
    return stats


@router.get("/users")
def admin_users(
    current_user: models.User = Depends(auth.require_role("admin")),
    db: Session = Depends(get_db),
):
    users = db.query(models.User).order_by(models.User.id).all()
    accounts = db.query(models.Account).order_by(models.Account.id).all()
    by_user = {}
    for a in accounts:
        by_user.setdefault(a.user_id, []).append(
            {
                "id": a.id,
                "account_number": a.account_number,
                "type": a.type,
                "balance": float(a.balance),
                "status": a.status,
            }
        )
    return [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "accounts": by_user.get(u.id, []),
        }
        for u in users
    ]