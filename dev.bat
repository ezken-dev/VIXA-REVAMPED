@echo off
title Vixa - Live preview (keep this window open)
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get the LTS version from https://nodejs.org
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installing packages ^(first time only^)...
  call npm install --no-package-lock --no-audit --no-fund
)

echo.
echo ============================================
echo   Live preview: http://localhost:3000
echo   Edits show up automatically.
echo   Keep this window open. Close it to stop.
echo ============================================
echo.
start "" http://localhost:3000
call npm run dev
pause
