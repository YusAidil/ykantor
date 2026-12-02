// Menyalin satu episode dari inbox ke render-video/public/episode
// supaya bisa dipreview dan dirender. File bawaan di public/ tidak disentuh.
// Pemakaian: node siapkan-episode.js [nama-episode]
const fs = require("fs");
const path = require("path");

const inboxDir = path.join(__dirname, "inbox");
const tujuan = path.join(__dirname, "render-video", "public", "episode");

const daftar = fs.existsSync(inboxDir)
  ? fs.readdirSync(inboxDir).filter((n) => fs.statSync(path.join(inboxDir, n)).isDirectory())
  : [];

let nama = process.argv[2];
if (!nama) {
  nama = daftar.sort().reverse()[0];
  if (nama) console.log(`Tidak ada nama episode, memakai yang terbaru: ${nama}`);
}
if (!nama || !fs.existsSync(path.join(inboxDir, nama))) {
  console.error("Episode tidak ditemukan di folder inbox.");
  process.exit(1);
}

const sumber = path.join(inboxDir, nama);
if (!fs.existsSync(path.join(sumber, "naskah.json"))) {
  console.error(`naskah.json belum ada di ${sumber}`);
  process.exit(1);
}

fs.rmSync(tujuan, { recursive: true, force: true });
fs.mkdirSync(tujuan, { recursive: true });

const naskah = JSON.parse(fs.readFileSync(path.join(sumber, "naskah.json"), "utf8"));
const voice = naskah.voice || "voice.wav";
const salin = ["naskah.json", "durasi.json", voice];

for (const f of salin) {
  const dari = path.join(sumber, f);
  if (fs.existsSync(dari)) {
    fs.copyFileSync(dari, path.join(tujuan, f));
    console.log(`disalin: ${f}`);
  } else {
    console.log(`tidak ada: ${f}`);
  }
}

// Semua .tsx/.ts milik episode (Root, VideoSaya, dan berkas pendukung seperti Bohlam3D) dipasang ke render-video/src.
// File lama dicadangkan dulu ke render-video/cadangan/<waktu>/ bila isinya berbeda.
const srcDir = path.join(__dirname, "render-video", "src");
const cadanganDir = path.join(__dirname, "render-video", "cadangan", new Date().toISOString().replace(/[:.]/g, "-"));
const kodeEpisode = fs.readdirSync(sumber).filter((f) => /^[A-Za-z][\w-]*\.tsx?$/.test(f) && f !== "index.ts");
for (const f of kodeEpisode) {
  const dari = path.join(sumber, f);
  if (!fs.existsSync(dari)) continue;
  const ke = path.join(srcDir, f);
  const baru = fs.readFileSync(dari);
  if (fs.existsSync(ke) && fs.readFileSync(ke).equals(baru)) {
    console.log(`kode sudah sama: ${f}`);
    continue;
  }
  if (fs.existsSync(ke)) {
    fs.mkdirSync(cadanganDir, { recursive: true });
    fs.copyFileSync(ke, path.join(cadanganDir, f));
  }
  fs.writeFileSync(ke, baru);
  console.log(`kode dipasang ke src: ${f}` + (fs.existsSync(path.join(cadanganDir, f)) ? ` (cadangan lama: cadangan/${path.basename(cadanganDir)})` : ""));
}

if (!fs.existsSync(path.join(tujuan, "durasi.json")) || !fs.existsSync(path.join(tujuan, voice))) {
  console.log("");
  console.log("PERINGATAN: voice-over atau durasi.json belum ada.");
  console.log("Video akan memakai timing estimasi dan tanpa suara.");
  console.log("Taruh voice.wav di folder episode, jalankan cek-inbox.bat, lalu ulangi.");
}
console.log(`\nEpisode siap: ${nama}`);
