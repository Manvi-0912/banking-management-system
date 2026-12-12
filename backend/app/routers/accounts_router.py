from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import uuid

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/accounts", tags=["accounts"])


@router.post("/", response_model=schemas.AccountOut)
def create_account(
    account: schemas.AccountCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    new_account = models.Account(
        user_id=current_user.id,
        account_number=str(uuid.uuid4().int)[:10],
        type=account.type,
        balance=0.0,
    )
    db.add(new_account)
    db.commit()
    db.refresh(new_account)
    return new_account


@router.get("/", response_model=list[schemas.AccountOut])
def list_my_accounts(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    return db.query(models.Account).filter(models.Account.user_id == current_user.id).all()


@router.get("/{account_id}", response_model=schemas.AccountOut)
def get_account(
    account_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    account = db.query(models.Account).filter(models.Account.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    if account.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not your account")
    return account


@router.post("/{account_id}/freeze")
def freeze_account(
    account_id: int,
    current_user: models.User = Depends(auth.require_role("admin")),
    db: Session = Depends(get_db),
):
    account = db.query(models.Account).filter(models.Account.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    account.status = "frozen"
    db.commit()
    return {"message": f"Account {account.account_number} frozen"}


@router.post("/{account_id}/unfreeze")
def unfreeze_account(
    account_id: int,
    current_user: models.User = Depends(auth.require_role("admin")),
    db: Session = Depends(get_db),
):
    account = db.query(models.Account).filter(models.Account.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    account.status = "active"
    db.commit()
    return {"message": f"Account {account.account_number} unfrozen"}