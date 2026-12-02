#!/bin/bash
# Mac/Linux: membuka dashboard ykantor. Klik dua kali di Finder atau jalankan: ./buka-kantor.command
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js tidak ditemukan. Install Node.js LTS dari https://nodejs.org lalu jalankan lagi."
  read -r -p "Tekan Enter untuk menutup..."
  exit 1
fi
if [ ! -f "render-video/node_modules/@remotion/cli/package.json" ]; then
  echo "Paket render belum terpasang. Jalankan pasang-paket.command dulu."
  read -r -p "Tekan Enter untuk menutup..."
  exit 1
fi
URL="http://localhost:${KANTOR_PORT:-4310}"
echo "Membuka kantor di browser: $URL"
( sleep 1; if command -v open >/dev/null 2>&1; then open "$URL"; elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"; fi ) &
node kantor/server.js
