# Prompt AI untuk ykantor

Pakai ini jika AI kamu tidak mendukung *skill* (misalnya ChatGPT, Gemini, atau Claude versi
web tanpa skill). Caranya:

1. Buka [`skills/ykantor-video-studio/SKILL.md`](skills/ykantor-video-studio/SKILL.md), salin
   semua isinya, lalu tempel ke chat AI (atau lampirkan berkasnya).
2. Lampirkan juga contoh [`contoh/kode-dasar/Root.tsx`](contoh/kode-dasar/Root.tsx) dan
   [`contoh/kode-dasar/VideoSaya.tsx`](contoh/kode-dasar/VideoSaya.tsx) agar AI melihat pola
   yang benar.
3. Salin salah satu prompt di bawah, ubah bagian dalam `[...]`, lalu kirim.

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

Setelah AI menjawab, simpan setiap blok kode sebagai berkas dengan nama persis
(`naskah.json`, `Root.tsx`, `VideoSaya.tsx`), lalu unggah lewat dashboard.
