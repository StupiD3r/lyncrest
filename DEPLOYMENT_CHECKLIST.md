# ✅ Deployment Checklist

Use this checklist to ensure everything is set up correctly before and after deployment.

## Before Deployment

### Code Preparation
- [ ] Code is pushed to GitHub (or your Git repository)
- [ ] `.env` files are NOT committed (they're in `.gitignore`)
- [ ] `.env.example` files exist for reference
- [ ] All environment variables are configured in deployment platform

### Backend Configuration
- [ ] `FRONTEND_URL` environment variable is set (will update after frontend deploy)
- [ ] `JWT_SECRET` is set to a strong random string
- [ ] `PORT` is set (usually auto-set by platform)
- [ ] Database path is correct (SQLite works on Railway/Render)

### Frontend Configuration
- [ ] `VITE_API_URL` points to backend URL + `/api`
- [ ] Build command is correct: `npm run build`
- [ ] Output directory is `dist`

## After Deployment

### Backend Checks
- [ ] Backend URL is accessible (test: `https://your-backend.com/api/health`)
- [ ] Backend logs show no errors
- [ ] Database is initialized (check logs for "Seeded default admin user")
- [ ] CORS is configured correctly

### Frontend Checks
- [ ] Frontend URL is accessible
- [ ] Frontend loads without errors
- [ ] Browser console shows no CORS errors
- [ ] API calls work (try logging in)

### Integration Checks
- [ ] Backend `FRONTEND_URL` matches frontend URL exactly
- [ ] Frontend `VITE_API_URL` matches backend URL + `/api`
- [ ] Login works with default admin (`admin` / `admin123`)
- [ ] Can create proposals (employee)
- [ ] Can approve proposals (admin)
- [ ] Can view transactions (admin)

## Common Issues & Fixes

### ❌ CORS Error
**Fix:** Update backend `FRONTEND_URL` to match frontend URL exactly (include `https://`)

### ❌ API Connection Failed
**Fix:** Check `VITE_API_URL` includes `/api` at the end

### ❌ Database Not Initialized
**Fix:** Check backend logs, database file should be created automatically

### ❌ Build Failed
**Fix:** Check build logs, ensure all dependencies are in `package.json`

## Testing After Deployment

1. **Test Login:**
   - Username: `admin`
   - Password: `admin123`

2. **Test Employee Features:**
   - Create a test employee account
   - Log in as employee
   - Create a budget proposal

3. **Test Admin Features:**
   - Log in as admin
   - View proposals
   - Approve/reject proposals
   - View transactions
   - View summary dashboard

## Share Your App

Once everything works:
- [ ] Share frontend URL with your friend
- [ ] Provide login credentials
- [ ] Document any custom setup needed

🎉 Congratulations! Your app is now online!
