from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .. import models, auth
from ..database import get_db

router = APIRouter(prefix="/fraud", tags=["fraud"])


class FlagOut(BaseModel):
    id: int
    transaction_id: int
    account_number: str
    amount: float
    risk_score: float
    reason: str
    timestamp: datetime
    reviewed_by: Optional[str] = None


@router.get("/flags", response_model=list[FlagOut])
def list_flags(
    current_user: models.User = Depends(auth.require_role("employee", "admin")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(models.FraudFlag, models.Transaction, models.Account)
        .join(models.Transaction, models.FraudFlag.transaction_id == models.Transaction.id)
        .join(models.Account, models.Transaction.account_id == models.Account.id)
        .order_by(models.FraudFlag.id.desc())
        .all()
    )
    return [
        FlagOut(
            id=f.id,
            transaction_id=t.id,
            account_number=a.account_number,
            amount=t.amount,
            risk_score=t.risk_score,
            reason=f.reason,
            timestamp=t.timestamp,
            reviewed_by=f.reviewed_by,
        )
        for f, t, a in rows
    ]


@router.post("/flags/{flag_id}/review")
def review_flag(
    flag_id: int,
    current_user: models.User = Depends(auth.require_role("employee", "admin")),
    db: Session = Depends(get_db),
):
    flag = db.query(models.FraudFlag).filter(models.FraudFlag.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Flag not found")
    flag.reviewed_by = current_user.email
    db.commit()
    return {"message": "Marked as reviewed"}