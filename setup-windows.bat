@echo off
setlocal EnableExtensions
title ARISE - Windows Environment Setup
color 0B
echo.
echo  ==========================================
echo             ARISE ENVIRONMENT SETUP
echo  ==========================================
echo.
cd /d "%~dp0"
if errorlevel 1 (echo [ERROR] Cannot enter repository directory.& exit /b 1)

echo [1/6] Operating system
ver
if not "%OS%"=="Windows_NT" (echo [ERROR] Windows NT is required.& exit /b 1)

echo.
echo [2/6] Git
where git >nul 2>&1
if errorlevel 1 (echo [OPTIONAL] Git not found. https://git-scm.com/download/win) else (git --version)

echo.
echo [3/6] Node.js and npm
where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js missing. Install compatible Node.js LTS from https://nodejs.org/
  exit /b 1
)
node --version
where npm >nul 2>&1
if errorlevel 1 (echo [ERROR] npm missing.& exit /b 1)
call npm --version

echo.
echo [4/6] Optional development toolchains
call :check python --version
call :check py --version
call :check rustc --version
call :check cargo --version
call :check go version
call :check javac -version
call :check dotnet --version
call :check ruby --version
call :check R --version
call :check julia --version
call :check clang --version
call :check gcc --version
call :check docker --version

echo.
echo [5/6] Local environment file
if not exist ".env.local" (
  > ".env.local" echo NEXT_TELEMETRY_DISABLED=1
  echo [OK] Created .env.local
) else (
  echo [SKIP] Existing .env.local preserved.
)

echo.
echo [6/6] Dependencies, type check and tests
if not exist "package.json" (echo [ERROR] package.json missing.& exit /b 1)
call npm install
if errorlevel 1 (echo [ERROR] Dependency installation failed.& exit /b 1)
call npm run typecheck
if errorlevel 1 echo [WARNING] Typecheck has issues. Read the output above.
call npm test
if errorlevel 1 echo [WARNING] Tests failed or are not yet configured. Read the output above.

echo.
echo ==========================================
echo  Setup step finished.
echo  Run: npm run dev
echo ==========================================
echo.
pause
exit /b 0

:check
where %1 >nul 2>&1
if errorlevel 1 (
  echo [OPTIONAL] %1 not installed
) else (
  echo [FOUND] %1
  %*
)
exit /b 0
