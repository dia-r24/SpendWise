CI/CD automatic trigger test.
# SpendWise — Expense & Budget Tracker

A full-stack personal finance management web application built with **React (Vite + Tailwind CSS + Recharts)**, **Python Flask REST API (SQLAlchemy + Flask-Migrate + JWT)**, and **SQLite**.

Designed with clean separation of concerns, strict per-user data isolation, environment-based secrets, automated testing (**Pytest**, **Vitest**, **React Testing Library**), and a `/api/health` readiness endpoint for DevOps workflows.

## Features

- **Authentication**: Registration, login, logout (with server-side JWT revocation), password hashing (`werkzeug.security`), protected routes, and strict user-specific data isolation.
- **Dashboard**: Total income, total expenses, current balance, monthly budget, remaining budget, total savings, recent transactions, monthly income vs. expense bar chart, category-wise expense pie chart, and 6-month spending trend area chart.
- **Expense Management**: Full CRUD across 8 categories (`Food`, `Travel`, `Shopping`, `Education`, `Healthcare`, `Bills`, `Entertainment`, `Others`), search, category filter, date-range filter, sorting, and pagination.
- **Income Management**: Full CRUD across sources (`Salary`, `Business`, `Freelancing`, `Other`), monthly filter, and monthly income summary by source.
- **Budget Management**: Create overall monthly budgets and category-wise budgets, automatic non-double-counted effective budget calculation, progress bars, and alerts at **80% (warning)** and **100% (exceeded)**.
- **Analytics & Reports**: Date-range financial reports, monthly savings breakdown, income source & expense category charts, and formula-injection-safe **CSV export**.
- **Profile & Settings**: View and edit profile details (name, email, display currency defaulting to `INR`), secure password change, and logout confirmation.

## Project Structure

```text
Expense-Budget-Tracker/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── run.py
│   ├── migrations/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── config.py
│   │   ├── extensions.py
│   │   ├── models/          # User, RevokedToken, Expense, Income, Budget
│   │   ├── services/        # Auth, Expense, Income, Budget, Analytics logic
│   │   ├── routes/          # REST blueprints + /api/health
│   │   └── utils/           # Constants, validators, error handlers
│   └── tests/               # Pytest API test suite
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    ├── vitest.config.js
    ├── tailwind.config.js
    └── src/
        ├── api/             # Axios client + endpoint modules
        ├── components/      # Layout, UI, forms, charts, ProtectedRoute
        ├── constants/
        ├── context/         # AuthContext, ToastContext
        ├── pages/           # Login, Register, Dashboard, Expenses, Income, Budgets, Analytics, Profile
        ├── utils/           # INR currency/date formatting, error helper
        └── test/            # Vitest + React Testing Library specs
```

## Local Setup & Startup

### 1. Backend (Flask API)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt

# Copy .env.example to .env and configure strong SECRET_KEY and JWT_SECRET_KEY
copy .env.example .env

# Run database migrations
$env:FLASK_APP="run.py"
flask db upgrade

# Start API server on http://127.0.0.1:5001 (avoids Docker registry conflict on 5000)
python run.py
```

Health check: `GET http://127.0.0.1:5001/api/health`

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and proxies `/api` requests directly to `http://127.0.0.1:5001`.

## Running Tests

### Backend Tests (Pytest)

```powershell
cd backend
.\venv\Scripts\pytest -v
```

### Frontend Tests (Vitest + React Testing Library)

```powershell
cd frontend
npm test
```

## Key API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/health` | Public | Health & SQLite connectivity check |
| `POST` | `/api/auth/register` | Public | Register user and issue JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue JWT |
| `POST` | `/api/auth/logout` | JWT | Revoke current JWT token |
| `GET` | `/api/auth/me` | JWT | Get authenticated user |
| `GET/POST` | `/api/expenses` | JWT | List/filter/create expenses |
| `GET/PUT/DELETE` | `/api/expenses/<id>` | JWT | Read/update/delete an expense |
| `GET/POST` | `/api/income` | JWT | List/filter/create income records |
| `GET` | `/api/income/summary` | JWT | Monthly income summary by source |
| `GET/PUT/DELETE` | `/api/income/<id>` | JWT | Read/update/delete an income record |
| `GET/POST` | `/api/budgets` | JWT | List/create monthly & category budgets |
| `GET/PUT/DELETE` | `/api/budgets/<id>` | JWT | Read/update/delete a budget |
| `GET` | `/api/analytics/dashboard` | JWT | Dashboard cards, charts, warnings, recent txns |
| `GET` | `/api/analytics/report` | JWT | Date-range report and savings summary |
| `GET` | `/api/analytics/export` | JWT | Export transactions as CSV |
| `GET/PUT` | `/api/profile` | JWT | View or update user profile |
| `PUT` | `/api/profile/password` | JWT | Change password securely |

## Currency Note

The default display currency is **INR (`₹`)** formatted using `en-IN` locale rules. Users can change their preferred currency (`INR`, `USD`, `EUR`, `GBP`) in **Profile & Settings**.
