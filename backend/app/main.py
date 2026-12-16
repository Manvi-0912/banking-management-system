import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import Base, engine
from . import models
from .routers import auth_router, accounts_router, transactions_router, fraud_router, admin_router

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Banking Management System")

origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
frontend_url = os.getenv("FRONTEND_URL")
if frontend_url:
    origins.append(frontend_url.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(accounts_router.router)
app.include_router(transactions_router.router)
app.include_router(fraud_router.router)
app.include_router(admin_router.router)


@app.get("/")
def root():
    return {"message": "Banking Management System API is running"}