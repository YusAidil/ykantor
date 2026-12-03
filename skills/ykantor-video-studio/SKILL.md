---
name: ykantor-video-studio
description: "Tulis naskah dan kode untuk video baru, atau edit MP4 pengguna dengan motion graphic, efek, dan audio tambahan (rencana JSON atau kode EditSaya.tsx) di ykantor. Hasilnya dirender lokal di laptop pengguna."
---

# ykantor Video Studio

Bantu pengguna membuat video baru atau mengedit MP4 dengan motion graphic, yang dirender **di
laptop mereka sendiri** dengan aplikasi [ykantor](https://github.com/YusAidil/ykantor)
(Remotion + React). Tidak ada AI atau layanan cloud saat render. Sesuaikan dengan proyek yang
sudah ada; jangan membuat proyek baru.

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

Untuk video baru, format tetap **1080x1920, 60 fps**. Edit MP4 menggunakan ukuran dan fps
sumber; dimensi ganjil dapat dikurangi satu piksel agar bisa diencode.

## Mengedit video MP4 yang sudah ada

Jika pengguna ingin mengedit MP4, gunakan alur ini, bukan kontrak `Root.tsx` dan
`VideoSaya.tsx` untuk video baru di bawah. Jangan menyentuh `Root.tsx`/`VideoSaya.tsx` pengguna.
Ada dua mode; keduanya memakai proyek yang sama di menu **Edit video MP4**:

| Mode | Hasil dari AI | Cocok untuk |
| --- | --- | --- |
| **Sederhana (JSON)** | `rencana-edit-video.json` | judul, kartu, angka, zoom tengah, musik/SFX |
| **Bebas (kode)** | `EditSaya.tsx` (+ berkas pendukung) | zoom ke titik, pan, getar, flash/transisi, highlight, caption sesuai naskah, color grade, blur, freeze, potong, ubah ukuran, mix audio |

Pilih mode JSON bila cukup; pilih mode kode bila pengguna meminta efek yang lebih kaya.

### Bahan yang perlu diminta

1. Pengguna menyimpan MP4 di **Edit video MP4**, boleh menambah **audio tambahan** (musik/SFX
   `.mp3`, `.wav`, `.m4a`; nama otomatis huruf kecil, mis. `musik.mp3`), mengisi **naskah /
   transkrip** bila ada, lalu menekan **Salin info untuk AI**. Info berisi durasi, ukuran, fps,
   audio asli, daftar audio tambahan beserta durasinya, kode yang sudah ada, dan naskah.
2. Minta tujuan, gaya visual, bahasa, dan momen penting (detik) yang ingin diberi efek.
3. **Naskah/transkrip pengguna adalah sumber isi.** Pakai kata-katanya apa adanya untuk caption
   dan teks; ikuti waktu yang diberikan. Jika waktu tidak ada, tanyakan atau tandai sebagai
   perkiraan. Jangan mengarang isi, angka, kutipan, atau waktu.
4. Jika kamu dapat memeriksa video yang dibagikan pengguna, gunakan isinya. Jika tidak, jangan
   mengaku sudah melihat atau mendengar video. Mengirim video ke layanan AI terpisah bergantung
   pada pilihan pengguna dan kebijakan privasi layanan tersebut.
5. Hanya pakai nama audio yang tercantum di info. Jika butuh musik/SFX yang belum ada, minta
   pengguna mengunggahnya (dengan lisensi yang sah); jangan mengarang nama berkas.

### Mode sederhana: rencana JSON

Buat satu file `rencana-edit-video.json` berisi JSON valid. Contoh lengkap:
`contoh/rencana-edit-video.json`. Pengguna menyimpannya, lalu memilih
`<proyek> (edit MP4 JSON)` di menu **Render** untuk **Preview** atau **Render**.

```json
{
  "versi": 1,
  "volumeSumber": 0.6,
  "grafis": [
    {
      "mulai": 0.2,
      "selesai": 2,
      "jenis": "judul",
      "teks": "Cerita dimulai",
      "posisi": "atas",
      "warna": "#4DCCFF",
      "animasi": "geser"
    }
  ],
  "zoom": [
    { "mulai": 0, "selesai": 2, "awal": 1, "akhir": 1.08 }
  ],
  "audio": [
    { "file": "musik.mp3", "mulai": 0, "volume": 0.3, "fadeMasuk": 1, "fadeKeluar": 1.5, "ulang": true },
    { "file": "whoosh.mp3", "mulai": 2 }
  ]
}
```

Aturan wajib rencana edit:

- Tingkat teratas hanya `versi` (`1`), `grafis`, serta opsional `zoom`, `audio`, dan
  `volumeSumber`. `grafis` berisi 0-100 objek; rencana tidak boleh kosong sama sekali.
- Setiap grafis wajib memiliki `mulai`, `selesai`, `jenis`, `teks`, `posisi`, `warna`, dan
  `animasi`. Waktu berupa angka dalam detik: `0 <= mulai < selesai <= durasi video`.
- `jenis` adalah `judul`, `kartu`, atau `angka`; `posisi` adalah `atas`, `tengah`, atau
  `bawah`; `animasi` adalah `geser`, `muncul`, atau `zoom`; `warna` berupa `#RRGGBB`.
  `teks` wajib tidak kosong dan maksimal 120 karakter. `subteks` opsional, maksimal 160 karakter.
- Khusus jenis `angka`, tambahkan `nilai` berupa bilangan bulat dari -1000000 sampai 1000000,
  dan boleh menambahkan `satuan` maksimal 16 karakter. Jangan gunakan `nilai` atau `satuan`
  pada jenis lain.
- Grafis pada posisi yang sama tidak boleh bertumpuk waktunya; posisi berbeda boleh bersamaan.
  Hindari menutupi wajah, subtitle, dan informasi penting.
- `zoom` opsional, maksimal 100 objek: `mulai`, `selesai`, `awal`, `akhir` saja. Waktu dalam
  durasi, berurutan tanpa tumpang tindih; `awal`/`akhir` 1 sampai 1.5 (zoom ke tengah).
  Sambungkan nilai antarbagian dan kembalikan ke 1 sebelum jeda agar tidak melompat.
- `volumeSumber` opsional 0-1: volume audio asli video (mis. 0.5 agar musik terdengar).
- `audio` opsional, maksimal 50 objek. Field: `file` (wajib, nama audio yang sudah diunggah),
  `mulai` (wajib, detik di video), `selesai` (opsional, default sampai audio habis/video
  selesai), `potongAwal` (opsional, detik yang dilewati di awal audio, < durasi audio),
  `volume` (0-1, default 1), `fadeMasuk`/`fadeKeluar` (0-10 detik), `ulang` (true untuk musik
  yang diulang sampai `selesai`).
- Jangan menambahkan field lain atau komentar JSON. Mode JSON mempertahankan ukuran dan durasi
  sumber; untuk potong, freeze, ubah ukuran, atau efek lain gunakan mode kode.

### Mode bebas: kode `EditSaya.tsx`

AI menulis komponen React/Remotion yang memutar MP4 pengguna dan menambahkan efek apa pun.
Contoh lengkap (zoom ke titik, getar, flash, highlight, caption dari naskah, color grade, musik
dan SFX): `contoh/edit-kode/EditSaya.tsx`. Pengguna mengunggahnya di kolom **Kode edit bebas**,
lalu memilih `<proyek> (edit MP4 kode)` di menu **Render**.

Kontrak (dashboard hanya memeriksa sebagian; TypeScript perlu diperiksa terpisah, dan Remotion
memeriksa sisanya saat preview/render):

- Berkas utama bernama persis `EditSaya.tsx` dan `export const EditSaya` (atau
  `export function EditSaya`). Berkas pendukung opsional (mis. `Efek.tsx`) cocok dengan
  `^[A-Za-z][A-Za-z0-9_-]{0,39}\.tsx?$`, diimpor sebagai `./Efek`, maksimal 20 berkas, masing-masing
  ≤ 512 KB. Mengunggah `EditSaya.tsx` mengganti seluruh set kode lama, jadi selalu kirim ulang
  berkas pendukung bersamanya.
- Impor hanya dari `react`, `remotion`, paket yang sudah ada (`@remotion/three`, `three`,
  `@react-three/fiber`), `../tipe`, dan berkas pendukung `./...`. Jangan mengimpor modul Node
  (`fs`, `path`, dll.) atau berkas di luar folder kode.
- Props dari `../tipe` (`import type { EditProps } from "../tipe"`):
  `{ nama: string; video: string; info: { durasiDtk, lebar, tinggi, fps, adaAudio }; audio: Record<string, { src: string; durasiDtk: number }> }`.
  Putar video dengan `<OffthreadVideo src={video} />`. Audio tambahan: `audio["musik.mp3"]?.src`;
  selalu cek ada atau tidak sebelum dipakai.
- Helper di `../tipe`: `gerak(detik, mulai, selesai, dari, ke)` (interpolasi halus yang
  dibatasi) dan `antara(detik, mulai, selesai)`.
- Default ukuran, fps, dan durasi hasil mengikuti video sumber jika memenuhi batas di bawah.
  Ekspor `pengaturan: PengaturanEdit` hanya bila ingin mengubahnya atau nilai sumber tidak
  didukung. Impor tipenya dengan `import type { PengaturanEdit } from "../tipe"`. Misalnya,
  untuk mengecilkan sumber 2160x4096 secara proporsional, gunakan
  `export const pengaturan: PengaturanEdit = { lebar: 2024, tinggi: 3840 }`. `durasiDtk` boleh
  berupa angka atau fungsi `(info) => number`;
  jangan menetapkan durasi 12 detik sebagai contoh lalu tanpa sengaja memotong video pengguna.
- Lebar/tinggi hasil harus genap dan minimal 16. Batas tiap sisi adalah yang lebih besar antara
  3840 dan ukuran sisi video sumber: sumber 2160x4096 boleh tetap 2160x4096, dengan batas
  lebar 3840 dan tinggi 4096. FPS hasil harus 1-60 dan durasi hasil 0,1-3600 detik. Jika
  memotong atau freeze, hitung durasi dari bagian yang dipakai.
- Periksa ukuran dan fps sumber dari info proyek sebelum membuat kode. Resolusi sumber yang
  besar dapat membuat render berat; jika pengguna ingin mengecilkan, atur lebar dan tinggi
  secara proporsional dan beri tahu resolusi hasilnya. Misalnya, video 2160x4096 dapat memakai
  `{ lebar: 2024, tinggi: 3840 }`. Jika fps sumber lebih dari 60, tentukan `fps` hasil maksimal
  60 dan beri tahu pengguna.
- Semua animasi dari `useCurrentFrame()` dan `fps` (`detik = frame / fps`). Jangan memakai
  `Date.now`, `requestAnimationFrame`, atau `Math.random()`; pakai `random("benih")` dari
  `remotion` atau fungsi sin/cos dari frame.
- Teknik yang dianjurkan: `transform: scale() translate()` + `transformOrigin` untuk zoom ke
  titik dan pan; getaran deterministik dari `Math.sin(frame * k)`; `filter` CSS untuk blur dan
  color grade; `<Sequence from>` + `<OffthreadVideo trimBefore={frame}>` untuk memotong dan
  menyusun ulang bagian; `<Freeze frame>` untuk freeze-frame; `volume={(f) => ...}` untuk fade
  dan ducking; overlay SVG/CSS untuk panah, lingkaran, dan caption.
- Sesuaikan posisi efek dengan isi video hanya bila pengguna memberi tahu letaknya (mis. "logo
  di kanan atas detik 3"). Jika tidak tahu, buat efek yang aman di tengah dan sebutkan bahwa
  posisinya perlu dicek di Preview.
- Jangan memotong kata dalam naskah/transkrip pengguna; caption memakai teks dan waktu mereka.

### Pemeriksaan wajib sebelum preview dan render MP4

Lakukan pemeriksaan ini untuk **setiap proyek** sebelum memberikan berkas atau menyarankan render:

1. Minta hasil **Salin info untuk AI** terbaru: nama proyek, durasi, ukuran, fps, audio dan
   daftar berkas. Jangan menebak nilai atau memakai info dari proyek lain.
2. Untuk mode kode, hitung ukuran, fps dan durasi **hasil** berdasarkan info dan `pengaturan`;
   periksa batas di atas, termasuk nilai yang dikembalikan fungsi `durasiDtk`. Metadata sumber
   yang dibaca mode kode harus memiliki durasi 0,01-86400 detik dan fps 1-240. Jika nilai sumber
   di luar batas itu, jelaskan bahwa sumber perlu disiapkan ulang; jangan mengarang metadatanya.
   Jika fps sumber di atas 60, gunakan fps hasil maksimal 60 dan beri tahu pengguna. Jika durasi
   sumber di luar batas hasil, tanyakan bagian yang ingin dipakai atau cara menyesuaikannya;
   jangan memotong diam-diam.
3. Periksa nama dan isi lengkap `EditSaya.tsx` serta seluruh berkas pendukung: ekspor bernama
   `EditSaya`, impor yang tersedia, nama yang cocok persis, tidak ada placeholder atau impor
   paket baru. Pakai `video` dari props langsung untuk `<OffthreadVideo>` dan `src` dari map
   `audio`; jangan mengarang path lokal atau membungkus URL tersebut dengan `staticFile()` lagi.
   Mode kode tidak membutuhkan rencana JSON.
4. Gunakan `useVideoConfig().fps` untuk mengubah detik menjadi frame. Pastikan frame dan durasi
   `Sequence`/potongan valid dan tidak melewati media yang dipakai. Periksa nilai hasil `find()`
   atau indeks array sebelum dipakai; jangan menyembunyikan data wajib yang tidak ada. Pastikan
   audio wajib benar-benar ada; beri tahu bila audio opsional tidak tersedia.
5. Untuk mode JSON, periksa seluruh waktu, nama audio dan field terhadap aturan JSON di atas.
   Audio yang dipakai harus sudah tersimpan dalam proyek. Jangan mencampurkan hasil JSON dan kode
   seolah-olah keduanya otomatis digabung.

Jika AI memiliki akses lokal dan pengguna mengizinkan pengujian:

1. Di dashboard, pastikan proyek dan modenya benar, simpan semua berkas, lalu pilih **Preview**.
   Tunggu **Buka preview**, kemudian periksa awal, tengah dan akhir, termasuk audio bila ada.
   Status server "siap" saja belum membuktikan komposisi berhasil dibuka.
2. Setelah preview mode kode disiapkan, periksa TypeScript tanpa mengubah file. Dari folder
   `render-video` di Windows jalankan:

   ```powershell
   node node_modules\typescript\bin\tsc --noEmit --jsx react-jsx --esModuleInterop --target es2020 --module commonjs --lib es2020,dom --skipLibCheck --strict src\editor-kode\index.ts
   ```

   Di macOS/Linux, ganti `\` pada kedua path dengan `/`. Pemeriksaan ini memakai salinan proyek
   aktif yang disiapkan dashboard; jangan menimpa folder aktif milik proyek lain secara manual.
3. Bila memungkinkan, uji render beberapa frame dari proyek yang sama ke nama file baru yang
   belum ada, tanpa menimpa output. Periksa hasil dan ukurannya. Pastikan tidak ada render lain
   yang sedang berjalan dan jangan merender penuh tanpa diminta.
4. Catat pemeriksaan dan hasil yang benar-benar dijalankan. Lolos TypeScript atau render beberapa
   frame tidak menjamin seluruh video akan berhasil; jika AI tidak bisa menjalankan pengujian,
   katakan belum diuji dan minta pengguna mencoba preview.

Jika gagal, minta pesan galat lengkap dan nama/mode proyek sebelum memperbaiki:

- Galat lebar/tinggi: hitung ulang batas dari metadata proyek dan `pengaturan` yang sebenarnya.
  Pesan lama `pengaturan.lebar/tinggi harus bilangan genap 16..3840` dapat berasal dari aplikasi
  atau preview versi lama. Pastikan ykantor yang diperbarui dijalankan dan muat ulang preview;
  bila harus memakai versi lama, pilih ukuran genap maksimal 3840 secara proporsional dan beri
  tahu pengguna tentang perubahan resolusi.
- Galat impor atau berkas tidak ditemukan: cocokkan nama dan unggah ulang `EditSaya.tsx` bersama
  **semua** berkas pendukung. Unggah file utama akan mengganti set kode lama.
- Unggah kode/audio mendapat 404: periksa alamat dashboard dan apakah server yang berjalan berasal
  dari folder ykantor yang sudah diperbarui. Restart server bila perlu setelah render selesai.
  Jangan menghapus proyek atau meminta video diunggah ulang jika sudah tersimpan.
- Preview terbuka tetapi render gagal: periksa log render lengkap, codec/media, file audio, ruang
  disk dan beban laptop; perbaiki penyebab yang terbukti, bukan menebak.

Format jawaban mode kode: ringkasan arah visual, timeline efek (detik), isi lengkap
`EditSaya.tsx` (dan berkas pendukung bila ada) dengan label nama berkas, daftar audio yang
dipakai, lalu langkah: unggah kode → **Preview** → perbaiki bila perlu → **Render**.

## Format naskah.json untuk video baru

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
- Jika pengguna menempelkan naskah sebagai teks biasa saat meminta kode, ubah menjadi
  `naskah.json` (satu paragraf = satu scene) tanpa mengubah kata, tunjukkan, lalu tulis kode
  yang visualnya mengikuti isi tiap scene.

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

## Alur kerja untuk video baru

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

1. Mulai proyek dengan menyalin `contoh/PROGRES.md` ke folder kerja episode atau proyek edit
   sebagai `PROGRES.md`.
2. Perbarui bagian status, keputusan, berkas, pemeriksaan, dan **Langkah berikutnya** pada akhir
    setiap tahap penting dan sebelum berhenti. Catat fakta saja; bedakan draf dari hasil yang
    sudah disetujui atau diuji. Berikan isi `PROGRES.md` lengkap agar pengguna dapat
    menyimpannya; jangan mengklaim file sudah disimpan jika belum benar-benar melakukannya.
3. Simpan setiap hasil sebagai berkas terpisah (`naskah.json`, `Root.tsx`, `VideoSaya.tsx`, dan
    berkas pendukung untuk video baru, atau `rencana-edit-video.json` / `EditSaya.tsx` untuk edit
    MP4, beserta daftar audio tambahan yang dipakai). Jangan
    hanya mengandalkan hasil di riwayat chat. Kerjakan per bagian kecil.
4. Jika AI/chat terputus, pindahkan `PROGRES.md` dan semua berkas yang dirujuknya ke chat atau
    akun baru. Lampirkan juga skill ini dan contoh kode dasar bila AI baru belum bisa membaca repo.
5. Minta AI baru membaca berkas dulu dan mengerjakan **Langkah berikutnya** saja. Jangan mengulang
    pertanyaan yang sudah dijawab atau menganggap berkas yang tidak dilampirkan masih tersedia.
6. Setelah melanjutkan, minta AI memperbarui `PROGRES.md` dan mengembalikan berkas hasil terbaru.

Gunakan prompt bagian **D** di `PROMPT-AI.md`: D1 untuk menyimpan progres di chat lama, D2
untuk melanjutkan di chat baru, dan D3 jika sudah terkena limit sebelum menyimpan progres.
Ringkasan progres bukan pengganti berkas hasil: pastikan kode/naskah atau rencana edit terbaru
ikut dipindahkan. Jangan menaruh token, kata sandi, kunci API, atau data pribadi dalam berkas
progres.

## Cara pengguna menjalankan video baru

1. Buka dashboard (`BUKA_KANTOR.bat` di Windows, `./buka-kantor.command` di Mac/Linux).
2. Isi nama episode, unggah `naskah.json` (atau ketik teks), dan voice-over.
3. Unggah `Root.tsx`, `VideoSaya.tsx`, dan berkas pendukung; klik **Periksa kode saja**.
4. Klik **Kirim ke inbox**, pilih episode, lalu **Preview** untuk mengecek di Remotion Studio.
   Jika perlu perbaikan, kirim ulang kode; preview ikut diperbarui.
5. Klik **Render** (bisa dihentikan dengan **Batal**). MP4 tersimpan di
   `render-video/hasil/`.

## Format jawaban untuk video baru

1. Ringkasan singkat arah visual.
2. Storyboard ringkas dengan waktu.
3. Isi lengkap `naskah.json` (jika dibuat), `Root.tsx`, dan `VideoSaya.tsx`, masing-masing
   diberi label nama berkas. Berkas tambahan hanya jika perlu.
4. Pengingat: voice-over `.wav`/`.mp3`/`.m4a`, durasi otomatis.
5. Langkah berikutnya di dashboard: kirim, **Preview**, lalu **Render**.

Jika pengguna hanya meminta konsep atau storyboard, jangan menulis kode sebelum diminta.
