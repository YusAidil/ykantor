// Mengecek setiap episode di kantorin/inbox: naskah.json, voice.wav, dan durasi audio.
// Menulis durasi.json di folder episode dan memperbarui status.json.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const kantorDir = __dirname;
const inboxDir = path.join(kantorDir, "inbox");
const renderDir = path.join(kantorDir, "render-video");
const statusPath = path.join(kantorDir, "status.json");

function durasiAudio(file) {
  const out = execFileSync(
    "npx",
    ["remotion", "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file],
    { cwd: renderDir, shell: true, encoding: "utf8" }
  );
  const angka = parseFloat(out.trim().split(/\s+/).pop());
  if (Number.isNaN(angka)) throw new Error("durasi tidak terbaca");
  return angka;
}

function cekEpisode(namaFolder) {
  const dir = path.join(inboxDir, namaFolder);
  const hasil = { episode: namaFolder, ok: true, catatan: [] };

  const naskahPath = path.join(dir, "naskah.json");
  if (!fs.existsSync(naskahPath)) {
    hasil.ok = false;
    hasil.catatan.push("naskah.json belum ada");
    return hasil;
  }

  let naskah;
  try {
    naskah = JSON.parse(fs.readFileSync(naskahPath, "utf8"));
  } catch (e) {
    hasil.ok = false;
    hasil.catatan.push("naskah.json tidak valid: " + e.message);
    return hasil;
  }

  const voicePath = path.join(dir, naskah.voice || "voice.wav");
  if (!fs.existsSync(voicePath)) {
    hasil.ok = false;
    hasil.catatan.push("voice.wav belum ada");
    return hasil;
  }

  try {
    const detik = durasiAudio(voicePath);
    const fps = naskah.fps || 60;
    const frame = Math.ceil(detik * fps);
    const durasi = { voice: path.basename(voicePath), durasi_dtk: +detik.toFixed(2), fps, durationInFrames: frame };
    fs.writeFileSync(path.join(dir, "durasi.json"), JSON.stringify(durasi, null, 2) + "\n");
    hasil.catatan.push(`durasi ${detik.toFixed(2)} dtk = ${frame} frame @ ${fps} fps`);
  } catch (e) {
    hasil.ok = false;
    hasil.catatan.push("gagal membaca durasi: " + e.message);
  }
  return hasil;
}

function main() {
  const folder = fs.existsSync(inboxDir)
    ? fs.readdirSync(inboxDir).filter((n) => fs.statSync(path.join(inboxDir, n)).isDirectory())
    : [];

  const hasil = folder.map(cekEpisode);
  for (const h of hasil) {
    console.log(`${h.ok ? "OK    " : "BELUM "} ${h.episode}: ${h.catatan.join("; ")}`);
  }
  if (hasil.length === 0) console.log("inbox kosong");

  let status = {};
  try {
    status = JSON.parse(fs.readFileSync(statusPath, "utf8"));
  } catch {}
  status.agents = status.agents || {};
  const siap = hasil.filter((h) => h.ok).map((h) => h.episode);
  status.diperbarui = new Date().toISOString();
  status.agents.animator = siap.length
    ? { status: "siap", pesan: `siap dikerjakan: ${siap.join(", ")}` }
    : { status: "antre", pesan: "belum ada episode lengkap" };
  fs.writeFileSync(statusPath, JSON.stringify(status, null, 2) + "\n");
}

main();
