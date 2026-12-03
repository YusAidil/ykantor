# Mulai di sini

Panduan singkat untuk memakai ykantor. Kamu tidak perlu mengubah file program untuk membuat
video biasa.

## 1. Pasang ykantor di laptop

1. Untuk fitur terbaru termasuk edit MP4, buka [GitHub ykantor](https://github.com/YusAidil/ykantor),
   klik **Code → Download ZIP**, lalu ekstrak. Alternatif: unduh versi rilis dari
   [GitHub Releases](https://github.com/YusAidil/ykantor/releases/latest); rilis v1.2.1 belum
   memiliki fitur edit MP4.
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

### Mengedit video MP4 yang sudah ada

Fitur ini tersedia pada kode terbaru GitHub, tetapi belum ada pada rilis v1.2.1.

1. Pilih **Edit video MP4**, beri nama proyek, masukkan MP4. Opsional: tambahkan musik/SFX
   (`.mp3`, `.wav`, `.m4a`) dan tempel naskah/transkrip beserta waktunya. Tekan **Simpan bahan
   edit**. Video asli tidak ditimpa.
2. Tekan **Salin info untuk AI**, lalu kirim ke AI dengan prompt di [PROMPT-AI.md](PROMPT-AI.md):
   bagian **E** untuk rencana JSON sederhana, atau bagian **F** untuk kode `EditSaya.tsx` dengan
   efek bebas (zoom ke titik, getar, flash, caption naskah, color grade, dll.).
3. Masukkan file dari AI ke proyek yang sama (kolom rencana JSON atau kode) dan tekan **Simpan
   bahan edit**.
4. Di menu **Render**, pilih `(edit MP4 JSON)` atau `(edit MP4 kode)`, lalu buka **Preview**
   sebelum merender. Setelah mengubah file, simpan ulang dan muat ulang halaman preview.

Ingin mencoba tanpa AI? Unggah contoh [`contoh/edit-kode/EditSaya.tsx`](contoh/edit-kode/EditSaya.tsx)
ke proyek dengan video minimal 6 detik (tambahkan `musik.mp3`/`whoosh.mp3` bila ada), lalu
Preview `(edit MP4 kode)`.

Salinan sumber, audio, rencana, dan kode tersimpan di `render-video/public/video-edit/`; MP4
hasil baru ada di `render-video/hasil/`. Transkrip tidak dibuat otomatis. Kode `.tsx` dijalankan
di laptop, jadi pakai hanya kode yang kamu percaya. Video tidak otomatis dikirim ke AI; periksa
privasi sebelum membagikannya ke layanan lain.

## 3. Pertama kali menyiapkan AI

Siapkan dari awal, jangan menunggu terkena limit:

1. Buat folder kerja untuk satu video. Salin [`contoh/PROGRES.md`](contoh/PROGRES.md) ke
   folder itu. Salinan masih kosong; nanti AI membantu mengisinya.
2. Buka chat baru di Claude, ChatGPT, Gemini, atau AI pilihanmu. Lampirkan **dua file utama**:
   [skill `SKILL.md`](skills/ykantor-video-studio/SKILL.md) dan salinan **`PROGRES.md`**.
   Skill adalah aturan kerja; progres adalah catatan supaya bisa pindah AI.
3. Tambahkan bahan sesuai pekerjaan:
   - **Naskah baru:** tulis topik, bahasa, gaya, dan durasi target.
   - **Kode video baru:** lampirkan naskah yang disetujui serta contoh
     [`Root.tsx`](contoh/kode-dasar/Root.tsx) dan
     [`VideoSaya.tsx`](contoh/kode-dasar/VideoSaya.tsx).
   - **Edit MP4 kode:** lampirkan contoh [`EditSaya.tsx`](contoh/edit-kode/EditSaya.tsx),
     tempel hasil **Salin info untuk AI**, lalu jelaskan efek dan naskah bertimestamp jika ada.
     Tidak perlu Root, VideoSaya, atau JSON.
   - **Edit MP4 JSON:** lampirkan contoh
     [`rencana-edit-video.json`](contoh/rencana-edit-video.json) dan info proyek.
4. Buka [`PROMPT-AI.md`](PROMPT-AI.md) **bagian 0**, salin **prompt pembuka**, isi bagian
   `[...]`, lalu kirim. AI diminta membaca aturan dan mengisi progres sebelum membuat kode.
5. Simpan progres yang sudah diisi. Lanjutkan dengan prompt A/B/E/F sesuai pekerjaan.
   Setiap selesai naskah, kode, atau revisi penting, simpan file hasil dan progres terbaru.

**Skill dan progres dilampirkan ke AI, bukan diunggah ke dashboard ykantor.** Kamu tidak perlu
mengunggah seluruh folder program. Di Claude boleh memakai **Proyek baru**, tetapi chat biasa
juga bisa. Jika tidak ada fitur lampiran, tempel isi file beserta namanya.

Setelah AI memberikan kode, unggah kode itu ke ykantor dan lakukan preview. Kabari AI hasil
preview atau pesan galatnya agar catatan progres sesuai kenyataan. File di AI tidak otomatis
tersimpan di laptop. Kode `.tsx` dijalankan lokal, jadi pakai hanya kode yang kamu percaya.

Kode buatan AI tetap opsional; video baru tanpa kode tambahan memakai tampilan bawaan.

## 4. Kalau AI terkena limit atau pindah akun

1. Salin [`contoh/PROGRES.md`](contoh/PROGRES.md) ke folder kerja. File contoh masih kosong.
2. Di chat AI yang sedang mengerjakan videomu, lampirkan salinan itu dan kirim **prompt D1**
   dari [`PROMPT-AI.md`](PROMPT-AI.md). Simpan `PROGRES.md` yang diisi AI beserta file hasil
   terbaru, misalnya `EditSaya.tsx` dan file pendukungnya. Ulangi setelah tahap penting.
3. Di chat atau AI baru, lampirkan skill terbaru, `PROGRES.md` yang sudah diisi, dan file
   hasil terbaru. Kirim **prompt D2** dari dokumen yang sama.
4. Kalau AI lama sudah telanjur terkena limit, kumpulkan file terakhir yang masih ada, lalu
   gunakan **prompt D3** di chat baru untuk menyusun catatan dari informasi yang tersedia.

Di Claude, kamu boleh membuat **Proyek** untuk mengelompokkan berkas dan chat, tetapi itu
opsional. Jika pindah AI atau akun, lampirkan berkasnya lagi. Proyek Claude tidak otomatis
memperbarui file dari ykantor.

`PROGRES.md` membantu AI memahami pekerjaan dan langkah berikutnya, tetapi tidak menggantikan
file kode/naskah dan tidak perlu diunggah ke dashboard. Jangan masukkan password, token, kunci
API, atau data pribadi ke dalamnya.

## 5. Butuh bantuan?

- Baca [README lengkap](README.md) untuk persyaratan, struktur folder, dan lisensi.
- Jika render gagal, salin pesan dari panel Render agar AI bisa membantu memperbaikinya.
- Jika preview gagal dibuka, tunggu hingga tautan **Buka preview** muncul. Port bawaan preview
  adalah 4311.
