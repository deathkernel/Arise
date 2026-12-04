@echo off
setlocal EnableExtensions
title ARISE - Setup and Run
color 0B

cd /d "%~dp0"
if errorlevel 1 (
  echo [ERROR] Could not open the ARISE project folder.
  exit /b 1
)

echo.
echo  ==========================================
echo       ARISE - ENVIRONMENT AND LAUNCHER
echo  ==========================================
echo.

echo [1/5] Checking required tools...
where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js is required.
  echo Install Node.js 22 LTS from https://nodejs.org/
  goto :failed
)
node --version

where npm >nul 2>&1
if errorlevel 1 (
  echo [ERROR] npm was not found. Reinstall Node.js with npm included.
  goto :failed
)
call npm --version
if errorlevel 1 goto :failed

echo.
echo [2/5] Preparing local environment...
if not exist ".env.local" (
  > ".env.local" echo NEXT_TELEMETRY_DISABLED=1
  if errorlevel 1 (
    echo [ERROR] Could not create .env.local
    goto :failed
  )
  echo [OK] Created .env.local
) else (
  echo [OK] Existing .env.local preserved.
)

echo.
echo [3/5] Installing project dependencies...
if not exist "package.json" (
  echo [ERROR] package.json is missing. Run this file from the ARISE repository.
  goto :failed
)
call npm install
if errorlevel 1 (
  echo [ERROR] Dependency installation failed. Review npm output above.
  goto :failed
)

echo.
echo [4/5] Running project checks...
call npm run typecheck
if errorlevel 1 (
  echo [ERROR] TypeScript check failed. Fix the errors before launching ARISE.
  goto :failed
)

call npm test
if errorlevel 1 (
  echo [ERROR] Unit tests failed. Fix the errors before launching ARISE.
  goto :failed
)

echo.
echo [5/5] Starting ARISE...
echo Open http://localhost:3000 in your browser.
echo Keep this window open while using ARISE.
echo Press Ctrl+C to stop the development server.
echo.
call npm run dev
if errorlevel 1 (
  echo.
  echo [ERROR] ARISE stopped with an error. Review the output above.
  goto :failed
)
exit /b 0

:failed
echo.
echo ==========================================
echo  ARISE COULD NOT BE STARTED
echo  Review the error above, fix it, then run
echo  run.bat again.
echo ==========================================
echo.
pause
exit /b 1
