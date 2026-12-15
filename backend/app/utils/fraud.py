from datetime import datetime, timedelta
from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import models

FLAG_THRESHOLD = 50
LARGE_AMOUNT = 50000


def compute_risk(db: Session, account_id: int, amount: float):
    score = 0
    reasons = []

    if amount >= LARGE_AMOUNT:
        score += 50
        reasons.append(f"Large amount (Rs. {amount:.0f})")

    history = db.query(models.Transaction).filter(models.Transaction.account_id == account_id)

    if history.count() >= 3:
        avg = (
            db.query(func.avg(models.Transaction.amount))
            .filter(models.Transaction.account_id == account_id)
            .scalar()
            or 0
        )
        if avg > 0 and amount > 5 * avg:
            score += 30
            reasons.append(f"More than 5x the account average (Rs. {avg:.0f})")

    since = datetime.utcnow() - timedelta(minutes=5)
    if history.filter(models.Transaction.timestamp >= since).count() >= 3:
        score += 30
        reasons.append("Several transactions within 5 minutes")

    return score, reasons