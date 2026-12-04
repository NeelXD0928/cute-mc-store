@echo off
title Minecraft Server Store Launcher
cd /d "%~dp0"

echo ===================================================
echo   Minecraft Server Online Store - Auto Launcher
echo ===================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [!] Node.js is NOT installed on your PC yet.
    echo.
    echo Please download and install the LTS version of Node.js:
    echo   https://nodejs.org/
    echo.
    echo After installing Node.js, double-click START_STORE.bat again!
    echo.
    pause
    exit /b 1
)

if not exist ".env" (
    echo [1/4] Creating .env settings file...
    copy /Y ".env.example" ".env" >nul
)

if not exist "node_modules" (
    echo [2/4] Installing required packages ^(first time only, may take 1-2 minutes^)...
    call npm install
    if errorlevel 1 (
        echo [!] Package installation failed. Check your internet connection.
        pause
        exit /b 1
    )
) else (
    echo [2/4] Packages already installed.
)

echo [3/4] Preparing database...
call npx prisma generate
call npx prisma db push

echo [4/4] Starting your website...
echo.
echo Your store will open at: http://localhost:3000
echo Admin CPanel is at:       http://localhost:3000/cpanel ^(Password: hackerkimkb^)
echo.
echo Keep this black window open while using the website!
echo.

start /min "" cmd /c "timeout /t 6 /nobreak >nul & start http://localhost:3000"
call npm run dev

pause
