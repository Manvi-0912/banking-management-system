from fastapi import FastAPI
from .database import Base, engine
from . import models
from .routers import auth_router, accounts_router, transactions_router

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Banking Management System")

app.include_router(auth_router.router)
app.include_router(accounts_router.router)
app.include_router(transactions_router.router)


@app.get("/")
def root():
    return {"message": "Banking Management System API is running"}