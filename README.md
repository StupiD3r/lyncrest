# Lyncrest

Lyncrest is a full-stack finance and realty management app (budgets, remittances, lot sales) with a React frontend and an Express API on Postgres (Supabase).

## Features

- **Authentication**: Admin and Employee roles, profile pictures
- **Budget Proposals**: Employees submit proposals, admins approve/reject
- **Transactions**: Track budgets, expenses, and income
- **Lot sales & remittances**: Per-area lot inventory, collection records
- **Dashboard**: Admin overview with monthly filters, best performers

## Tech Stack

- Frontend: React + Vite (`frontend/`)
- API: Express (`backend/src/app.js`), served by `backend/src/index.js` locally and by `api/index.js` on Vercel
- Database: Postgres (Supabase). Tables are created automatically on first request (`backend/schema.sql` has the same SQL)
- Authentication: JWT

## Deploy: Vercel + Supabase

### 1. Supabase (database)

1. Create a project at supabase.com and note the **database password**.
2. Click **Connect** (top of the dashboard) and copy the **Transaction pooler** connection string (port `6543`). Replace `[YOUR-PASSWORD]` with your password.
3. Optional: open **SQL Editor**, paste `backend/schema.sql` and run it. Otherwise the app creates the tables on its first request.

Every table has Row Level Security enabled with no policies, so Supabase's public REST API (anon key) cannot read them. The app connects directly with the database connection string instead.

### 2. Vercel (site + API)

1. Push this repo to GitHub and import it in Vercel. Keep **Root Directory** as the repo root (`vercel.json` handles the build).
2. In **Settings → Environment Variables**, add:
   - `DATABASE_URL`: the Supabase transaction-pooler string from step 1
   - `JWT_SECRET`: a long random string, e.g. from `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
3. Deploy. The site and API share one domain (`/api/*` is the API), so no CORS setup is needed.
4. Sign in with `admin` / `admin123` and **change the password right away** (Account panel → Change password).

## Local development

1. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` (your Supabase string works, or a local Postgres) and `JWT_SECRET`.
2. Run:

```bash
# API (http://localhost:4000)
cd backend
npm install
npm run dev

# Frontend (http://localhost:5173), in another terminal
cd frontend
npm install
npm run dev
```

Or double-click `START.bat` (Windows) / run `./START.sh` (Mac/Linux).

Phones on the same Wi-Fi can open `http://<your PC's IP>:5173`.

## Environment variables

**Backend / Vercel**
- `DATABASE_URL`: Postgres connection string (required)
- `JWT_SECRET`: token signing secret (required in production)
- `FRONTEND_URL`: optional extra allowed origins, comma-separated (only if the frontend is hosted elsewhere)
- `PORT`: local port (default 4000)

**Frontend**
- `VITE_API_URL`: optional; only set it if the API is hosted on a different domain
