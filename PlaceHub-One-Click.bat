@echo off
setlocal
title PlaceHub - One Click Launcher

echo ==========================================
echo          PLACEHUB - STARTING
echo ==========================================
echo.

cd /d "%~dp0"

if not exist "package.json" (
  echo ERROR: package.json was not found.
  echo Save this BAT file in the main college-placement-management folder.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js is not installed or is not in PATH.
  echo Install Node.js 20 or newer, then reopen this launcher.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: npm was not found. Reinstall Node.js or fix PATH.
  pause
  exit /b 1
)

if not exist "server\.env" (
  echo ERROR: server\.env is missing.
  echo Create it by copying server\.env.example to server\.env.
  pause
  exit /b 1
)

if not exist "client\.env" (
  echo ERROR: client\.env is missing.
  echo Create it by copying client\.env.example to client\.env.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Dependencies appear to be missing.
  echo Running npm run install:all first...
  call npm run install:all
  if errorlevel 1 (
    echo Dependency installation failed.
    pause
    exit /b 1
  )
)

echo Checking MongoDB Windows service...
sc query MongoDB | findstr /I "RUNNING" >nul
if errorlevel 1 (
  echo WARNING: MongoDB service is not showing as RUNNING.
  echo Start MongoDB Server from Windows Services, then run this file again.
  echo.
  pause
  exit /b 1
)

echo.
echo Starting backend and frontend...
start "PlaceHub Servers" cmd /k "cd /d ""%~dp0"" && npm run dev"

echo Waiting a few seconds before opening the browser...
timeout /t 5 /nobreak >nul
start "" "http://localhost:5173"

echo.
echo PlaceHub launcher has started.
echo Keep the PlaceHub Servers terminal open while using the app.
echo Close that terminal or press Ctrl+C there to stop the servers.
echo.
endlocal
