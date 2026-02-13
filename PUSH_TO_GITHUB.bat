@echo off
echo ========================================
echo   Pushing to GitHub
echo ========================================
echo.

echo [1/5] Adding all files...
git add .
echo Done!
echo.

echo [2/5] Creating commit...
git commit -m "Initial commit: Finance Management System with deployment setup"
echo Done!
echo.

echo [3/5] Adding GitHub remote...
git remote add origin https://github.com/StupiD3r/finance_management_db.git 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Remote might already exist, continuing...
    git remote set-url origin https://github.com/StupiD3r/finance_management_db.git
)
echo Done!
echo.

echo [4/5] Setting branch to main...
git branch -M main
echo Done!
echo.

echo [5/5] Pushing to GitHub...
echo.
echo NOTE: You may be asked for GitHub credentials.
echo If prompted, use your GitHub username and a Personal Access Token as password.
echo (Not your regular GitHub password!)
echo.
git push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo   SUCCESS! Code pushed to GitHub!
    echo ========================================
    echo.
    echo Your repository: https://github.com/StupiD3r/finance_management_db
    echo.
) else (
    echo.
    echo ========================================
    echo   Push failed!
    echo ========================================
    echo.
    echo Common issues:
    echo 1. Authentication - Use Personal Access Token instead of password
    echo 2. Repository doesn't exist - Create it on GitHub first
    echo.
    echo See GIT_SETUP.md for help!
    echo.
)

pause
