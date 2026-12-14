@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js tidak ditemukan. Pasang Node.js LTS dahulu.
  pause
  exit /b 1
)
if not exist "render-video\node_modules\client-zip\index.js" (
  echo Paket render belum lengkap. Jalankan PASANG_PAKET.bat dahulu.
  pause
  exit /b 1
)
if not exist "render-video\node_modules\@remotion\cli\package.json" (
  echo Paket Remotion belum lengkap. Jalankan PASANG_PAKET.bat dahulu.
  pause
  exit /b 1
)
set KANTOR_PORT=4324
set PREVIEW_PORT=4321
echo Buka http://127.0.0.1:4324 di browser.
node kantor\dev-v2.js
pause
