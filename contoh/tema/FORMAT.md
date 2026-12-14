# Membuat tema video untuk YKANTOR V2.4

Buka Studio-Default.zip sebagai contoh. Taruh theme.json langsung di akar ZIP. Gunakan UTF-8. Versi baru memakai schema 2. ZIP schema 1 dan ZIP media lama tetap dapat diimpor.

```json
{
  "schema": 2,
  "id": "studio-default",
  "nama": "Studio Default",
  "versi": "1.0",
  "deskripsi": "Video penjelasan dengan bingkai ungu.",
  "kategori": "Tutorial",
  "gaya": {
    "utama": "#292441", "sekunder": "#ffffff", "aksen": "#ffb35c",
    "font": "Arial", "ukuran": 54, "background": "studio-orbit",
    "subtitle": "Kotak", "animasi": 65, "transisi": "Geser",
    "sfx": "studio-ping", "preset": "Tutorial"
  },
  "aset": [
    {"id":"studio-orbit","lokasi":"assets/backgrounds/orbit.png","lisensi":"CC0-1.0"},
    {"id":"studio-ping","lokasi":"assets/sfx/ping.wav","lisensi":"CC0-1.0"}
  ]
}
```

## Isi ZIP

- SKILL.md menjelaskan cara mengedit. PROMPT.txt berisi permintaan utama untuk AI. Gunakan rules/ untuk .md, .txt dan .json. Gunakan components/ untuk .ts, .tsx, .md dan .json. Nama sederhana tanpa spasi memudahkan impor.
- template/EditSaya.tsx memuat contoh yang dapat ditinjau dan diunggah sendiri. Dokumen dan komponen tidak dijalankan saat impor. Gunakan hanya kode dari sumber tepercaya.
- preview/ menerima JPG, PNG dan MP4. Untuk galeri, sertakan satu gambar dan satu video pendek. Gunakan MP4 H.264 agar mudah diputar.
- Daftarkan setiap media pada aset. Gunakan assets/fonts/ untuk TTF, OTF, WOFF atau WOFF2, assets/backgrounds/, assets/icons/ dan assets/illustrations/ untuk PNG, JPEG atau SVG sederhana, serta assets/sfx/ dan assets/music/ untuk WAV atau MP3. Tanpa subfolder tambahan. Isi lisensi, kredit dan tag sesuai sumber.
- ID aset dan tema berisi maksimal 64 huruf Latin, angka, tanda minus atau garis bawah dengan awal huruf atau angka. Bedakan ID aset dari tema lain, misalnya dengan awalan nama tema. Nomor versi boleh mengandung titik. Naikkan versi bila isi berubah.
- Batas sesudah ekstraksi 64 MiB dan 200 entri, manifest 256 KiB, dokumen teks 512 KiB per berkas. Jalur keluar folder, nama ganda, tautan simbolis, ZIP terenkripsi dan format asing ditolak pada schema 2. Pemeriksaan format tidak menjamin keamanan kode. Jangan menyertakan kredensial.

## Pilihan gaya dan cara menghubungkan kode

Gunakan warna #RRGGBB. Font dapat berupa Arial, Georgia, Verdana, Courier New, Tahoma atau ID font tema. Ukuran 10–220. Background dan sfx berisi ID gambar dan audio, atau string kosong. Subtitle menerima Kotak, Polos atau Garis. Animasi 0–100. Transisi Geser, Pudar atau Tanpa. Preset Pertahankan, Tutorial, Talking Head, Cinematic atau Netral.

Ikuti contoh EditSaya.tsx di folder ini. Impor ambilTema dan tipe EditProps dari ../tipe. Ekspor const temaV1 = "aktif". Panggil ambilTema(props) untuk mendapatkan gaya aktif dan URL latar, efek serta fontUrl. ID lain tersedia melalui props.aset. Hubungkan volume tiap trek satu kali melalui props.mixer?.gain. Gunakan mixerTracks = "tema:sfx" untuk efek yang mengikuti pilihan pengguna. Gunakan mixerV1 = "linear" hanya bila waktu sumber sama dengan waktu output. Untuk potongan atau perubahan kecepatan gunakan "output".

Saat mengirim paket ke AI, minta satu EditSaya.tsx lengkap yang mengikuti waktu transkrip. Bagian tema/ memuat konfigurasi proyek, contoh, petunjuk serta dokumen tema yang tersedia. Media hanya ada di paket lengkap. Jangan membuat kode bergantung pada jalur komputer lokal.

## Lisensi contoh

Gambar orbit dan nada ping dibuat khusus untuk contoh dan tersedia sebagai CC0-1.0. Arial memakai font sistem. ZIP tidak mendistribusikan berkas font Arial. Video galeri menampilkan animasi sampul. Hasil video proyek mengikuti kode yang diunggah.
