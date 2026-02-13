# 🚀 Quick Deploy Guide

## Fastest Way: Railway (Recommended)

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin YOUR_GITHUB_REPO_URL
git push -u origin main
```

### 2. Deploy Backend on Railway

1. Go to [railway.app](https://railway.app) → Sign up/Login
2. **New Project** → **Deploy from GitHub repo**
3. Select your repo
4. Railway auto-detects Node.js
5. **Add Environment Variables:**
   - `FRONTEND_URL` = `https://your-frontend.railway.app` (update after step 3)
   - `JWT_SECRET` = `your-random-secret-key-here`
6. Copy the backend URL (e.g., `https://your-backend.railway.app`)

### 3. Deploy Frontend on Railway

1. In Railway: **New Service** → **GitHub Repo** → Same repo
2. **Settings:**
   - Root Directory: `frontend`
   - Build Command: `npm install && npm run build`
   - Start Command: `npx serve -s dist -l 3000`
3. **Environment Variables:**
   - `VITE_API_URL` = `https://your-backend.railway.app/api`
4. Copy frontend URL (e.g., `https://your-frontend.railway.app`)

### 4. Update Backend CORS

1. Go to backend service in Railway
2. Update `FRONTEND_URL` = Your frontend URL from step 3
3. Redeploy (automatic)

### 5. Done! 🎉

Share your frontend URL with your friend!

---

## Alternative: Vercel (Frontend) + Railway (Backend)

### Backend: Same as above (Railway)

### Frontend: Vercel

1. Go to [vercel.com](https://vercel.com) → Sign up/Login
2. **Add New Project** → Import GitHub repo
3. **Settings:**
   - Framework: Vite
   - Root Directory: `frontend`
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Environment Variables:**
   - `VITE_API_URL` = `https://your-backend.railway.app/api`
5. Deploy!

Update backend `FRONTEND_URL` to your Vercel URL.

---

## Environment Variables Cheat Sheet

### Backend (Railway):
```
FRONTEND_URL=https://your-frontend-url.com
JWT_SECRET=your-secret-key-here
```

### Frontend (Railway/Vercel):
```
VITE_API_URL=https://your-backend-url.com/api
```

---

## Test Locally First

**Backend:**
```bash
cd backend
FRONTEND_URL=http://localhost:5173 npm run dev
```

**Frontend:**
```bash
cd frontend
VITE_API_URL=http://localhost:4000/api npm run dev
```

---

For detailed instructions, see `DEPLOYMENT_GUIDE.md`
