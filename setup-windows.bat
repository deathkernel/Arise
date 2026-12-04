@echo off
setlocal EnableExtensions
title ARISE - Windows Environment Setup
color 0B
set "SETUP_FAILED=0"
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
  echo [ERROR] Node.js missing. Install Node.js 22 LTS from https://nodejs.org/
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
call :check ruby --version
call :check R --version
call :check julia --version
call :check clang --version
call :check gcc --version
call :check docker --version

echo.
echo .NET SDK check
where dotnet >nul 2>&1
if errorlevel 1 (
  echo [OPTIONAL] .NET not installed
) else (
  dotnet --list-sdks
  if errorlevel 1 echo [OPTIONAL] .NET SDK listing unavailable
  dotnet --list-runtimes
)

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
if exist "package-lock.json" (
  call npm ci
) else (
  call npm install
)
if errorlevel 1 (
  echo [ERROR] Dependency installation failed.
  set "SETUP_FAILED=1"
  goto :finish
)

call npm run typecheck
if errorlevel 1 (
  echo [ERROR] TypeScript typecheck failed.
  set "SETUP_FAILED=1"
)

call npm test
if errorlevel 1 (
  echo [ERROR] Unit tests failed.
  set "SETUP_FAILED=1"
)

:finish
echo.
if "%SETUP_FAILED%"=="1" (
  echo ==========================================
  echo  SETUP INCOMPLETE - fix errors above.
  echo  Do not treat this as a successful setup.
  echo ==========================================
) else (
  echo ==========================================
  echo  Setup checks passed.
  echo  Run: npm run dev
  echo ==========================================
)
echo.
pause
if "%SETUP_FAILED%"=="1" exit /b 1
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
