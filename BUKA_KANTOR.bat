@echo off
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js tidak ditemukan. Install Node.js LTS dari https://nodejs.org lalu buka kembali jendela ini.
  pause
  exit /b 1
)
if not exist "render-video\node_modules\@remotion\cli\package.json" (
  echo Paket render belum terpasang. Klik dua kali PASANG_PAKET.bat dulu.
  pause
  exit /b 1
)
echo Membuka kantor di browser...
start "" "http://localhost:4310"
node kantor\server.js
echo.
pause