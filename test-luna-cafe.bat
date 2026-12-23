@echo off
title Luna Cafe - System Verification Suite
echo ===================================================
echo     RUNNING LUNA CAFE SYSTEM & POS VERIFICATION
echo ===================================================
echo.
cd /d "%~dp0"
node scripts\test-system.js
echo.
pause
