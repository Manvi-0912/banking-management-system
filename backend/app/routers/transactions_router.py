from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/transactions", tags=["transactions"])


def get_owned_account(db: Session, account_id: int, user: models.User, allow_frozen: bool = False):
    account = db.query(models.Account).filter(models.Account.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    if account.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not your account")
    if account.status == "frozen" and not allow_frozen:
        raise HTTPException(status_code=403, detail="Account is frozen")
    return account


@router.post("/deposit", response_model=schemas.TransactionOut)
def deposit(
    data: schemas.TransactionCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    if data.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
    account = get_owned_account(db, data.account_id, current_user)
    account.balance += data.amount
    txn = models.Transaction(account_id=account.id, type="deposit", amount=data.amount)
    db.add(txn)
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
    account.balance -= data.amount
    txn = models.Transaction(account_id=account.id, type="withdraw", amount=data.amount)
    db.add(txn)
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

    source.balance -= data.amount
    dest.balance += data.amount
    txn_out = models.Transaction(account_id=source.id, type="transfer_out", amount=data.amount)
    txn_in = models.Transaction(account_id=dest.id, type="transfer_in", amount=data.amount)
    db.add_all([txn_out, txn_in])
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