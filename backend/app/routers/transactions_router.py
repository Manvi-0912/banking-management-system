from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db
from ..utils.fraud import compute_risk, FLAG_THRESHOLD

router = APIRouter(prefix="/transactions", tags=["transactions"])


def get_owned_account(db: Session, account_id: int, user: models.User):
    account = db.query(models.Account).filter(models.Account.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    if account.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not your account")
    if account.status == "frozen":
        raise HTTPException(status_code=403, detail="Account is frozen")
    return account


def record(db: Session, account: models.Account, tx_type: str, amount: float):
    score, reasons = compute_risk(db, account.id, amount)
    txn = models.Transaction(account_id=account.id, type=tx_type, amount=amount, risk_score=score)
    db.add(txn)
    db.flush()
    if score >= FLAG_THRESHOLD:
        db.add(models.FraudFlag(transaction_id=txn.id, reason="; ".join(reasons)))
    return txn


@router.post("/deposit", response_model=schemas.TransactionOut)
def deposit(
    data: schemas.TransactionCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    if data.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
    account = get_owned_account(db, data.account_id, current_user)
    txn = record(db, account, "deposit", data.amount)
    account.balance += data.amount
    db.commit()
    db.refresh(txn)
    return txn


@router.post("/withdraw", response_model=schemas.TransactionOut)
def withdraw(
    data: schemas.TransactionCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    if data.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
    account = get_owned_account(db, data.account_id, current_user)
    if account.balance < data.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")
    txn = record(db, account, "withdraw", data.amount)
    account.balance -= data.amount
    db.commit()
    db.refresh(txn)
    return txn


@router.post("/transfer", response_model=schemas.TransactionOut)
def transfer(
    data: schemas.TransferCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    if data.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
    source = get_owned_account(db, data.from_account_id, current_user)
    dest = db.query(models.Account).filter(
        models.Account.account_number == data.to_account_number
    ).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destination account not found")
    if dest.id == source.id:
        raise HTTPException(status_code=400, detail="Cannot transfer to the same account")
    if dest.status == "frozen":
        raise HTTPException(status_code=403, detail="Destination account is frozen")
    if source.balance < data.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")

    txn_out = record(db, source, "transfer_out", data.amount)
    source.balance -= data.amount
    dest.balance += data.amount
    db.add(models.Transaction(account_id=dest.id, type="transfer_in", amount=data.amount))
    db.commit()
    db.refresh(txn_out)
    return txn_out


@router.get("/account/{account_id}", response_model=list[schemas.TransactionOut])
def history(
    account_id: int,
    type: Optional[str] = None,
    from_date: Optional[datetime] = None,
    to_date: Optional[datetime] = None,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    account = db.query(models.Account).filter(models.Account.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    if account.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not your account")

    query = db.query(models.Transaction).filter(models.Transaction.account_id == account_id)
    if type:
        query = query.filter(models.Transaction.type == type)
    if from_date:
        query = query.filter(models.Transaction.timestamp >= from_date)
    if to_date:
        query = query.filter(models.Transaction.timestamp <= to_date)
    return query.order_by(models.Transaction.timestamp.desc()).all()