# ykantor

Dashboard "kantor" bergaya 3D untuk membuat video vertikal (1080x1920, 60 fps) dengan
[Remotion](https://www.remotion.dev). Kirim naskah, voice-over, dan (opsional) kode video
lewat dashboard, lalu klik **Render**. Semua berjalan di laptop kamu sendiri, tanpa server dan
tanpa AI saat render.

Bisa dipakai di **Windows**, **macOS**, dan **Linux**.

Versi terbaru: **v1.2.1**. Lihat [Releases](https://github.com/YusAidil/ykantor/releases) dan
[`CHANGELOG.md`](CHANGELOG.md).

> **Baru pertama kali?** Ikuti panduan ringkas **[MULAI-DI-SINI.md](MULAI-DI-SINI.md)** untuk
> memasang ykantor, membuat video, memakai AI, atau melanjutkan pekerjaan setelah limit.

## 1. Yang perlu disiapkan

- **Node.js LTS** (disarankan versi 22 atau 24): <https://nodejs.org>
- Internet untuk pemasangan pertama (paket sekitar 1 GB; Remotion juga mengunduh browser
  khusus render saat render pertama).
- Ruang disk kosong minimal 3 GB.
- Browser modern (Chrome, Edge, Firefox, atau Safari) untuk membuka dashboard.

## 2. Unduh

Pilih salah satu:

- Klik tombol hijau **Code → Download ZIP** di halaman GitHub, lalu ekstrak.
- Atau unduh ZIP versi tertentu di halaman
  [Releases](https://github.com/YusAidil/ykantor/releases) (bagian **Assets → Source code**).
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
4. Klik **Kirim ke inbox**, lalu pilih episode.
5. Opsional tapi disarankan: klik **Preview**, lalu **Buka preview**. Remotion Studio terbuka
   di browser, dan kamu bisa memutar serta menggeser video sebelum render. Pembukaan pertama
   bisa sekitar 1 menit.
   - Kalau ada yang salah, perbaiki kodenya lalu **Kirim ke inbox** lagi. Preview ikut
     diperbarui; refresh halaman preview kalau belum berubah.
   - Klik **Tutup preview** setelah selesai supaya laptop tidak berat.
6. Klik **Render**. Kalau salah episode atau ingin berhenti, klik **Batal**. Render berhenti
   dan MP4 yang belum jadi dihapus.
7. MP4 muncul di bagian **Hasil** dan tersimpan di `render-video/hasil/`.

Render 60 fps 1080x1920 cukup berat. Tutup aplikasi lain agar lebih cepat; lama render
bergantung pada laptop dan panjang video.

> **Keamanan:** kode `.tsx` dijalankan saat render. Hanya pakai kode yang kamu buat sendiri
> atau yang kamu percaya.

## 5. Membuat naskah & kode video sendiri (pakai AI)

Kamu bisa meminta AI (Claude, ChatGPT, Gemini, Copilot, dll.) membuatkan naskah dan kode video
dengan format ykantor. AI hanya dipakai untuk menulis; render tetap di laptop kamu.

### Yang disediakan

| Berkas | Isi |
|---|---|
| [`skills/ykantor-video-studio/SKILL.md`](skills/ykantor-video-studio/SKILL.md) | Skill/aturan lengkap untuk AI: format naskah, kontrak kode, aturan 3D, gaya visual |
| [`PROMPT-AI.md`](PROMPT-AI.md) | Prompt siap salin untuk AI yang tidak mendukung skill, termasuk prompt melanjutkan pekerjaan |
| [`contoh/PROGRES.md`](contoh/PROGRES.md) | Template catatan progres untuk pindah chat, AI, atau akun saat terkena limit |
| [`MULAI-DI-SINI.md`](MULAI-DI-SINI.md) | Panduan ringkas langkah demi langkah untuk pengguna baru |
| [`contoh/naskah-contoh.json`](contoh/naskah-contoh.json) | Contoh naskah |
| [`contoh/kode-dasar/`](contoh/kode-dasar/) | Contoh `Root.tsx` dan `VideoSaya.tsx` yang lolos pemeriksaan dashboard |

### Cara memakai skill

- **Claude (claude.ai / desktop):** kompres folder `skills/ykantor-video-studio` menjadi ZIP,
  lalu unggah di **Settings → Capabilities → Skills**.
- **Claude Code:** salin folder `ykantor-video-studio` ke `~/.claude/skills/` atau
  `.claude/skills/` di proyek.
- **VS Code + GitHub Copilot:** salin folder `ykantor-video-studio` ke `.github/skills/` di
  folder ykantor.
- **ChatGPT, Gemini, dan lainnya:** ikuti [`PROMPT-AI.md`](PROMPT-AI.md) (tempel isi
  `SKILL.md` lalu salin prompt).

### Kalau AI terkena limit atau ingin pindah akun

Supaya pekerjaan bisa dilanjutkan tanpa mengulang dari awal:

1. Salin [`contoh/PROGRES.md`](contoh/PROGRES.md) ke folder episode dan isi selama bekerja.
   Minta AI memperbaruinya setiap selesai tahap penting dan sebelum berhenti.
2. Simpan hasil kerja sebenarnya sebagai berkas (`naskah.json`, `Root.tsx`, `VideoSaya.tsx`,
   dll.). Catatan progres membantu AI memahami status, tetapi **tidak menggantikan berkas kode**.
3. Saat pindah ke AI/chat/akun baru, lampirkan `SKILL.md`, `PROGRES.md`, dan semua berkas terbaru.
   Di [`PROMPT-AI.md`](PROMPT-AI.md), gunakan bagian **D. Lanjutkan pekerjaan yang terputus**.
4. Simpan kembali `PROGRES.md` dan semua berkas yang diperbarui. `PROGRES.md` hanya catatan
   lokal, tidak perlu diunggah ke dashboard atau GitHub.

Jangan masukkan password, token, kunci API, atau data pribadi ke `PROGRES.md`.

### Format naskah (`naskah.json`)

```json
{
  "judul": "Judul video",
  "scenes": [
    { "narasi": "Teks yang diucapkan di scene 1.", "adegan": "langit" },
    { "narasi": "Teks yang diucapkan di scene 2.", "adegan": "desa" }
  ]
}
```

- `narasi` wajib diisi di setiap scene; teks ini juga menjadi subtitle.
- `adegan` opsional: `langit`, `desa`, `teras`, atau `penutup` (untuk tampilan bawaan).
- `id`, `fps`, `format`, `voice`, dan durasi diisi otomatis oleh dashboard.

### Kontrak kode (`Root.tsx` + `VideoSaya.tsx`)

Dashboard memeriksa kode sebelum menyimpan. Ringkasnya:

- `Root.tsx` mengekspor `RemotionRoot`, mengimpor `VideoSaya` dari `./VideoSaya`, memakai
  `<Composition id="SkillRemotion">` 1080x1920 60 fps, dan menghitung durasi dari
  `episode/durasi.json`. Diakhiri `export const Root = RemotionRoot;`.
- `VideoSaya.tsx` mengekspor `VideoSaya` dengan props `{ naskah, audioDtk, suara }` dan memakai
  `buatTimeline`/`buatPotongan` dari `./waktu` agar sinkron dengan suara.
- Kirim `Root.tsx` dan `VideoSaya.tsx` bersamaan. Berkas tambahan boleh (`.ts`/`.tsx`,
  nama huruf/angka, maks. 512 KB).
- Animasi harus dari `useCurrentFrame()`, bukan jam (`Date.now`, `requestAnimationFrame`).
- Hanya boleh memakai paket yang sudah ada di `render-video/package.json`.

Detail lengkapnya ada di [`SKILL.md`](skills/ykantor-video-studio/SKILL.md). Pakai tombol
**Periksa kode saja** di dashboard untuk mengecek kode sebelum dikirim.

### Alur singkat

1. Minta AI membuat naskah dari topik → simpan sebagai `naskah.json`.
2. Rekam voice-over sesuai naskah (`.wav`, `.mp3`, atau `.m4a`).
3. Minta AI membuat `Root.tsx` dan `VideoSaya.tsx` dari naskah tersebut.
4. Unggah semuanya di dashboard → **Periksa kode saja** → **Kirim ke inbox** → **Preview** →
   **Render**.

## 6. Struktur folder

| Folder/berkas | Isi |
|---|---|
| `kantor/` | Dashboard (server lokal, tampilan, animasi kantor 3D) |
| `render-video/` | Proyek Remotion untuk merender video |
| `inbox/` | Episode yang kamu kirim (tidak ikut ke Git) |
| `skills/`, `contoh/`, `PROMPT-AI.md`, `MULAI-DI-SINI.md` | Skill AI, template progres, contoh, panduan pemula, dan prompt siap pakai |
| `cek-inbox.js`, `siapkan-episode.js`, `set-status.js` | Skrip pembantu yang dipakai dashboard |

## 7. Jika ada masalah

- **Node.js tidak ditemukan:** pasang Node.js LTS, lalu buka ulang terminal/jendela.
- **Paket render belum terpasang:** jalankan `PASANG_PAKET.bat` / `pasang-paket.command`.
- **Port 4310 sudah dipakai:** dashboard mungkin sudah terbuka. Atau jalankan dengan port lain,
  misalnya `KANTOR_PORT=4320 ./buka-kantor.command` (Mac/Linux).
- **Preview tidak terbuka:** tunggu sampai muncul tautan **Buka preview**. Port preview
  bawaan adalah 4311; ubah dengan variabel `PREVIEW_PORT` jika bentrok.
- **Render gagal:** baca log di panel Render pada dashboard.

## 8. Lisensi

- Kode ykantor: **MIT**, © Yus Aidil. Lihat [`LICENSE`](LICENSE).
- `kantor/three-office.js` berisi build three.js (MIT); lihat
  [`kantor/three-office-LICENSE.txt`](kantor/three-office-LICENSE.txt).
- **Remotion memakai lisensi sendiri.** Gratis untuk perorangan dan perusahaan dengan maksimal
  3 orang. Perusahaan yang lebih besar wajib membeli lisensi perusahaan. Baca ketentuannya di
  <https://www.remotion.dev/docs/license/pricing>.
