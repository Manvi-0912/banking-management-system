from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional


# ---------- User ----------
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- Account ----------
class AccountCreate(BaseModel):
    type: str = "savings"  # savings or current


class AccountOut(BaseModel):
    id: int
    account_number: str
    type: str
    balance: float
    status: str

    class Config:
        from_attributes = True


# ---------- Transaction ----------
class TransactionCreate(BaseModel):
    account_id: int
    amount: float


class TransferCreate(BaseModel):
    from_account_id: int
    to_account_number: str
    amount: float


class TransactionOut(BaseModel):
    id: int
    type: str
    amount: float
    timestamp: datetime
    risk_score: float

    class Config:
        from_attributes = True