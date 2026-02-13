# 🌐 Deployment Guide - Make Your App Accessible Online

This guide will help you deploy your Finance Management System so your friend can access it online without running it locally.

## 🎯 Quick Overview

You have several options:
1. **Railway** (Recommended) - Easiest, free tier available, handles both frontend & backend
2. **Render** - Free tier, good for backend + frontend
3. **Vercel + Railway** - Vercel for frontend, Railway for backend
4. **Netlify + Railway** - Netlify for frontend, Railway for backend

---

## 🚂 Option 1: Railway (Easiest - All-in-One)

Railway can host both your backend and frontend in one place.

### Step 1: Prepare Your Code

1. **Create a `railway.json` file** (already created in project root)
2. **Push your code to GitHub** (if not already done)

### Step 2: Deploy Backend

1. Go to [railway.app](https://railway.app) and sign up/login
2. Click **"New Project"**
3. Select **"Deploy from GitHub repo"** (or upload directly)
4. Select your repository
5. Railway will auto-detect it's a Node.js project
6. **Add Environment Variables:**
   - `FRONTEND_URL` = `https://your-frontend-url.railway.app` (you'll get this after deploying frontend)
   - `JWT_SECRET` = `your-secret-key-here` (use a strong random string)
   - `PORT` = `4000` (Railway sets this automatically, but you can specify)
7. Railway will automatically deploy and give you a URL like `https://your-backend.railway.app`

### Step 3: Deploy Frontend

1. In Railway, click **"New Service"** → **"GitHub Repo"**
2. Select the same repository
3. **Set Root Directory:** `frontend`
4. **Set Build Command:** `npm install && npm run build`
5. **Set Start Command:** `npm run preview` (or use a static file server)
6. **Add Environment Variables:**
   - `VITE_API_URL` = `https://your-backend.railway.app/api`
7. **Update Backend CORS:** Go back to backend service and update `FRONTEND_URL` to your frontend URL

### Step 4: Update Backend CORS

After deploying frontend, update the backend's `FRONTEND_URL` environment variable to match your frontend URL.

---

## 🎨 Option 2: Vercel (Frontend) + Railway (Backend)

### Deploy Backend on Railway

Follow **Step 2** from Option 1 above.

### Deploy Frontend on Vercel

1. Go to [vercel.com](https://vercel.com) and sign up/login
2. Click **"Add New Project"**
3. Import your GitHub repository
4. **Configure:**
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. **Add Environment Variable:**
   - `VITE_API_URL` = `https://your-backend.railway.app/api`
6. Click **"Deploy"**
7. Vercel will give you a URL like `https://your-app.vercel.app`

### Update Backend CORS

In Railway backend service, set `FRONTEND_URL` = `https://your-app.vercel.app`

---

## 🌊 Option 3: Render (All-in-One)

### Deploy Backend

1. Go to [render.com](https://render.com) and sign up/login
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. **Configure:**
   - **Name:** `finance-backend`
   - **Environment:** `Node`
   - **Build Command:** `cd backend && npm install`
   - **Start Command:** `cd backend && npm start`
   - **Root Directory:** `backend`
5. **Add Environment Variables:**
   - `FRONTEND_URL` = `https://your-frontend.onrender.com` (update after deploying frontend)
   - `JWT_SECRET` = `your-secret-key-here`
   - `PORT` = `4000`
6. Click **"Create Web Service"**

### Deploy Frontend

1. Click **"New +"** → **"Static Site"**
2. Connect your GitHub repository
3. **Configure:**
   - **Name:** `finance-frontend`
   - **Build Command:** `cd frontend && npm install && npm run build`
   - **Publish Directory:** `frontend/dist`
   - **Root Directory:** `frontend`
4. **Add Environment Variable:**
   - `VITE_API_URL` = `https://your-backend.onrender.com/api`
5. Click **"Create Static Site"**
6. Update backend's `FRONTEND_URL` to your frontend URL

---

## 🔧 Important Configuration Files

### For Railway

Create `railway.json` in project root (already created):
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS"
  }
}
```

### For Vercel

Create `vercel.json` in project root (already created):
```json
{
  "buildCommand": "cd frontend && npm install && npm run build",
  "outputDirectory": "frontend/dist",
  "devCommand": "cd frontend && npm run dev",
  "installCommand": "cd frontend && npm install"
}
```

### For Render

Create `render.yaml` in project root (already created) - see the file for details.

---

## 📝 Environment Variables Summary

### Backend Environment Variables:
- `FRONTEND_URL` - Your frontend URL (e.g., `https://your-app.vercel.app`)
- `JWT_SECRET` - A secret key for JWT tokens (use a strong random string)
- `PORT` - Port number (usually auto-set by platform)

### Frontend Environment Variables:
- `VITE_API_URL` - Your backend API URL (e.g., `https://your-backend.railway.app/api`)

---

## 🗄️ Database Considerations

**SQLite works on Railway and Render**, but has limitations:
- ✅ Works for small projects
- ✅ No setup needed
- ⚠️ File-based, may reset on some platforms
- ⚠️ Not ideal for production

**For Production, consider:**
- **PostgreSQL** (free on Railway, Render, Supabase)
- **MongoDB Atlas** (free tier available)

---

## 🚀 Quick Start Commands

### Test Locally with Environment Variables

**Backend:**
```bash
cd backend
FRONTEND_URL=http://localhost:5173 JWT_SECRET=test-secret npm run dev
```

**Frontend:**
```bash
cd frontend
VITE_API_URL=http://localhost:4000/api npm run dev
```

---

## ✅ After Deployment Checklist

- [ ] Backend is deployed and accessible
- [ ] Frontend is deployed and accessible
- [ ] Backend `FRONTEND_URL` matches frontend URL
- [ ] Frontend `VITE_API_URL` matches backend URL + `/api`
- [ ] CORS is working (check browser console)
- [ ] Database is initialized (check backend logs)
- [ ] Default admin account works (username: `admin`, password: `admin123`)

---

## 🆘 Troubleshooting

### CORS Errors
- Make sure `FRONTEND_URL` in backend matches your frontend URL exactly
- Check for trailing slashes
- Ensure both URLs use `https://` (not `http://`)

### API Connection Errors
- Verify `VITE_API_URL` includes `/api` at the end
- Check backend is running and accessible
- Check browser console for detailed error messages

### Database Issues
- SQLite file may reset on some platforms
- Consider upgrading to PostgreSQL for production

---

## 📚 Additional Resources

- [Railway Documentation](https://docs.railway.app)
- [Vercel Documentation](https://vercel.com/docs)
- [Render Documentation](https://render.com/docs)

---

## 💡 Recommended: Railway (Easiest)

Railway is recommended because:
- ✅ Free tier available
- ✅ Easy setup
- ✅ Handles both frontend and backend
- ✅ Auto-deploys on git push
- ✅ Built-in database options
- ✅ Simple environment variable management

Good luck with your deployment! 🎉
