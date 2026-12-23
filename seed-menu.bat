@echo off
title Luna Cafe - Menu Seeder
echo Seeding Luna Cafe Jaipur Menu items into MongoDB...
cd /d "%~dp0"
npm run seed
echo.
echo Menu seeded successfully!
pause
