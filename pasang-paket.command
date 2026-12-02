#!/bin/bash
# Mac/Linux: memasang paket render. Klik dua kali di Finder atau jalankan: ./pasang-paket.command
cd "$(dirname "$0")/render-video" || { echo "Folder render-video tidak ditemukan."; read -r -p "Tekan Enter untuk menutup..."; exit 1; }
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js tidak ditemukan. Install Node.js LTS dari https://nodejs.org lalu jalankan lagi."
  read -r -p "Tekan Enter untuk menutup..."
  exit 1
fi
echo "Memasang paket render (sekitar 1 GB). Pastikan internet aktif..."
echo
if npm ci; then
  echo
  echo "Selesai. Sekarang jalankan buka-kantor.command"
else
  echo
  echo "Pemasangan gagal. Periksa koneksi internet dan pesan di atas."
  read -r -p "Tekan Enter untuk menutup..."
  exit 1
fi
read -r -p "Tekan Enter untuk menutup..."
