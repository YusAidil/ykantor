---
name: ykantor-video-studio
description: "Tulis naskah (naskah.json) dan kode video Remotion (Root.tsx, VideoSaya.tsx) untuk aplikasi ykantor, lalu dirender sendiri di laptop pengguna. Pakai saat membuat video cerita, edukasi, reels, atau shorts vertikal 1080x1920 60 fps dengan voice-over dan subtitle."
---

# ykantor Video Studio

Bantu pengguna membuat video vertikal yang orisinal dan rapi, yang dirender **di laptop mereka
sendiri** dengan aplikasi [ykantor](https://github.com/YusAidil/ykantor) (Remotion + React).
Tidak ada AI atau layanan cloud saat render. Sesuaikan dengan proyek yang sudah ada; jangan
membuat proyek baru.

## Proyek yang dipakai

Folder `ykantor/` berisi:

- `kantor/`: dashboard lokal (http://localhost:4310).
- `inbox/<nama-episode>/`: episode yang dikirim lewat dashboard.
- `render-video/`: proyek Remotion. Kode video ada di `render-video/src/`, media episode di
  `render-video/public/episode/`, hasil MP4 di `render-video/hasil/`.

Versi paket di `render-video/package.json` tidak boleh diubah: `remotion`, `@remotion/cli`,
`@remotion/renderer`, `@remotion/three` `4.0.541`; `react`/`react-dom` `18.3.1`;
`three` `0.160.0`; `@react-three/fiber` `^8`. Jangan mengubah `package.json`,
`package-lock.json`, `tsconfig.json`, `remotion.config.ts`, `src/index.ts`, maupun skrip dan
server ykantor.

Berkas pembantu di `render-video/src/` yang boleh di-import oleh `VideoSaya.tsx`:

- `./waktu`: tipe `Naskah`, `Scene`, `Durasi`, `SceneTimeline`, `Potongan`; konstanta
  `EKOR_DTK` (1,2 detik ekor setelah narasi); fungsi `buatTimeline(naskah, audioDtk)` →
  `{ timeline, narasiDtk }` dan `buatPotongan(naskah, timeline)` → potongan subtitle.
- `./Caption`: komponen subtitle `<Caption t={detik} potongan={potongan} />`.
- `./cerita-bulan/Latar` dan `./cerita-bulan/Adegan`: latar langit malam, bulan, bintang,
  awan, bukit, dan adegan `desa`/`teras`/`penutup`.

Format tetap: **1080x1920, 60 fps**.

## Format naskah.json

```json
{
  "judul": "Judul video",
  "scenes": [
    { "narasi": "Teks narasi scene 1.", "adegan": "langit" },
    { "narasi": "Teks narasi scene 2.", "adegan": "desa", "visual": "rumah kayu, lampu kuning" },
    { "narasi": "Teks narasi penutup.", "adegan": "penutup" }
  ]
}
```

- Tiap scene wajib punya `narasi` yang tidak kosong.
- `adegan` opsional: `langit`, `desa`, `teras`, atau `penutup`. Nilai lain menjadi `langit`.
  Kode video buatan sendiri boleh mengabaikan `adegan` dan memakai urutan scene.
- `visual` opsional: catatan visual untuk pembuat kode.
- `id`, `channel`, `fps`, `format`, dan `voice` diisi otomatis oleh dashboard. Jangan menulis
  `durasi.json`; berkas itu dibuat otomatis dari durasi asli voice-over.
- Alternatif tanpa JSON: di kolom teks dashboard, satu paragraf = satu scene, boleh diawali
  `[langit]`, `[desa]`, `[teras]`, atau `[penutup]`.
- Jika pengguna belum punya naskah, boleh membuat draf dari topik yang mereka berikan.
  Tunjukkan draf dan tunggu persetujuan sebelum menulis kode. Jangan mengarang fakta.
- Jika tidak ada naskah maupun topik, tanyakan dulu sebelum menulis kode.
- Teks `narasi` adalah sumber kebenaran: jangan mengubah kata-kata yang akan diucapkan
  pengguna di voice-over.

## Kontrak kode (dicek oleh dashboard)

Hasilkan `Root.tsx` dan `VideoSaya.tsx` **berdua** (dashboard hanya menyimpan keduanya
bersamaan). Berkas pendukung (mis. `Bohlam3D.tsx`) hanya jika benar-benar perlu. Nama berkas
harus cocok dengan `^[A-Za-z][A-Za-z0-9_-]{0,39}\.tsx?$`, maks. 512 KB, dan di-import dengan path
relatif seperti `./Bohlam3D`. Sebutkan nama setiap berkas tambahan. Berkas yang dikirim akan
menimpa berkas bernama sama di `render-video/src/` (versi lama dicadangkan otomatis), jadi
jangan memakai nama `waktu.ts`, `Caption.tsx`, atau `index.ts`.

`Root.tsx` wajib:

- `export const RemotionRoot` (dicek).
- `import { VideoSaya } from "./VideoSaya"` (dicek).
- `<Composition id="SkillRemotion" ...>` (dicek; perintah render memakai id ini).
- `fps={60}`, `width={1080}`, `height={1920}`.
- `calculateMetadata` membaca `episode/naskah.json` dan `episode/durasi.json` dengan
  `fetch(staticFile(...))`, lalu `durationInFrames = Math.ceil((narasiDtk + EKOR_DTK) * 60)`
  dari `buatTimeline(naskah, audioDtk)`. Jangan mengetik durasi manual.
  `durasi.json` berisi `{ voice, durasi_dtk, fps, durationInFrames }` dan bisa tidak ada.
- Props: `{ naskah, audioDtk: durasi ? durasi.durasi_dtk : null, suara: durasi ? durasi.voice : null }`.
- Diakhiri `export const Root = RemotionRoot;`.

`VideoSaya.tsx` wajib:

- `export const VideoSaya` (dicek) dengan props
  `{ naskah: Naskah; audioDtk: number | null; suara: string | null }`.
- Memutar suara dengan `<Audio src={staticFile("episode/" + suara)} />` hanya jika `suara`
  tidak null (`.wav`, `.mp3`, `.m4a`).
- Memakai `buatTimeline` dan `buatPotongan` dari `./waktu` agar visual dan subtitle sinkron
  dengan narasi.
- Tetap jalan tanpa voice-over (durasi perkiraan, tanpa audio) dan saat `naskah.scenes` kosong.

Pemeriksaan otomatis dashboard (tombol **Periksa kode saja**):

- Peringatan jika memakai `requestAnimationFrame`, `Date.now`, `performance.now`, atau
  `new Date`. Semua animasi harus dari `useCurrentFrame()` dan `fps`.
- Galat jika import relatif tidak ada di `render-video/src/` dan tidak ikut dikirim.
- Galat jika import paket yang tidak ada di `package.json` atau belum terpasang.

Aturan tambahan: untuk angka acak pakai `random("benih")` dari `remotion`, bukan
`Math.random()`, agar setiap frame konsisten.

Contoh kode dasar yang memenuhi kontrak ada di repo ykantor:
`contoh/kode-dasar/Root.tsx` dan `contoh/kode-dasar/VideoSaya.tsx`.

## Adegan 3D (opsional)

Pakai 3D hanya jika diminta; 2D tetap bawaan.

- Gunakan `ThreeCanvas` dari `@remotion/three` dengan `width={1080}` dan `height={1920}`.
- Kirim waktu `t = frame / fps` sebagai prop; jangan membaca jam di dalam komponen 3D.
- Jangan memakai `useFrame` dari `@react-three/fiber` untuk animasi; hitung semuanya dari `t`.
- Jaga geometri dan material tetap sederhana agar render cepat, dan jelaskan perkiraan bebannya.

## Prinsip visual

- Buat visual yang ekspresif: komposisi, tipografi, cahaya, warna, gerak kamera, transisi,
  dan tempo, bukan sekadar bentuk diam dengan subtitle.
- Utamakan SVG, CSS, Canvas, atau visual hasil kode agar proyek tetap portabel.
- Font: pakai font sistem yang umum (mis. `'Segoe UI', 'Helvetica Neue', Arial, sans-serif`)
  agar tampil mirip di Windows, Mac, dan Linux.
- Gambar, font, atau suara eksternal hanya jika jelas membantu; jelaskan sumber dan lisensinya,
  dan bahwa berkas harus diletakkan di `render-video/public/`.
- Buat gaya orisinal; jangan meniru karya film, seniman, atau repo tertentu.
- Subtitle harus terbaca di ponsel: kontras kuat, margin aman, tidak tertutup tombol aplikasi.
- Jangan menambah musik/efek yang menutupi suara kecuali diminta dan berlisensi.

## Alur kerja

1. **Pahami brief:** topik, narasi, bahasa, nada, dan gaya visual. Baca `naskah.json` jika ada.
2. **Rencanakan:** storyboard singkat per scene. Pakai durasi asli dari `durasi.json` jika ada;
   jika tidak, tandai waktu sebagai perkiraan. Jangan mengaku sudah mendengar audio.
3. **Arah visual:** palet, tipografi, komposisi, gerak, transisi.
4. **Tulis kode:** `Root.tsx` dan `VideoSaya.tsx` lengkap sesuai kontrak.
5. **Periksa:** import, id `SkillRemotion`, ekspor, path `staticFile()`, penanganan suara, dan
   logika durasi. Jangan mengaku sudah merender atau melihat hasilnya jika belum.
6. **Iterasi:** saat ada masukan, ubah hanya scene, waktu, atau gaya yang diminta.

## Melanjutkan pekerjaan setelah limit atau pindah akun

Percakapan lama mungkin tidak tersedia untuk AI atau akun baru. Gunakan berkas progres portabel,
bukan mengandalkan riwayat chat:

1. Mulai proyek dengan menyalin `contoh/PROGRES.md` ke folder episode sebagai `PROGRES.md`.
2. Perbarui bagian status, keputusan, berkas, pemeriksaan, dan **Langkah berikutnya** pada akhir
    setiap tahap penting dan sebelum berhenti. Catat fakta saja; bedakan draf dari hasil yang
    sudah disetujui atau diuji.
3. Simpan setiap hasil sebagai berkas terpisah (`naskah.json`, `Root.tsx`, `VideoSaya.tsx`, dan
    berkas pendukung). Jangan hanya mengandalkan kode di riwayat chat. Kerjakan per bagian kecil
    dan selesaikan satu berkas atau scene sebelum pindah ke bagian berikutnya.
4. Jika AI/chat terputus, pindahkan `PROGRES.md` dan semua berkas yang dirujuknya ke chat atau
    akun baru. Lampirkan juga skill ini dan contoh kode dasar bila AI baru belum bisa membaca repo.
5. Minta AI baru membaca berkas dulu dan mengerjakan **Langkah berikutnya** saja. Jangan mengulang
    pertanyaan yang sudah dijawab atau menganggap berkas yang tidak dilampirkan masih tersedia.
6. Setelah melanjutkan, minta AI memperbarui `PROGRES.md` dan mengembalikan berkas hasil terbaru.

Gunakan prompt **Lanjutkan pekerjaan yang terputus** di `PROMPT-AI.md`. Ringkasan progres bukan
pengganti berkas hasil: pastikan kode dan naskah terbaru ikut dipindahkan. Jangan menaruh token,
kata sandi, kunci API, atau data pribadi dalam berkas progres.

## Cara pengguna menjalankan

1. Buka dashboard (`BUKA_KANTOR.bat` di Windows, `./buka-kantor.command` di Mac/Linux).
2. Isi nama episode, unggah `naskah.json` (atau ketik teks), dan voice-over.
3. Unggah `Root.tsx`, `VideoSaya.tsx`, dan berkas pendukung; klik **Periksa kode saja**.
4. Klik **Kirim ke inbox**, pilih episode, lalu **Preview** untuk mengecek di Remotion Studio.
   Jika perlu perbaikan, kirim ulang kode; preview ikut diperbarui.
5. Klik **Render** (bisa dihentikan dengan **Batal**). MP4 tersimpan di
   `render-video/hasil/`.

## Format jawaban

1. Ringkasan singkat arah visual.
2. Storyboard ringkas dengan waktu.
3. Isi lengkap `naskah.json` (jika dibuat), `Root.tsx`, dan `VideoSaya.tsx`, masing-masing
   diberi label nama berkas. Berkas tambahan hanya jika perlu.
4. Pengingat: voice-over `.wav`/`.mp3`/`.m4a`, durasi otomatis.
5. Langkah berikutnya di dashboard: kirim, **Preview**, lalu **Render**.

Jika pengguna hanya meminta konsep atau storyboard, jangan menulis kode sebelum diminta.
