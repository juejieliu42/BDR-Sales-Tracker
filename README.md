# BDR / SDR Sales Tracker

A lightweight full-stack app for Business Development Reps (BDRs) and Sales Development Reps (SDRs) to log daily activity, manage account research, and track commission progress. Built with FastAPI, SQLite, React, and TailwindCSS so it can run locally (or inside Codex/Replit) without extra infrastructure.

## Features

- **Dashboard**: Daily inputs for core metrics with automatic progress tracking against configurable goals (daily, weekly, monthly).
- **Commission Tracker**: Configurable payout settings with per-month deal entries, automatic monthly + YTD commission calculations, total comp, and progress toward annual targets.
- **Sales Analytics**: KPI cards, daily trend line chart, and funnel visualization to highlight conversions across the pipeline.
- **Accounts CRM**: Searchable, filterable account table with inline editing, CRUD operations, notes, and NATB discovery prompts.
- **Authentication**: Supabase email/password plus Google OAuth keep data scoped per user.
- **SQLite Storage**: Three normalized tables (`metrics`, `accounts`, `commissions`) with REST endpoints exposed via FastAPI.
- **React + Tailwind UI**: Single-page app with tabbed navigation that calls the backend API.

> **Note**: The `commissions` table includes an additional `month` column (formatted `YYYY-MM`) so multiple months can be tracked while still persisting the requested metrics.

## Tech Stack

- Backend: FastAPI, SQLAlchemy, SQLite, Uvicorn
- Frontend: React 18, Vite, TailwindCSS, Axios

## Getting Started

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell".venv\\Scripts\\Activate.ps1"
# or macOS/Linux "source .venv/bin/activate"
pip install -r requirements.txt
uvicorn main:app --reload
```

The API will run on `http://127.0.0.1:8000` by default.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server defaults to `http://127.0.0.1:5173`. It expects the backend at `http://127.0.0.1:8000`. To point elsewhere, create a `.env` file with:

```
VITE_API_URL=http://localhost:8000
```

### 3. Supabase configuration

Create environment files so both the API and the SPA can talk to Supabase:

- **Backend** (`backend/.env`):
  ```
  SUPABASE_URL=https://your-project.supabase.co
  SUPABASE_SERVICE_ROLE_KEY=service-role-secret
  SUPABASE_TIMEOUT_SECONDS=5
  ```
- **Frontend** (`frontend/.env`):
  ```
  VITE_API_URL=http://127.0.0.1:8000
  VITE_SUPABASE_URL=https://your-project.supabase.co
  VITE_SUPABASE_ANON_KEY=public-anon-key
  ```

> Keep the Supabase service role key on the backend only. Never expose it in the browser bundle.

### 4. Running in Codex/Replit

- Start the FastAPI server (`uvicorn main:app --reload --host 0.0.0.0 --port 8000`).
- Launch the React dev server (`npm run dev -- --host 0.0.0.0 --port 5173`).
- Update any Replit/Codex run configs to expose both ports as needed.

## API Overview

| Method | Endpoint                 | Description                     |
|--------|--------------------------|---------------------------------|
| GET    | `/metrics`               | List logged metric entries      |
| POST   | `/metrics`               | Create a new metrics record     |
| PUT    | `/metrics/{id}`          | Update a metrics record         |
| DELETE | `/metrics/{id}`          | Delete a metrics record         |
| GET    | `/metrics/summary`       | Aggregate daily/weekly/monthly  |
| GET    | `/accounts`              | List accounts                   |
| POST   | `/accounts`              | Create account                  |
| PUT    | `/accounts/{id}`         | Update account                  |
| DELETE | `/accounts/{id}`         | Delete account                  |
| GET    | `/commissions`           | List commission entries         |
| POST   | `/commissions`           | Create commission entry         |
| PUT    | `/commissions/{id}`      | Update commission entry         |
| DELETE | `/commissions/{id}`      | Delete commission entry         |
| GET    | `/commissions/summary`   | Summaries (YTD, totals, target) |

## Useful Tips

- Goals default to common SDR benchmarks but stay editable on the dashboard.
- "No Activity 7d" filter flags accounts lacking recent touches; "High Intent" highlights Inbound/Event buckets—adjust buckets to suit your playbook.
- Commission entries auto-calc using the provided quota + rates; add a row per month to build YTD tracking.

Happy selling!
