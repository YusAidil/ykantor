# Prompt AI untuk ykantor

Pakai prompt siap salin ini di Claude, ChatGPT, Gemini, atau AI lain. Jika AI tidak mendukung
*skill*, lampirkan atau tempel isi skill bersama prompt. Caranya:

1. Buka [`skills/ykantor-video-studio/SKILL.md`](skills/ykantor-video-studio/SKILL.md), salin
   semua isinya, lalu tempel ke chat AI (atau lampirkan berkasnya). Jika skill diperbarui,
   kirim ulang versi terbarunya; AI lain tidak otomatis membaca perubahan di laptopmu.
2. Untuk membuat video baru, lampirkan juga contoh
   [`contoh/kode-dasar/Root.tsx`](contoh/kode-dasar/Root.tsx) dan
   [`contoh/kode-dasar/VideoSaya.tsx`](contoh/kode-dasar/VideoSaya.tsx). Untuk edit MP4,
   lampirkan [`contoh/rencana-edit-video.json`](contoh/rencana-edit-video.json) (mode JSON) atau
   [`contoh/edit-kode/EditSaya.tsx`](contoh/edit-kode/EditSaya.tsx) (mode kode).
3. Untuk pekerjaan yang mungkin dilanjutkan nanti, salin
   [`contoh/PROGRES.md`](contoh/PROGRES.md) ke folder kerja episode atau proyek edit sebagai
   `PROGRES.md`.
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

## D. Simpan progres dan lanjutkan setelah limit atau pindah AI

`PROGRES.md` adalah catatan, bukan penyimpanan otomatis. Contoh
[`contoh/PROGRES.md`](contoh/PROGRES.md) masih kosong: buat salinan untuk setiap proyek dan
isi dengan bantuan AI. Simpan juga kode/naskah sebenarnya sebagai berkas terpisah.

### D1. Minta AI lama mengisi progres

Di chat tempat kamu sedang mengerjakan video, lampirkan salinan `PROGRES.md` yang masih kosong
atau yang sudah pernah diisi. Kalau tidak bisa melampirkan berkas, salin dan tempel isinya.
Lalu kirim prompt ini **sebelum terkena limit**:

```text
Saya ingin menyimpan progres pekerjaan ykantor agar bisa dilanjutkan di chat atau AI lain.
Isi atau perbarui PROGRES.md yang saya lampirkan berdasarkan percakapan dan berkas yang
benar-benar tersedia di chat ini.

Catat jenis pekerjaan dan mode (video baru, edit MP4 JSON, atau edit MP4 kode), tujuan,
keputusan yang sudah disetujui, nama berkas terbaru, pekerjaan yang selesai, pemeriksaan dan
hasilnya, masalah yang tersisa, serta langkah berikutnya. Tandai hal yang belum diketahui atau
belum diuji; jangan mengarang dan jangan mengaku sudah preview/render jika belum dilakukan.

Berikan isi PROGRES.md lengkap agar saya bisa menyimpannya. Sebutkan juga semua berkas hasil
terbaru yang harus saya simpan; berikan isi lengkapnya jika tersedia. Jangan mengarang isi
berkas yang tidak bisa kamu akses. Jangan tulis kata sandi, token, atau data pribadi.
```

Simpan jawaban AI sebagai `PROGRES.md` di folder kerja, bukan menimpa template kosong. Simpan
juga semua file hasil terbaru, misalnya `EditSaya.tsx` **beserta file pendukungnya** untuk edit
kode, atau `naskah.json`, `Root.tsx`, dan `VideoSaya.tsx` untuk video baru. Jika AI tidak bisa
mengakses file terbaru, ambil file tersebut dari hasil unduhanmu atau folder proyek di laptop.
Minta AI memperbarui catatan ini lagi setelah tahap penting.

Jika AI hanya memberi teks dan tidak ada tombol unduh: salin teks `PROGRES.md` ke Notepad,
pilih **File → Save As**, pilih **All Files**, lalu simpan dengan nama `PROGRES.md` (bukan
`PROGRES.md.txt`). Simpan kode dengan nama dan ekstensi yang diberikan AI, misalnya
`EditSaya.tsx`. Di Mac, gunakan TextEdit dalam mode teks biasa.

### D2. Lanjutkan di chat atau AI baru

1. Lampirkan [skill terbaru](skills/ykantor-video-studio/SKILL.md), `PROGRES.md` yang sudah
   diisi, dan semua berkas hasil terbaru yang dibutuhkan. Untuk edit kode, lampirkan
   `EditSaya.tsx`, berkas pendukung, dan naskah/transkrip jika dipakai. Untuk mode JSON,
   lampirkan rencana JSON. Jangan gunakan contoh kode sebagai pengganti kode proyekmu.
2. Jika tidak bisa melampirkan file, tempel isinya di chat dan tulis nama setiap file.
3. Kirim prompt berikut:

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

4. Simpan kembali `PROGRES.md` dan file hasil yang diperbarui. Untuk edit MP4, unggah kode atau
   rencana terbaru ke proyek ykantor dan lakukan preview. Saat mengunggah ulang `EditSaya.tsx`,
   sertakan semua file pendukung karena set kode lama akan diganti.

Opsional di Claude: buka **Proyek → Proyek baru**, beri nama misalnya `Edit video ykantor`,
lalu tambahkan berkas ke proyek atau lampirkan di chat proyek tersebut. File di ykantor dan di
Claude tidak otomatis tersinkron; unggah ulang versi terbaru saat berubah. Jika pindah layanan
atau akun, lampirkan berkasnya lagi.

Video dan audio tidak otomatis dikirim ke AI. Bagikan hanya jika diperlukan, layanan AI dapat
menerimanya, dan kamu setuju dengan kebijakan privasinya.

### D3. Sudah terkena limit sebelum menyimpan progres

Di chat baru, lampirkan skill, template `PROGRES.md`, dan file hasil terakhir yang masih kamu
punya. Kalau chat lama masih bisa dibuka, salin juga bagian percakapan yang relevan. Kirim:

```text
Saya ingin melanjutkan pekerjaan ykantor, tetapi AI sebelumnya sudah terkena limit dan saya
belum menyimpan progres. Saya lampirkan berkas yang masih saya punya.

Isi PROGRES.md berdasarkan berkas dan informasi yang benar-benar saya berikan. Tandai yang
belum diketahui atau belum diuji; jangan menebak isi chat lama atau mengaku sudah preview/render.
Sebutkan berkas atau informasi penting yang masih kurang dan tanyakan hanya jika diperlukan.
Berikan PROGRES.md lengkap agar saya bisa menyimpannya.

Yang terakhir saya ingat: [tulis di sini, atau tulis "saya belum tahu"].
```

Setelah menyimpan `PROGRES.md`, lengkapi berkas yang kurang jika ada, lalu gunakan prompt D2.

## E. Edit video MP4 dengan motion graphic (rencana JSON)

Di ykantor, buka **Edit video MP4**, beri nama proyek, pilih MP4, boleh menambah **audio
tambahan** (musik/SFX `.mp3`, `.wav`, `.m4a`) dan menempelkan **naskah/transkrip**, lalu tekan
**Simpan bahan edit**. Tekan **Salin info untuk AI**: info berisi data video, daftar audio, dan
naskah. Video yang dimasukkan ke ykantor **tidak otomatis dikirim ke AI**; jika layanan AI bisa
membaca video dan kamu setuju dengan kebijakan privasinya, kamu boleh membagikannya.

```text
Ikuti bagian "Mengedit video MP4 yang sudah ada" (mode JSON) di skill ykantor yang saya
lampirkan. Hasilkan satu file rencana-edit-video.json sesuai format dan batas validasinya,
bukan kode React.

Info proyek dari ykantor (termasuk audio dan naskah): [tempel hasil "Salin info untuk AI"].
Momen penting dan waktunya: [mis. detik 3 judul, detik 10 angka 25%].
Musik/SFX: [mis. musik.mp3 pelan di seluruh video, whoosh.mp3 di detik 5; atau tanpa audio].
Gaya visual dan bahasa: [jelaskan gaya, warna, dan bahasa yang diinginkan].

Pakai teks naskah saya apa adanya. Jangan mengaku melihat atau mendengar video bila tidak bisa.
Jangan mengarang fakta, angka, kutipan, waktu, atau nama berkas audio. Jika informasi belum
cukup, tanyakan dulu.
```

Simpan JSON dari AI, masukkan ke proyek yang sama, tekan **Simpan bahan edit**, lalu pilih
`<proyek> (edit MP4 JSON)` di menu **Render** dan gunakan **Preview** sebelum merender. Contoh
format untuk video minimal 4,8 detik:
[`contoh/rencana-edit-video.json`](contoh/rencana-edit-video.json).

Mode JSON menambahkan teks/grafis, zoom ke tengah, serta musik/SFX dan mengatur volume suara
asli. Ukuran dan durasi sumber dipertahankan. Untuk efek yang lebih kaya, pakai bagian F.

## F. Edit video MP4 bebas dengan kode (EditSaya.tsx)

Untuk zoom ke titik tertentu, pan, getar, flash/transisi, highlight, caption yang mengikuti
naskah, color grade, blur, potong, freeze, atau ubah ukuran. Siapkan proyek seperti bagian E,
lalu lampirkan skill dan contoh
[`contoh/edit-kode/EditSaya.tsx`](contoh/edit-kode/EditSaya.tsx).

```text
Ikuti bagian "Mengedit video MP4 yang sudah ada" (mode bebas: kode EditSaya.tsx) di skill
ykantor yang saya lampirkan. Contoh EditSaya.tsx juga saya lampirkan.

Info proyek dari ykantor (termasuk audio dan naskah): [tempel hasil "Salin info untuk AI"].
Naskah/transkrip dengan waktu: [mis. 0:00-0:03 "Halo semuanya", 0:03-0:07 "..."].
Efek yang saya mau: [mis. zoom ke wajah di kiri detik 2, getar + flash saat detik 8,
caption besar kuning di bawah, warna lebih hangat].
Musik/SFX: [mis. musik.mp3 volume 30% sepanjang video, whoosh.mp3 sebelum flash].
Format hasil: [sama dengan sumber / 1080x1920 vertikal].

Buat timeline efek dulu, lalu EditSaya.tsx lengkap (dan berkas pendukung jika perlu) sesuai
kontrak. Caption harus memakai kata dan waktu dari naskah saya, tanpa diubah atau dikarang.
Hanya pakai audio yang tercantum di info. Jangan menambah paket baru atau mengimpor modul Node.
Ikuti pemeriksaan preview/render pada skill, hitung ukuran, fps dan durasi hasil dari info
proyek, dan jelaskan pemeriksaan yang benar-benar sudah dijalankan.
```

Unggah `EditSaya.tsx` (dan berkas pendukungnya) di kolom **Kode edit bebas**, tekan **Simpan
bahan edit**, pilih `<proyek> (edit MP4 kode)` di menu **Render**, lalu **Preview**. Jika ada
galat atau efek kurang pas, kirim pesan galat/catatan ke AI dengan prompt bagian C, unggah ulang
kodenya, lalu preview lagi sebelum **Render**. Render yang salah bisa dihentikan dengan **Batal**.

> **Penting:** kode edit dijalankan di laptopmu saat preview/render. Pakai hanya kode dari AI
> atau orang yang kamu percaya dan baca dulu isinya.