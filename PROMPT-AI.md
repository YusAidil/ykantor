# Prompt AI untuk ykantor

Pakai ini jika AI kamu tidak mendukung *skill* (misalnya ChatGPT, Gemini, atau Claude versi
web tanpa skill). Caranya:

1. Buka [`skills/ykantor-video-studio/SKILL.md`](skills/ykantor-video-studio/SKILL.md), salin
   semua isinya, lalu tempel ke chat AI (atau lampirkan berkasnya).
2. Lampirkan juga contoh [`contoh/kode-dasar/Root.tsx`](contoh/kode-dasar/Root.tsx) dan
   [`contoh/kode-dasar/VideoSaya.tsx`](contoh/kode-dasar/VideoSaya.tsx) agar AI melihat pola
   yang benar.
3. Untuk pekerjaan yang mungkin dilanjutkan nanti, salin
   [`contoh/PROGRES.md`](contoh/PROGRES.md) ke folder episode sebagai `PROGRES.md`.
4. Salin salah satu prompt di bawah, ubah bagian dalam `[...]`, lalu kirim.

## A. Buat naskah dari topik

```text
Ikuti aturan ykantor Video Studio yang saya lampirkan.
Buatkan naskah.json untuk video vertikal tentang: [topik].
Bahasa: [Indonesia]. Nada: [santai / serius / lucu]. Panjang: sekitar [45] detik
(kira-kira [6] scene). Jangan mengarang fakta. Tunjukkan drafnya dulu, jangan tulis kode.
```

## B. Buat kode video dari naskah

```text
Ikuti aturan ykantor Video Studio yang saya lampirkan.
Ini naskah.json saya:
[tempel isi naskah.json]

Gaya visual yang saya mau: [mis. kertas origami, neon malam, papan tulis, minimalis].
Buatkan storyboard singkat, lalu Root.tsx dan VideoSaya.tsx lengkap sesuai kontrak
(id "SkillRemotion", 1080x1920, 60 fps, durasi dari durasi.json, suara dari episode/).
Jangan menambah paket baru.
```

## C. Perbaiki kode yang gagal

```text
Ikuti aturan ykantor Video Studio yang saya lampirkan.
Render/pemeriksaan di dashboard ykantor gagal dengan pesan ini:
[tempel pesan galat dari panel Render atau "Periksa kode saja"]

Ini kodenya:
[tempel Root.tsx dan VideoSaya.tsx]

Perbaiki seperlunya saja, lalu berikan berkas lengkap yang sudah diperbaiki.
```

## D. Lanjutkan pekerjaan yang terputus atau pindah AI/akun

Lampirkan `SKILL.md`, `PROGRES.md`, dan semua berkas yang sudah dibuat (mis. `naskah.json`,
`Root.tsx`, `VideoSaya.tsx`, serta berkas pendukung). Jangan hanya mengirim ringkasan progres:
AI penerus membutuhkan berkas sebenarnya untuk memeriksa dan melanjutkan kode.

```text
Saya melanjutkan pekerjaan ykantor dari AI/chat atau akun lain karena pekerjaan sebelumnya
terhenti atau terkena limit. Ikuti skill ykantor yang saya lampirkan.

Baca PROGRES.md dan semua berkas yang saya lampirkan sebelum menjawab. Mulai dari bagian
"Langkah berikutnya". Jangan mengulang pekerjaan yang sudah selesai, jangan mengubah keputusan
yang sudah disetujui, dan jangan mengarang isi berkas yang tidak saya lampirkan.

Kerjakan langkah berikutnya saja. Setelah selesai, perbarui PROGRES.md: status, pekerjaan
terakhir, pemeriksaan yang benar-benar dijalankan beserta hasilnya, masalah yang tersisa,
daftar berkas terbaru, dan langkah berikutnya. Kembalikan PROGRES.md dan setiap berkas yang
berubah dengan nama lengkapnya. Jangan mengaku menguji atau merender jika belum dilakukan.
```

### Cara pindah dengan aman

1. Simpan hasil terbaru ke file, lalu perbarui `PROGRES.md` sebelum berhenti.
2. Di AI/akun baru, lampirkan skill, `PROGRES.md`, dan seluruh file yang tercantum di dalamnya.
3. Salin prompt bagian D. Setelah selesai, unduh/simpan semua file hasil terbaru dan ganti
   salinan lama di folder episode.

Setelah AI menjawab, simpan setiap blok kode sebagai berkas dengan nama persis
(`naskah.json`, `Root.tsx`, `VideoSaya.tsx`, dan `PROGRES.md`), lalu unggah bahan video lewat
dashboard. `PROGRES.md` adalah catatan kerja; simpan di folder episode, tidak perlu diunggah
ke dashboard.
