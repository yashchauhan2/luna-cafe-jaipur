@echo off
title Luna Cafe - Ordering & POS System (Jaipur)
echo ===================================================
echo        LUNA CAFE JAIPUR - SMART DINING SYSTEM
echo ===================================================
echo.

echo [1/3] Checking MongoDB Database...
netstat -ano | findstr /R /C:":27017 .*LISTENING" >nul
if errorlevel 1 (
  start "Luna Cafe - MongoDB Engine" /min "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" --dbpath "%~dp0..\mongodb_data" --port 27017
) else (
  echo MongoDB is already running.
)

ping 127.0.0.1 -n 3 >nul

echo [2/3] Starting Backend API ^& WebSocket Server (Port 3005)...
netstat -ano | findstr /R /C:":3005 .*LISTENING" >nul
if errorlevel 1 (
  start "Luna Cafe - Backend API (3005)" /D "%~dp0" cmd /k "npm start"
) else (
  echo Backend API is already running on port 3005.
)

ping 127.0.0.1 -n 3 >nul

echo [3/3] Starting Frontend Web Interface (Port 3000)...
netstat -ano | findstr /R /C:":3000 .*LISTENING" >nul
if errorlevel 1 (
  start "Luna Cafe - Next.js UI (3000)" /D "%~dp0ui-system" cmd /k "npm run dev -- --port 3000"
) else (
  echo Frontend is already running on port 3000.
)

ping 127.0.0.1 -n 4 >nul
echo.
echo Opening Luna Cafe welcome page...
start "" "http://localhost:3000/"

echo.
echo ===================================================
echo  LUNA CAFE SYSTEM IS LIVE!
echo  - Welcome / Table Selection: http://localhost:3000/
echo  - Admin POS:                 http://localhost:3000/admin (Passcode: the ADMIN_PASSWORD in backend .env)
echo  - Backend API Health:        http://localhost:3005/api/menu
echo  - Print table QR codes in the Admin POS under Table QRs
echo ===================================================
echo.
pause
