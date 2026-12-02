# ykantor

Dashboard "kantor" bergaya 3D untuk membuat video vertikal (1080x1920, 60 fps) dengan
[Remotion](https://www.remotion.dev). Kirim naskah, voice-over, dan (opsional) kode video
lewat dashboard, lalu klik **Render**. Semua berjalan di laptop kamu sendiri, tanpa server dan
tanpa AI saat render.

Bisa dipakai di **Windows**, **macOS**, dan **Linux**.

## 1. Yang perlu disiapkan

- **Node.js LTS** (disarankan versi 22 atau 24): <https://nodejs.org>
- Internet untuk pemasangan pertama (paket sekitar 1 GB; Remotion juga mengunduh browser
  khusus render saat render pertama).
- Ruang disk kosong minimal 3 GB.
- Browser modern (Chrome, Edge, Firefox, atau Safari) untuk membuka dashboard.

## 2. Unduh

Pilih salah satu:

- Klik tombol hijau **Code → Download ZIP** di halaman GitHub, lalu ekstrak.
- Atau dengan Git:

  ```bash
  git clone https://github.com/YusAidil/ykantor.git
  ```

## 3. Pasang dan jalankan

### Windows

1. Klik dua kali **`PASANG_PAKET.bat`** dan tunggu sampai selesai (cukup sekali).
2. Klik dua kali **`BUKA_KANTOR.bat`**. Dashboard terbuka di <http://localhost:4310>.
3. Biarkan jendela hitam tetap terbuka selama memakai dashboard. Tutup untuk berhenti.

### macOS / Linux

Buka Terminal di folder ykantor, lalu:

```bash
chmod +x pasang-paket.command buka-kantor.command   # cukup sekali
./pasang-paket.command                               # cukup sekali
./buka-kantor.command
```

Di Mac, setelah `chmod`, kedua file juga bisa diklik dua kali di Finder. Jika muncul
peringatan keamanan, klik kanan file → **Open** → **Open**.

## 4. Cara pakai

1. Isi **Nama episode** (huruf kecil, angka, tanda minus), judul, dan teks narasi.
   Satu paragraf = satu scene. Awali paragraf dengan `[langit]`, `[desa]`, `[teras]`, atau
   `[penutup]` untuk memilih adegan.
2. Unggah **voice-over** (`.wav`, `.mp3`, atau `.m4a`). Durasi video mengikuti panjang suara.
   Tanpa voice, video dibuat bisu dengan durasi perkiraan.
3. Opsional: unggah kode video sendiri (`Root.tsx`, `VideoSaya.tsx`, dan berkas pendukung).
   Tanpa kode, tampilan bawaan di `render-video/src` yang dipakai.
4. Klik **Kirim ke inbox**, pilih episode, lalu klik **Render**.
5. MP4 muncul di bagian **Hasil** dan tersimpan di `render-video/hasil/`.

Render 60 fps 1080x1920 cukup berat. Tutup aplikasi lain agar lebih cepat; lama render
bergantung pada laptop dan panjang video.

> **Keamanan:** kode `.tsx` dijalankan saat render. Hanya pakai kode yang kamu buat sendiri
> atau yang kamu percaya.

## 5. Struktur folder

| Folder/berkas | Isi |
|---|---|
| `kantor/` | Dashboard (server lokal, tampilan, animasi kantor 3D) |
| `render-video/` | Proyek Remotion untuk merender video |
| `inbox/` | Episode yang kamu kirim (tidak ikut ke Git) |
| `cek-inbox.js`, `siapkan-episode.js`, `set-status.js` | Skrip pembantu yang dipakai dashboard |

## 6. Jika ada masalah

- **Node.js tidak ditemukan:** pasang Node.js LTS, lalu buka ulang terminal/jendela.
- **Paket render belum terpasang:** jalankan `PASANG_PAKET.bat` / `pasang-paket.command`.
- **Port 4310 sudah dipakai:** dashboard mungkin sudah terbuka. Atau jalankan dengan port lain,
  misalnya `KANTOR_PORT=4320 ./buka-kantor.command` (Mac/Linux).
- **Render gagal:** baca log di panel Render pada dashboard.

## 7. Lisensi

- Kode ykantor: **MIT**, © Yus Aidil. Lihat [`LICENSE`](LICENSE).
- `kantor/three-office.js` berisi build three.js (MIT); lihat
  [`kantor/three-office-LICENSE.txt`](kantor/three-office-LICENSE.txt).
- **Remotion memakai lisensi sendiri.** Gratis untuk perorangan dan perusahaan dengan maksimal
  3 orang. Perusahaan yang lebih besar wajib membeli lisensi perusahaan. Baca ketentuannya di
  <https://www.remotion.dev/docs/license/pricing>.
