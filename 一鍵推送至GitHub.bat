@echo off
cd /d "C:\Users\USER\.gemini\antigravity\scratch\miaoli-population-dashboard"
echo ========================================================
echo   Push Miaoli Population Dashboard to GitHub
echo   https://github.com/Alanhuinli/miaoli-population-dashboard
echo ========================================================
echo.
cmdkey /delete:git:https://github.com >nul 2>&1
git push -u origin main
echo.
pause
