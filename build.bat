@echo off
title Vixa - Build check
cd /d "%~dp0"

echo ============================================
echo   VIXA - build check
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed on this computer.
  echo Download the LTS version from https://nodejs.org , install it,
  echo then double-click this file again.
  echo.
  pause
  exit /b 1
)

echo [1/2] Installing packages ^(first time takes a few minutes^)...
call npm install --no-package-lock --no-audit --no-fund
if errorlevel 1 goto failed

echo.
echo [2/2] Building the site...
call npm run build
if errorlevel 1 goto failed

echo.
echo ============================================
echo   BUILD OK - the site is ready to deploy.
echo   To preview it, run:  npm start
echo   then open http://localhost:3000
echo ============================================
echo.
pause
exit /b 0

:failed
echo.
echo ============================================
echo   BUILD FAILED - scroll up to see the error.
echo   Copy the red error text and send it to Claude.
echo ============================================
echo.
pause
exit /b 1
