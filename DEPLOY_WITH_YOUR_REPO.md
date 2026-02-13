# 🚀 Deploy Your Finance Management System

**Your GitHub Repository:** `https://github.com/StupiD3r/finance_management_db.git`

## 🎯 Recommended: Railway (Easiest & Free)

### Step 1: Deploy Backend

1. Go to [railway.app](https://railway.app)
2. Sign up/Login (you can use GitHub to sign in)
3. Click **"New Project"**
4. Select **"Deploy from GitHub repo"**
5. Authorize Railway to access your GitHub
6. Select repository: `StupiD3r/finance_management_db`
7. Railway will auto-detect it's a Node.js project
8. **Important:** Set the **Root Directory** to `backend`
   - Go to Settings → Root Directory → Set to `backend`
9. **Add Environment Variables:**
   - `FRONTEND_URL` = `https://your-frontend.railway.app` (you'll update this after deploying frontend)
   - `JWT_SECRET` = Generate a random string (e.g., `my-super-secret-jwt-key-2024`)
   - `PORT` = `4000` (Railway sets this automatically, but you can specify)
10. Railway will deploy and give you a backend URL like: `https://finance-backend-production.up.railway.app`
11. **Copy this URL** - you'll need it for the frontend!

### Step 2: Deploy Frontend

1. In Railway, click **"New Service"** → **"GitHub Repo"**
2. Select the same repository: `StupiD3r/finance_management_db`
3. **Configure Settings:**
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npx serve -s dist -l $PORT`
4. **Add Environment Variable:**
   - `VITE_API_URL` = `https://your-backend-url.railway.app/api`
     (Use the backend URL from Step 1 + `/api`)
5. Railway will deploy and give you a frontend URL like: `https://finance-frontend-production.up.railway.app`
6. **Copy this frontend URL**

### Step 3: Update Backend CORS

1. Go back to your **Backend Service** in Railway
2. Go to **Variables** tab
3. Update `FRONTEND_URL` to your frontend URL from Step 2
4. Railway will automatically redeploy

### Step 4: Test & Share! 🎉

1. Visit your frontend URL
2. Login with:
   - Username: `admin`
   - Password: `admin123`
3. If it works, share the frontend URL with your friend!

---

## 🎨 Alternative: Vercel (Frontend) + Railway (Backend)

### Backend: Same as Step 1 above

### Frontend: Deploy on Vercel

1. Go to [vercel.com](https://vercel.com)
2. Sign up/Login (use GitHub)
3. Click **"Add New Project"**
4. Import repository: `StupiD3r/finance_management_db`
5. **Configure:**
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build` (auto-detected)
   - **Output Directory:** `dist` (auto-detected)
6. **Add Environment Variable:**
   - `VITE_API_URL` = `https://your-backend.railway.app/api`
7. Click **"Deploy"**
8. Vercel will give you a URL like: `https://finance-management-db.vercel.app`

### Update Backend CORS

In Railway backend service, update `FRONTEND_URL` to your Vercel URL.

---

## 📋 Environment Variables Summary

### Backend (Railway):
```
FRONTEND_URL=https://your-frontend-url.com
JWT_SECRET=your-random-secret-key
PORT=4000
```

### Frontend (Railway/Vercel):
```
VITE_API_URL=https://your-backend-url.com/api
```

---

## ✅ Quick Checklist

- [ ] Backend deployed on Railway
- [ ] Frontend deployed (Railway or Vercel)
- [ ] Backend `FRONTEND_URL` set to frontend URL
- [ ] Frontend `VITE_API_URL` set to backend URL + `/api`
- [ ] Test login works (admin/admin123)
- [ ] Share frontend URL with friend!

---

## 🆘 Troubleshooting

### Backend not starting?
- Check Root Directory is set to `backend`
- Check build logs in Railway
- Ensure `package.json` has `start` script

### Frontend can't connect to backend?
- Verify `VITE_API_URL` includes `/api` at the end
- Check backend URL is accessible (test: `https://your-backend.com/api/health`)
- Check CORS settings in backend

### CORS errors?
- Make sure `FRONTEND_URL` in backend matches frontend URL exactly
- Both should use `https://` (not `http://`)
- No trailing slashes

---

## 🎁 Bonus: Auto-Deploy on Push

Railway automatically redeploys when you push to GitHub! Just:
1. Make changes locally
2. Push to GitHub: `git push`
3. Railway automatically redeploys

---

Need help? Check `DEPLOYMENT_GUIDE.md` for more detailed instructions!
