\# Banking Management System



Software Engineering mini project (ESC 501), Group 9

Bengal College of Engineering and Technology, Durgapur (MAKAUT)



\*\*Team:\*\* Manvi Kumari (Univ. Roll No. 12500124041) and Manshi (Univ. Roll No. 12500124040)

\*\*Guide:\*\* Bidisha Roy (Software Engineering) | \*\*HOD (CSE):\*\* SK Abdul Rahim



\## Live demo



\- App: https://banking-management-system-blue-nine.vercel.app

\- API docs: https://banking-management-system-t1jo.onrender.com/docs



The backend runs on a free Render instance, so the first request after a period of inactivity can take up to a minute.



\## Features



\- Registration and login with bcrypt password hashing and JWT sessions (60 minutes)

\- Automatic savings account on registration, plus opening additional savings or current accounts

\- Deposit, withdraw and transfer between accounts, with transaction history and type filter

\- Downloadable account statement (CSV)

\- Fraud detection: rule-based risk score, flagged transactions reviewed by staff

\- Role-based access control: customer, employee and admin

\- Admin dashboard: system statistics, users and accounts table, freeze and unfreeze accounts



\## Fraud rules



| Rule | Score |

|------|-------|

| Amount of Rs. 50,000 or more | +50 |

| Amount more than 5x the account average (needs 3+ past transactions) | +30 |

| 3 or more transactions within 5 minutes | +30 |



A score of 50 or more creates a fraud flag. The transaction still completes, and an employee or admin reviews it.



\## Tech stack



\- Frontend: React (Vite), deployed on Vercel

\- Backend: FastAPI (Python), deployed on Render

\- Database: PostgreSQL on Neon

\- Auth: JWT (HS256) with role checks on the server



\## Roles



| Role | Can do |

|------|--------|

| Customer | Manage own accounts, transact, view history, download statements |

| Employee | Everything a customer can, plus review fraud alerts |

| Admin | Employee access, plus the admin dashboard and freezing accounts |



New users are customers. Staff roles are assigned with `python -m app.make\_role <email> <customer|employee|admin>`.



\## Run locally



Backend:



```

cd backend

python -m venv venv

venv\\Scripts\\activate

python -m pip install -r requirements.txt

python -m uvicorn app.main:app --reload

```



Create `backend/.env` with `DATABASE\_URL` (a PostgreSQL URL starting with `postgresql+psycopg://`) and `JWT\_SECRET`. API docs open at http://127.0.0.1:8000/docs.



Frontend:



```

cd frontend

npm install

npm run dev

```



The frontend reads `VITE\_API\_URL` (default `http://127.0.0.1:8000`). On the backend, `FRONTEND\_URL` adds the deployed frontend to the CORS allow-list.



\## Project structure



```

backend/app/        main.py, models.py, schemas.py, auth.py, database.py

backend/app/routers auth, accounts, transactions, fraud, admin

backend/app/utils   fraud.py (risk scoring)

frontend/src/       pages (Login, Dashboard, History, FraudAlerts, Admin), components, api.js

```



\## Future scope



The database already has `loans`, `loan\_repayments` and `notifications` tables, but these features are \*\*not implemented yet\*\*:



\- Loans with EMI calculation and repayment tracking

\- Notifications for transactions and fraud alerts

\- Analytics charts on the admin dashboard

\- Change password

