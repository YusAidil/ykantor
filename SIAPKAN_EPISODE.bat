@echo off
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js tidak ditemukan. Install Node.js LTS lalu buka kembali jendela ini.
  pause
  exit /b 1
)
node cek-inbox.js
echo.
node siapkan-episode.js %1
echo.
pause
