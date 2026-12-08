@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js first. & pause & exit /b 1)
start "SOUL BRAWL server" cmd /k node server.js
timeout /t 2 /nobreak >nul
start "" "http://localhost:3035/"
