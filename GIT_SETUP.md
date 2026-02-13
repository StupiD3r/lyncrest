# 📦 Git Setup Guide

## Step-by-Step: Push Your Code to GitHub

### Step 1: Initialize Git Repository

```bash
git init
```

### Step 2: Add All Files

```bash
git add .
```

### Step 3: Create First Commit

```bash
git commit -m "Initial commit: Finance Management System"
```

### Step 4: Add Your GitHub Repository

```bash
git remote add origin https://github.com/StupiD3r/finance_management_db.git
```

### Step 5: Push to GitHub

```bash
git branch -M main
git push -u origin main
```

---

## If You Get Authentication Errors

### Option 1: Use GitHub Personal Access Token (Recommended)

1. Go to GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Generate new token (classic)
3. Give it a name like "Finance Management System"
4. Select scopes: `repo` (full control of private repositories)
5. Copy the token (you won't see it again!)

When pushing, use:
```bash
git push -u origin main
```
Then enter your **username** and use the **token as password**.

### Option 2: Use GitHub CLI

```bash
# Install GitHub CLI first, then:
gh auth login
git push -u origin main
```

### Option 3: Use SSH (Advanced)

If you have SSH keys set up:
```bash
git remote set-url origin git@github.com:StupiD3r/finance_management_db.git
git push -u origin main
```

---

## After Pushing: Update Code

When you make changes:

```bash
git add .
git commit -m "Description of your changes"
git push
```

---

## Quick Copy-Paste Commands

Run these in order:

```bash
git init
git add .
git commit -m "Initial commit: Finance Management System"
git remote add origin https://github.com/StupiD3r/finance_management_db.git
git branch -M main
git push -u origin main
```

---

## Troubleshooting

### "Repository already exists" error?
```bash
git remote remove origin
git remote add origin https://github.com/StupiD3r/finance_management_db.git
```

### "Authentication failed"?
- Use Personal Access Token instead of password
- Or set up SSH keys

### "Nothing to commit"?
- Make sure you're in the project root directory
- Check that files exist (not just empty folders)
