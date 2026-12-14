# YKANTOR V2.4

Panduan pengguna utama: [`MULAI-DI-SINI.md`](MULAI-DI-SINI.md). Di Windows, jalankan `PASANG_PAKET.bat` sekali lalu `BUKA_YKANTOR_V2.bat`; di Mac/Linux gunakan `buka-kantor.command`.
Dashboard berjalan di `http://127.0.0.1:4324` dan preview memakai port 4321. Jika port dipakai proses lain, atur `KANTOR_PORT` atau `PREVIEW_PORT` sebelum menjalankan.

## Memulai dari Menu Studio

Pilih **Buat Video** untuk mengikuti lima langkah.

1. **Video**. Unggah MP4 atau lanjutkan proyek. Sumber tidak ditimpa.
2. **Naskah**. Buat transkrip otomatis jika ada audio, koreksi, tulis manual, atau lewati.
3. **Tema**. Pilih tema yang tersedia atau lanjut tanpa tema.
4. **Paket AI**. Salin perintah dinamis dan unduh paket ringan (default) atau lengkap.
5. **Hasil AI**. Unggah `EditSaya.tsx`, simpan, preview, render, lalu lihat **Proyek Saya → Hasil render**.

**Tema** membuka galeri lengkap. Gunakan bintang untuk favorit di browser ini. Pilih proyek, lalu Atur & terapkan. Reset mengembalikan nilai bawaan di formulir. Simpan sebagai tema baru membuat salinan. Terapkan Tema membuat versi proyek dan mempertahankan kode yang ada. Gunakan Pustaka aset untuk menghubungkan media tema lain sebelum memilihnya di pengaturan tema. Lepas tema mempertahankan aset dan mixer tersimpan. Arsip menyembunyikan tema dari koleksi aktif tanpa menghapusnya.

**Proyek Saya** membuka video yang sudah disimpan, hasil edit dan riwayat. **Pengaturan Lanjutan** menampung editor lengkap, aset, mixer, transkrip, paket, panduan area aman, riwayat, render dan episode.

Tema visual bekerja pada kode yang menggunakan helper tema. JSON v1 dan TSX lama tetap dapat dipakai. Untuk mencoba tampilan Studio Default, terapkan tema pada proyek uji lalu unggah [contoh kode](contoh/tema/EditSaya.tsx). Baca [format ZIP](contoh/tema/FORMAT.md) untuk membuat tema baru.

## V2.3 · Mixer Audio

Gunakan launcher V2 dari klon. Buka **Menu Studio → Pengaturan Lanjutan → Mixer Audio**. Untuk analisis dan durasi aset, siapkan FFmpeg dan FFprobe di PATH atau atur YKANTOR_FFMPEG dan YKANTOR_FFPROBE ke masing-masing program. Pengujian menggunakan Node 22, Remotion 4.0.541 dan FFmpeg N-128251.

### Mencoba campuran

1. Buat proyek MP4 uji dengan suara, minimal tiga detik. Untuk JSON v1, simpan rencana seperti `{"versi":1,"grafis":[]}`. Untuk contoh kode, impor **contoh/mixer/Nada.zip** lewat pengelola aset, pasang **musik** dan **efek** pada proyek itu, lalu unggah **contoh/mixer/EditSaya.tsx**. Paket berisi dua nada sinus uji. Kode juga membunyikan klik Base64 pada detik pertama. Mulai dengan volume dengar rendah.
2. Pilih proyek, mode dan periksa revisinya. JSON dan kode mempunyai pengaturan terpisah. Dengarkan bahan satu per satu, lalu tambahkan hanya klip yang diperlukan. Periksa kategori, mulai, akhir, offset, ulang, volume dan fade. Waktu dalam detik output. Offset dihitung dari awal file audio. Fade yang melebihi durasi diperkecil proporsional.
3. Atur **Sumber / Narasi**, **Musik**, **SFX** dan **Master**. Nilai 100% mengalikan volume asli dengan 1. Narasi terpisah berbagi kanal dengan audio kamera yang aktif. Mixer tidak memisahkan suara yang sudah menyatu. Mute mengalahkan solo. Beberapa kanal dapat disolo bersama. Solo master memperdengarkan gabungan. Solo hanya untuk audisi.
4. Pilih **Dengarkan** lalu tekan Play di Remotion. Jika tab diblokir, gunakan tautan Buka preview. Tekan Dengarkan lagi setelah mengubah nilai. Gunakan **Bandingkan asli** untuk mendengar rencana dasar tanpa perubahan mixer, lalu **Kembali ke mix**. Penggeseran slider tidak menyimpan versi. **Batalkan perubahan** memuat ulang versi tersimpan dan menghentikan audisi.
5. Konfirmasi **Simpan sebagai versi**. Mute tersimpan, solo dibuang. Gunakan **Preview & Render** dengan mode yang sama. Setelah selesai buka lagi mixer dan pilih **Analisis audio**. FFmpeg membaca paling lama 10 detik pertama dari render terakhir yang cocok dengan proyek, mode dan revisi pada sesi server ini. Setelah restart, render lagi untuk analisis. Nilai yang terukur adalah sample peak dBFS. Peringatan mulai −1 dBFS. Bagian lain dan true peak dapat lebih tinggi.
6. Pratinjau versi A lewat riwayat tidak menimpa B. Pulihkan A untuk membuat versi C. Periksa kembali klip setelah mengubah daftar audio JSON atau aset. File mixer.json versi 1 berada di folder proyek, terpisah dari rencana JSON. Export Paket AI membawa konfigurasi, status dukungan, dokumentasi, helper dan contoh. Pilih media hanya jika dibutuhkan.

| Preset | Sumber | Musik | SFX |
| --- | ---: | ---: | ---: |
| Netral | 100 | 100 | 100 |
| Talking Head | 100 | 18 | 35 |
| Tutorial | 100 | 12 | 25 |
| Cinematic | 100 | 35 | 45 |

Proyek lama mulai netral dengan master 100% dan ducking mati. Preset adalah titik awal. Tingkat kenyaringan bergantung pada rekaman.

### Ducking dan kode

Aktifkan **Segmen transkrip** untuk menurunkan musik saat bicara. Awalnya reduksi 10 dB (×0,316), turun 100 ms, tahan 180 ms dan pulih 350 ms. Jeda pendek digabung. Hanya musik yang mengikuti kurva ini. Transkrip lama tanpa identitas sumber perlu diperiksa dan disimpan ulang. Jika sumber berubah, koreksi atau buat transkrip baru. Gunakan interval manual untuk potongan dan perubahan kecepatan. Slider tidak menjalankan Whisper.

TSX lama tetap berjalan dengan dukungan terbatas. Ikuti contoh di folder mixer. Deklarasikan `export const mixerV1 = "linear"` hanya untuk waktu video yang sama dengan waktu output, atau gunakan `"output"` bila ada cut atau speed. Daftarkan trek dalam `export const mixerTracks = "aset:musik,aset:efek,base64:klik"`. Untuk audio unggahan gunakan `file:nama.wav`. Hubungkan setiap trek sekali dengan `mixer?.gain("musik", volumeAsli, muted) ?? volumeAsli`. Tetap gunakan properti muted dan info.adaAudio. Mixer mempercayai deklarasi pembuat kode. Trek yang tidak memanggil helper tidak ikut diatur. Jika durasi dihitung fungsi TSX, periksa sendiri batas akhir klip terhadap durasi output. Episode memakai alur lama.

## Menu Studio

- **Export Paket AI** membuat ZIP satu proyek. Pilih Video sumber atau Audio sumber, voice-over, dan aset audio untuk memasukkan media. FFmpeg menyalin trek audio dari MP4 ke MKA tanpa encoding ulang jika opsi audio dipilih. Paket standar berisi metadata, dokumen, template, kode proyek yang tersedia, serta naskah atau transkrip yang tersedia. Salin teks dari form edit bila nama proyek cocok dan teks itu ingin disertakan. File konfigurasi kredensial dikecualikan dan pola kredensial umum disamarkan. Periksa kode dan media sebelum membagikan ZIP karena format rahasia kustom tidak selalu dapat dikenali.
- **Safe Zone Preview** menyediakan preset perkiraan untuk TikTok, Instagram Reels, dan YouTube Shorts. Pilih preset, atur margin jika perlu, aktifkan panduan, lalu klik Terapkan. Buka preview dari menu Render. Garis panduan mengikuti dimensi output dan tidak masuk ke hasil render.
- **Auto Transcript** mengenali audio dari MP4 sumber atau voice-over episode. Periksa dan koreksi segmen hasil, lalu simpan. Perubahan isi atau rentang segmen melepaskan timestamp kata lama untuk segmen tersebut. Unduh TXT, SRT, atau JSON setelah menyimpan. Timestamp mengacu pada sumber, sehingga potongan dan perubahan kecepatan pada EditSaya.tsx perlu dipetakan saat menggunakan timestamp pada output akhir.

## Menyiapkan transkripsi lokal

1. Sediakan FFmpeg pada PATH atau set `YKANTOR_FFMPEG` ke path executable.
2. Ambil binary dari [rilis whisper.cpp](https://github.com/ggml-org/whisper.cpp/releases). Pada Windows x64, build CPU v1.8.4 dapat diletakkan di `.ykantor-models/whisper/Release/` bersama DLL-nya. Untuk lokasi lain, isi `YKANTOR_WHISPER` dengan path `whisper-cli`. Pada macOS/Linux, binary juga dapat disediakan lewat PATH.
3. Unduh [model Tiny multibahasa](https://huggingface.co/ggerganov/whisper.cpp/blob/main/ggml-tiny.bin) dan letakkan di `.ykantor-models/ggml-tiny.bin`. Model Base dan Small opsional menggunakan nama `ggml-base.bin` dan `ggml-small.bin`. Gunakan `YKANTOR_WHISPER_MODELS` untuk menunjuk direktori lain. Aplikasi tidak mengunduh binary atau model.
4. Pilih Indonesia dan Tiny untuk penggunaan awal. Transkripsi berjalan di CPU, dibatasi maksimal empat thread Whisper dan satu proses transkripsi pada satu waktu.

Jalankan tes dengan `node --test` dari akar clone.

## V2.2 · Pustaka aset dan riwayat MP4

Buka `BUKA_YKANTOR_V2.bat` lalu `http://127.0.0.1:4324`. Preview memakai 4321. Importir memerlukan Python 3.9+ dengan launcher py -3 di Windows atau python3 di macOS/Linux. Pemrosesan ZIP memakai pustaka standar Python. Semua data disimpan lokal.

### Mencoba tema Senja

1. Simpan satu MP4 melalui Menu Studio → Pengaturan Lanjutan → Edit MP4 & salin info.
2. Buka Pustaka aset, pilih MP4 tersebut, pilih [Senja.zip](contoh/aset/Senja.zip) lalu Periksa dan Impor. Daftar media menampilkan kredit, ukuran dan pemakai. Untuk unggah manual pilih beberapa berkas sekaligus. ZIP lama tanpa manifest bisa diimpor sebagai media saja setelah meninjau daftar yang dilewati.
3. Pasang logo dan nada pada proyek. Unggah [EditSaya.tsx](contoh/aset/EditSaya.tsx) melalui form edit, lalu pilih mode kode pada Preview & Render. Untuk memakai aset di proyek lain, pilih proyek tujuan di Pustaka aset lalu Pasang. Lepas hanya mengubah pilihan proyek. ID yang sama harus dilepas sebelum memasang sumber berbeda.
4. Arsipkan tema untuk menyembunyikan media bebas. Aktifkan kembali untuk memasangnya lagi. Hapus permanen hanya tersedia sesudah arsip serta pemeriksaan proyek dan riwayat. Tema dengan media yang dipakai bersama bisa tetap terkunci.
5. Lewat Auto Transcript, tinjau dan simpan teks. Export Paket AI menyertakan aset-terpilih.json, ASET.md, contoh kode, revisi MP4 dan transkrip tersimpan. Paket ringan berisi referensi. Untuk paket media mandiri pilih ketiga opsi media. Kode tetap memerlukan lingkungan ykantor dan pemasangan media sesuai ID. Paket ini untuk serah terima AI, tanpa impor proyek otomatis.

### Format tema

theme.json di akar ZIP memakai schema bernilai 1. Contoh lengkap ada di Senja.zip. Setiap aset memiliki id yang unik, lokasi relatif, tipe audio/gambar/font, tag, lisensi dan kredit. Gunakan id berisi huruf, angka, tanda hubung atau garis bawah. Naikkan versi saat mengganti isi. Gaya disimpan untuk panduan AI. Contoh suara sinus dan gambar lingkaran dibuat untuk paket ini dengan lisensi CC0.

```json
{
  "schema": 1,
  "id": "senja",
  "nama": "Senja",
  "versi": "1",
  "gaya": {"aksen": "#fb8250"},
  "aset": [
    {"id":"logo","lokasi":"logo.svg","tipe":"gambar","tag":["contoh"],"lisensi":"CC0","kredit":"YKANTOR"},
    {"id":"nada","lokasi":"nada.wav","tipe":"audio","tag":["contoh"],"lisensi":"CC0","kredit":"YKANTOR"}
  ]
}
```

Batas impor 200 entri, 64 MiB setelah ekstraksi, manifest 256 KiB. Format yang dikenali meliputi WAV, MP3, PNG, JPEG, SVG bentuk dasar, TTF, OTF, WOFF dan WOFF2. Importir memeriksa struktur dasar dan membatasi elemen SVG. Kecocokan codec atau font dengan browser perlu diperiksa di preview. URL lokal tersedia dalam properti opsional EditProps.aset dengan kunci ID. Saat aset hilang, impor ulang versi tema yang sama.

### Revisi dan pemulihan

Riwayat versi mencakup proyek edit MP4 kode dan JSON v1. Snapshot awal dibuat sebelum perubahan melalui aplikasi. Setiap simpan form membentuk satu revisi. Penyimpanan transkrip dan perubahan pilihan aset membuat revisi tersendiri. Preview lama memakai salinan sementara. Pulihkan membuat revisi baru. Beri label versi melalui tombol Label. Episode tetap memakai alur lama. Render menutup preview aktif untuk menghindari pemakaian bersama aktif.json. Ekspor perlu diulang bila revisi berubah sebelum unduhan.

Simpan folder .ykantor-v22 bersama render-video/public/aset-v22 dan render-video/public/video-edit saat memindahkan clone. File media riwayat menggunakan SHA-256 dan dibagikan antarversi. Penyiapan salinan kerja bisa membutuhkan ruang sebesar proyek. Hindari menjalankan dua server pada clone yang sama.

### Kembali ke sumber sebelum V2.2

Cadangan sumber ada di .ykantor-v2-test/backup-20261212-203613 di akar clone. Hentikan server clone dan simpan perubahan yang dibuat sesudahnya. Salin isi cadangan kembali ke akar clone dengan struktur relatif yang sama untuk mengembalikan file lama. Modul tambahan bisa dipindahkan ke lokasi terpisah. Biarkan data proyek, model, media dan riwayat di tempatnya. Cadangan ini memuat sumber termasuk file lokal yang belum dilacak Git. Data proyek pengguna tetap berada di folder kerja.

### Pengujian lokal

Jalankan node --test test/*.test.js. Tes awal 17 lulus. Tiga tes V2.2 mencakup pemulihan audio, pengulangan impor, arsip, ZIP lama, traversal dan SVG aktif. Uji browser terpisah memakai Chrome desktop dan ukuran 390 × 720. Bukti lokal di .ykantor-v2-test mencakup ui1280.png, ui390.png, frame22.png, exporttrue.zip dan exportfalse.zip. Sampel MP4 dua detik menggunakan video senyap dan nada katalog. FFmpeg mengukur puncak audio −14,2 dB. Uji tambahan mencakup preview MP4 kode, JSON, Base64 dan episode, Whisper Tiny bahasa Indonesia, A → B → C, restart dan pembatalan unggahan.

## Verifikasi V2.3 dan pemulihan

Pengujian 12 Desember 2026 memakai salinan terpisah di `.ykantor-v2-test/lab23`, dengan port 4350 dan 4351. Jalankan `node --test test/*.test.js` dari akar klon. Tes awal 20 lulus, sesudah perubahan 26 lulus. Pemeriksaan tipe ketat pada empat entry point aktif lulus. Pemeriksaan seluruh folder render-video masih menemukan impor yang tidak valid pada salinan cadangan dan berkas proyek lama di public.

Bukti lokal mencakup measure.log, mixer390.png, mixer1280.png, mixfalse.zip, mixtrue.zip dan render-video/hasil di lab23. Untuk sinyal 440/660/880 Hz, FFmpeg mendekode AAC ke mono 16 kHz. Amplitudo tiap nada diukur pada jendela 125 ms mulai 0,25, 1,25 dan 2,50 detik. Toleransi pengali 50% adalah −6,02 ±0,30 dB karena kompresi dan kebocoran spektrum. Angka ini berbeda dari pengukuran puncak seluruh campuran.

| Pemeriksaan | Hasil terukur |
| --- | --- |
| JSON tanpa pengaturan dan netral tersimpan | Ketiga nada sama sampai dua desimal pada tiga jendela |
| Sumber 50% | −18,07 menjadi −24,12 dB |
| Duck saat 1,25 detik | Musik −18,28 menjadi −28,19 dB, SFX tetap −18,28. Musik kembali −18,28 pada 2,50 detik |
| Studio saat bicara | Pengali sumber 0,5, musik 0,31623 dan SFX 1. Bandingkan asli mengembalikan ketiganya ke 1 |
| TSX master 50% | Sumber −24,10 dibanding −18,06 dB saat master 100%. Musik 50% pada master 100% terukur −24,31 dB |
| SFX 50% dan klip berulang dari file sama | −24,29 dB, lalu −30,31 dB pada klip kedua dengan volume klip 0,5 |
| Sinkronisasi 25 fps | SFX pertama frame 25–49. Judul dari transparan terlihat frame 26–49. SFX kedua frame 60–74 |
| Safe Zone aktif | 75 frame uji hitam tetap bernilai piksel 0. JSON 25 fps dan kode 30 fps berdurasi 3 detik pada 320 × 240 |
| Bahasa Indonesia | Whisper Tiny lokal selesai. Nama YKANTOR perlu koreksi. Narasi terdengar di atas nada berulang dengan fade pada MP4 8 detik 24 fps. Sample peak −4,65 dBFS |

Chrome desktop 1280 × 720 dan simulasi 390 × 720 diuji untuk panel, keyboard, konfirmasi batal dan perbandingan. Preview kompatibilitas meliputi Senja pada MP4 senyap, Base64 lama, JSON dan episode. Pemeriksaan lain mencakup riwayat A/B/C, muat ulang setelah restart lab, aset arsip, konflik simpan, ZIP ringan dan lengkap serta meter. Sampel proses server Node saja mencatat 79,6 MiB memori aktif, puncak 112,6 MiB dan waktu CPU kumulatif 1,08 detik. Chrome, FFmpeg dan proses render terpisah.

### Kembali ke V2.2

Cadangan sumber sebelum V2.3 dengan SHA-256 terverifikasi ada di `.ykantor-v2-test/backup23-20261212-231809`. Hentikan launcher klon dan simpan salinan pekerjaan terbaru termasuk data proyek dan riwayat. Pulihkan hanya file berikut dari cadangan ke jalur relatif yang sama di klon.

- .gitignore dan YKANTOR-V2.md
- kantor/moka-studio.js, project-v2.js, server.js, studio-v2.css dan versi.js di folder kantor
- render-video/src/editor-kode/root.tsx dan tipe.ts
- render-video/src/editor-video/root.tsx dan video.tsx

Pisahkan modul baru kantor/mixer.js, kantor/panel-mixer.js, render-video/src/MixTracks.tsx, render-video/src/mixer.ts, test/mixer-v23.test.js serta contoh/mixer. Jangan menimpa media, model, proyek maupun riwayat. V2.2 tidak mengelola mixer.json. Gunakan versi TSX yang kompatibel dengan V2.2 sebelum melanjutkan pengeditan di sana. Jalankan ulang launcher klon.
