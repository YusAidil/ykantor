# Mulai di sini

Panduan singkat untuk memakai ykantor. Kamu tidak perlu mengubah file program untuk membuat
video biasa.

## 1. Pasang ykantor di laptop

1. Unduh versi terbaru dari [GitHub Releases](https://github.com/YusAidil/ykantor/releases/latest),
   lalu ekstrak ZIP.
2. Pasang [Node.js LTS](https://nodejs.org) jika belum ada.
3. **Windows:** jalankan `PASANG_PAKET.bat` sekali, lalu `BUKA_KANTOR.bat`.
   **Mac/Linux:** buka Terminal di folder ykantor, lalu jalankan:

   ```bash
   chmod +x pasang-paket.command buka-kantor.command
   ./pasang-paket.command
   ./buka-kantor.command
   ```

4. Buka <http://localhost:4310>. Biarkan jendela terminal tetap terbuka selama menggunakan
   dashboard.

## 2. Buat dan render video

1. Di dashboard, isi nama episode dan naskah. Satu paragraf menjadi satu scene.
2. Unggah voice-over `.wav`, `.mp3`, atau `.m4a` jika ada. Tanpa voice, video akan bisu.
3. Klik **Kirim ke inbox**, lalu pilih episode.
4. Klik **Preview**, lalu **Buka preview** untuk memeriksa video. Jika halaman preview tidak
   berubah setelah memperbarui kode, refresh halaman itu.
5. Jika sudah sesuai, klik **Render**. Render bisa dihentikan dengan **Batal**. MP4 tersimpan
   di `render-video/hasil/`.

Render berjalan di laptopmu, bukan di server. Lama render bergantung pada panjang video dan
kemampuan laptop.

## 3. Minta AI membuat naskah atau kode

- Untuk membuat naskah, beri AI topik, bahasa, nada, dan durasi yang diinginkan. Pastikan
  naskahnya sesuai sebelum meminta AI membuat kode.
- Untuk membuat tampilan khusus, lampirkan skill
  [`skills/ykantor-video-studio/SKILL.md`](skills/ykantor-video-studio/SKILL.md) dan ikuti
  [`PROMPT-AI.md`](PROMPT-AI.md). Lampirkan contoh kode dasar bila perlu.
- Kode buatan AI adalah opsional. Tanpa mengunggah `Root.tsx` dan `VideoSaya.tsx`, ykantor
  memakai tampilan video bawaan.
- Kode `.tsx` dijalankan di laptop saat preview/render. Periksa dan jalankan hanya kode yang
  kamu percaya.

## 4. Kalau AI terkena limit atau pindah akun

1. Salin [`contoh/PROGRES.md`](contoh/PROGRES.md) ke folder episode dengan nama `PROGRES.md`.
2. Minta AI memperbaruinya setelah tahap penting. Simpan juga hasil sebenarnya, seperti
   `naskah.json`, `Root.tsx`, dan `VideoSaya.tsx`.
3. Di AI/chat/akun baru, lampirkan skill, `PROGRES.md`, dan semua file hasil terbaru.
4. Gunakan bagian **D. Lanjutkan pekerjaan yang terputus atau pindah AI/akun** di
   [`PROMPT-AI.md`](PROMPT-AI.md).

`PROGRES.md` membantu AI memahami pekerjaan dan langkah berikutnya, tetapi tidak menggantikan
file kode/naskah. Jangan masukkan password, token, kunci API, atau data pribadi ke dalamnya.

## 5. Butuh bantuan?

- Baca [README lengkap](README.md) untuk persyaratan, struktur folder, dan lisensi.
- Jika render gagal, salin pesan dari panel Render agar AI bisa membantu memperbaikinya.
- Jika preview gagal dibuka, tunggu hingga tautan **Buka preview** muncul. Port bawaan preview
  adalah 4311.
