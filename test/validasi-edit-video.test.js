const test = require("node:test");
const assert = require("node:assert/strict");
const { validasiRencana, infoVideoDariProbe, infoAudioDariProbe, validasiKodeEdit } = require("../kantor/validasi-edit-video");
const contohRencana = require("../contoh/rencana-edit-video.json");

function rencana() {
  return {
    versi: 1,
    grafis: [
      { mulai: 0, selesai: 2, jenis: "judul", teks: "Selamat datang", posisi: "atas", warna: "#a78bfa", animasi: "geser" },
      { mulai: 1, selesai: 4, jenis: "angka", teks: "Pertumbuhan", nilai: 25, satuan: "%", posisi: "bawah", warna: "#4ade80", animasi: "zoom" },
    ],
    zoom: [{ mulai: 0, selesai: 4, awal: 1, akhir: 1.1 }],
  };
}

test("menerima rencana grafis dan zoom yang waktunya sesuai video", () => {
  assert.equal(validasiRencana(rencana(), 4), null);
  assert.equal(validasiRencana(contohRencana, 4.8), null);
});

test("menolak waktu di luar video dan grafis yang bertumpuk di posisi sama", () => {
  const lewat = rencana();
  lewat.grafis[0].selesai = 4.1;
  assert.match(validasiRencana(lewat, 4), /selesai <= 4/);

  const tumpuk = rencana();
  tumpuk.grafis[1].posisi = "atas";
  assert.match(validasiRencana(tumpuk, 4), /bertumpuk/);
});

test("menolak properti rekaan AI, warna tidak valid, dan zoom bertumpuk", () => {
  const asing = rencana();
  asing.grafis[0].efek = "api";
  assert.match(validasiRencana(asing, 4), /field tidak dikenal: efek/);

  const warna = rencana();
  warna.grafis[0].warna = "merah";
  assert.match(validasiRencana(warna, 4), /warna/);

  const tumpuk = rencana();
  tumpuk.zoom.push({ mulai: 3, selesai: 4, awal: 1, akhir: 1.2 });
  assert.match(validasiRencana(tumpuk, 4), /jangan ditumpuk/);

  const tanpaNilai = rencana();
  delete tanpaNilai.grafis[1].nilai;
  assert.match(validasiRencana(tanpaNilai, 4), /nilai harus/);
});

test("membaca ukuran dan frame rate video MP4, termasuk orientasi dan audio", () => {
  const info = infoVideoDariProbe({
    format: { format_name: "mov,mp4,m4a", duration: "12.5" },
    streams: [
      { codec_type: "video", width: 1920, height: 1080, avg_frame_rate: "30000/1001", side_data_list: [{ rotation: -90 }] },
      { codec_type: "audio" },
    ],
  });
  assert.equal(info.lebar, 1080);
  assert.equal(info.tinggi, 1920);
  assert.equal(info.fps, 30000 / 1001);
  assert.equal(info.durasiDtk, 12.5);
  assert.equal(info.adaAudio, true);
});

test("menolak file tanpa video atau frame rate yang dapat dibaca", () => {
  assert.throws(() => infoVideoDariProbe({
    format: { format_name: "mp4", duration: "4" },
    streams: [{ codec_type: "audio" }],
  }), /tidak memiliki video/);
  assert.throws(() => infoVideoDariProbe({
    format: { format_name: "mp4", duration: "4" },
    streams: [{ codec_type: "video", width: 640, height: 360, avg_frame_rate: "0/0", r_frame_rate: "0/0" }],
  }), /frame rate/);
});

test("membaca video tanpa audio, rasio fps cadangan, dan ukuran setelah rotasi", () => {
  const info = infoVideoDariProbe({
    format: { format_name: "mov,mp4", duration: "3" },
    streams: [
      { codec_type: "video", width: 321, height: 241, avg_frame_rate: "0/0", r_frame_rate: "25/1", tags: { rotate: "90" } },
    ],
  });
  assert.deepEqual(info, { durasiDtk: 3, lebar: 240, tinggi: 320, fps: 25, adaAudio: false });
});

test("menerima audio tambahan yang sudah diunggah dan menolak yang belum ada atau di luar batas", () => {
  const tersedia = { "musik.mp3": { durasiDtk: 30 } };
  const r = { versi: 1, grafis: [], volumeSumber: 0.6, audio: [{ file: "musik.mp3", mulai: 0, volume: 0.3, fadeMasuk: 1, ulang: true }] };
  assert.equal(validasiRencana(r, 4, tersedia), null);
  assert.match(validasiRencana(r, 4), /belum diunggah/);

  const potong = structuredClone(r);
  potong.audio[0].potongAwal = 30;
  assert.match(validasiRencana(potong, 4, tersedia), /potongAwal/);

  const keras = structuredClone(r);
  keras.audio[0].volume = 1.5;
  assert.match(validasiRencana(keras, 4, tersedia), /volume/);

  assert.match(validasiRencana({ versi: 1, grafis: [] }, 4), /rencana kosong/);
});

test("membaca durasi audio dan menolak file tanpa audio", () => {
  assert.deepEqual(infoAudioDariProbe({ format: { duration: "12.5" }, streams: [{ codec_type: "audio" }] }), { durasiDtk: 12.5 });
  assert.throws(() => infoAudioDariProbe({ format: { duration: "3" }, streams: [{ codec_type: "video" }] }), /tidak memiliki audio/);
});

test("memeriksa kode edit bebas: ekspor EditSaya, nama berkas, dan impor modul Node", () => {
  const contoh = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "contoh", "edit-kode", "EditSaya.tsx"), "utf8");
  assert.equal(validasiKodeEdit("EditSaya.tsx", contoh), null);
  assert.match(validasiKodeEdit("EditSaya.tsx", "export const Lain = 1;"), /mengekspor komponen EditSaya/);
  assert.match(validasiKodeEdit("../Jahat.tsx", "x"), /nama berkas tidak sah/);
  assert.match(validasiKodeEdit("Efek.tsx", 'import fs from "fs";'), /impor hanya boleh/);
});
