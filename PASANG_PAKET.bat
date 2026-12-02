@echo off
setlocal
cd /d "%~dp0render-video"
if errorlevel 1 (
  echo Folder render-video tidak ditemukan.
  goto gagal
)
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js tidak ditemukan. Install Node.js LTS dari https://nodejs.org lalu buka kembali jendela ini.
  goto gagal
)
echo Memasang paket render (sekitar 1 GB). Pastikan internet aktif...
echo.
call npm.cmd ci
if errorlevel 1 (
  echo Pemasangan gagal. Periksa koneksi internet dan pesan di atas.
  goto gagal
)
echo.
echo Selesai. Sekarang klik dua kali BUKA_KANTOR.bat
echo.
pause
exit /b 0

:gagal
echo.
pause
exit /b 1
