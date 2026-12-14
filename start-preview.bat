@echo off
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo Node.js not found. Opening offline preview.html directly in your default browser...
  start "" "preview.html"
  exit /b 0
)
if "%PORT%"=="" set PORT=4173
echo Starting local preview at http://127.0.0.1:%PORT%/preview.html ...
start "" "http://127.0.0.1:%PORT%/preview.html"
node serve.mjs
