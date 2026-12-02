# Catatan versi

Format versi: `MAYOR.MINOR.PATCH`. Unduh versi tertentu di halaman
[Releases](https://github.com/YusAidil/ykantor/releases).

## v1.2.1 (2 Desember 2026)

- Tambah panduan pemula satu halaman untuk memasang ykantor, membuat/render video, memakai AI,
  dan melanjutkan pekerjaan setelah limit.
- README menautkan pengguna baru ke panduan tersebut.

## v1.2.0 (2 Desember 2026)

- Template `PROGRES.md` portabel agar pekerjaan bisa dilanjutkan setelah limit atau saat pindah
  ke chat, AI, maupun akun lain.
- Skill ykantor sekarang meminta AI mencatat status, keputusan, berkas, pemeriksaan, dan langkah
  berikutnya.
- Prompt siap-tempel untuk AI penerus, dengan instruksi melampirkan berkas hasil sebenarnya.

## v1.1.0 (2 Desember 2026)

- **Preview sebelum render:** tombol **Preview** menyalin episode dan membuka Remotion Studio,
  sehingga video bisa diputar dan dicek sebelum dirender. Kirim ulang kode, preview ikut
  diperbarui. Preview hanya bisa dibuka dari laptop sendiri (127.0.0.1).
- **Batalkan render:** tombol **Batal** menghentikan render yang sedang berjalan dan menghapus
  MP4 yang belum jadi.
- Port preview bisa diatur dengan `PREVIEW_PORT` (bawaan 4311).

## v1.0.0 (2 Desember 2026)

- Rilis publik pertama: dashboard kantor 3D, kirim naskah/voice/kode, render 1080x1920 60 fps
  di laptop sendiri (Windows, macOS, Linux).
- Skill AI `ykantor-video-studio`, prompt siap pakai, contoh naskah, dan contoh kode dasar.
