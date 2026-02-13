## Finance Management System (React + Express + SQLite)

This project is a small full-stack financial management system with:

- **Frontend**: React (Vite) SPA for employees and admin
- **Backend**: Express API with SQLite database

### Features

- **Authentication**
  - Admin and Employee roles
  - Default admin user: `admin` / `admin123`
  - Admin can create new Employee or Admin accounts

- **Budget Proposals**
  - Employees can log in and submit budget proposals (title, description, amount, category, month)
  - Admin can view all proposals, and approve or reject them
  - On approval, a `BUDGET` transaction is automatically created

- **Transactions**
  - Admin can view all transactions
  - Transactions are automatically linked to proposals when created from approvals
  - Transactions list can be filtered by **month and year**

- **Summary Dashboard (Admin)**
  - Aggregated proposals by status (count and total amount)
  - Aggregated transactions by type (count and total amount)
  - Summary supports **monthly filters** (month + year)

### Getting Started

#### 🚀 Quick Start (Easiest Way!)

**Windows:** Double-click `START.bat` in the project root  
**Mac/Linux:** Run `./START.sh` in the project root

The launcher will automatically install dependencies, start both servers, and open your browser!

See `QUICK_START.md` for detailed instructions.

#### Manual Setup (Alternative)

#### 1. Backend

From the `backend` folder:

```bash
npm install
npm run dev
```

The backend API runs by default at `http://localhost:4000`.

#### 2. Frontend

From the `frontend` folder:

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

### 🌐 Deploy Online (Make It Accessible to Others)

Want to share your app online? See deployment guides:

- **🚀 Start Here:** `DEPLOY_WITH_YOUR_REPO.md` - Step-by-step guide for your GitHub repo
- **Quick Deploy:** `QUICK_DEPLOY.md` - Fastest way to get online
- **Full Guide:** `DEPLOYMENT_GUIDE.md` - Detailed instructions for multiple platforms

**Your GitHub Repo:** `https://github.com/StupiD3r/finance_management_db.git`

**Recommended:** Railway (easiest, free tier available)

### Notes

- SQLite database file is stored as `backend/database.sqlite`.
- JWT secret is currently a hard-coded default in `backend/src/index.js`; for production, set `JWT_SECRET` via environment variable.
- This setup is intended as a simple starting point for a financial management system, not a production-hardened application.

