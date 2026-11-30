@echo off
title Vixa - Push to GitHub
cd /d "%~dp0"

echo ============================================
echo   VIXA - push to GitHub
echo ============================================
echo.

where git >nul 2>nul
if errorlevel 1 (
  echo Git is not installed. Get it from https://git-scm.com/download/win
  echo.
  pause
  exit /b 1
)

rem Save any edits you made since the last commit
git add -A
git diff --cached --quiet
if errorlevel 1 (
  set "MSG="
  set /p "MSG=Describe your changes (or just press Enter): "
  call :commit
)

echo.
echo Pushing to GitHub...
git push origin main
if errorlevel 1 (
  echo.
  echo ============================================
  echo   PUSH FAILED.
  echo   If a GitHub sign-in window appeared, sign in and run this again.
  echo   If it says "rejected", someone changed GitHub first: run
  echo   "git pull" in this folder, then run this file again.
  echo ============================================
  echo.
  pause
  exit /b 1
)

echo.
echo ============================================
echo   DONE - your changes are on GitHub.
echo ============================================
echo.
pause
exit /b 0

:commit
if "%MSG%"=="" set "MSG=Update site"
git commit -m "%MSG%"
exit /b 0
