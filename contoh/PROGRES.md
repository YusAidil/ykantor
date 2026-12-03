# Progres proyek video

> Salin file ini ke folder kerja episode atau proyek edit dan ubah nilainya setiap kali pekerjaan berubah.
> File ini adalah ringkasan portabel untuk melanjutkan pekerjaan di chat, AI, atau akun lain.
> Baru mulai? Lampirkan salinannya bersama skill ke AI dan gunakan **prompt pembuka bagian 0**
> di [PROMPT-AI.md](../PROMPT-AI.md). Tidak harus diisi sendiri.
> Sudah bekerja? Gunakan prompt **D1** untuk memperbarui catatan; jika sudah kena limit,
> gunakan **D3**. Untuk melanjutkan di AI baru, gunakan **D2**.
> Simpan jawaban AI sebagai `PROGRES.md`; template ini tidak terisi otomatis.

## Identitas

- **Nama episode/proyek:** [nama]
- **Judul sementara:** [judul]
- **Terakhir diperbarui:** [YYYY-MM-DD]
- **AI/chat terakhir (opsional):** [nama AI atau akun, jangan tulis email/token]
- **Jenis pekerjaan:** video baru | edit MP4 JSON | edit MP4 kode
- **Status:** belum dimulai | sedang dikerjakan | menunggu pengguna | terhambat | selesai

## Tujuan dan brief

- **Topik/tujuan video:** [isi]
- **Penonton:** [isi]
- **Bahasa dan nada:** [isi]
- **Durasi target:** [isi; tandai perkiraan jika belum ada voice-over]
- **Permintaan khusus:** [isi atau "tidak ada"]

## Keputusan yang sudah disetujui

- **Gaya visual:** [isi]
- **Warna/tipografi/gerak:** [isi]
- **Narasi:** [sudah disetujui / masih draf / belum ada]
- **Batasan penting:** [isi; misalnya jangan ubah kata narasi]
- **Pertanyaan yang sudah dijawab:** [jawaban yang tidak boleh ditanyakan ulang]

## Status berkas

| Berkas | Status | Catatan |
|---|---|---|
| `naskah.json` | belum ada / draf / disetujui | [catatan] |
| `Root.tsx` | belum ada / draf / selesai | [catatan] |
| `VideoSaya.tsx` | belum ada / draf / selesai | [catatan] |
| Berkas pendukung | [nama dan status] | [catatan] |
| Voice-over | belum ada / ada | [nama berkas; jangan masukkan file audio ke dokumen ini] |
| MP4 sumber | belum ada / ada | [nama proyek edit dan nama berkas video] |
| `rencana-edit-video.json` | belum ada / draf / selesai | [lokasi rencana edit MP4 mode JSON] |
| `EditSaya.tsx` (+ pendukung) | belum ada / draf / selesai | [edit MP4 mode kode; revisi ke berapa] |
| Audio tambahan | belum ada / ada | [nama berkas, mis. musik.mp3; jangan masukkan file audio ke dokumen ini] |
| Naskah/transkrip edit | belum ada / ada | [lampirkan terpisah beserta waktunya] |

Simpan dan lampirkan berkas yang disebutkan di tabel secara terpisah. Jangan menyalin seluruh
kode ke dokumen ini; biarkan dokumen ini tetap pendek dan mudah dipindahkan.

## Pekerjaan terakhir

- **Yang baru selesai:** [perubahan konkret]
- **Pemeriksaan yang benar-benar dijalankan:** [mis. TypeScript, Preview; Periksa kode saja untuk video baru]
- **Hasil pemeriksaan:** [lolos/gagal/belum dijalankan + pesan penting]
- **Yang belum selesai atau diketahui bermasalah:** [isi]

## Langkah berikutnya

1. [langkah konkret berikutnya]
2. [langkah setelahnya, jika ada]

## Instruksi untuk AI penerus

Baca skill ykantor dan berkas-berkas yang dilampirkan. Lanjutkan dari **Langkah berikutnya**,
jangan mengulang pekerjaan yang sudah selesai dan jangan mengubah keputusan yang sudah disetujui.
Periksa berkas yang ada sebelum mengedit. Jika ada informasi yang bertentangan atau berkas
penting tidak dilampirkan, jelaskan dulu; jangan menebak atau mengklaim sudah menguji sesuatu
yang belum dijalankan. Setelah membuat perubahan, perbarui dokumen progres ini.

Untuk edit MP4, catat mode (JSON/kode), bagian video, waktu efek, audio yang dipakai, dan revisi
rencana atau kode. Jangan masukkan kata sandi,
token, kunci API, data pribadi, atau rahasia lain ke file progres.
