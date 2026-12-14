const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const { aiPrompt, buildAiPrompt, packageEntries } = require("../kantor/project-v2");

test("Perintah AI mengikuti proyek, tema, aset, transkrip, dan pilihan paket", () => {
  const prompt = buildAiPrompt({
    p: {
      name: "video-uji",
      type: "edit",
      saved: { segmen: [] },
      assets: [
        { nama: "sumber.mp4", jenis: "video", file: "sumber.mp4" },
        { nama: "musik.mp3", jenis: "audio", file: "musik.mp3" },
      ],
    },
    info: { lebar: 1080, tinggi: 1920, durasiDtk: 24, fps: 30, adaAudio: true },
    theme: { nama: "Matcha Journal", versi: "2.2" },
    skill: { terdeteksi: true, aturan: true, template: true },
    docs: ["Panduan-AI.md", "aturan/ritme.md", "template/EditSaya.tsx"],
    selectedAssets: [{ id: "aset-01", nama: "cover.png", available: true, included: false }],
    options: { video: false, audio: false },
    customRequest: "Gunakan subtitle hijau yang mudah dibaca.",
  });

  assert.match(prompt, /Proyek: video-uji \(edit MP4\)/);
  assert.match(prompt, /1080×1920, 24 detik, 30 fps/);
  assert.match(prompt, /Matcha Journal · versi 2\.2/);
  assert.match(prompt, /Panduan-AI\.md/);
  assert.match(prompt, /template asli tema aktif/);
  assert.match(prompt, /musik\.mp3 \(audio\): referensi tersedia; lihat manifest media untuk lokasi dan status penyertaan/);
  assert.match(prompt, /cover\.png \(aset-01\): referensi aset tersedia di pustaka; lihat manifest untuk lokasi dan status penyertaan/);
  assert.match(prompt, /subtitle hijau/);
  assert.match(prompt, /satu file EditSaya\.tsx lengkap/);
});

test("Perintah salin dan instruksi ZIP menggunakan isi yang sama", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ykantor-prompt-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, "render-video", "public", "video-edit", "video-uji");
  fs.mkdirSync(dir, { recursive: true });
  const content = "Panduan tema uji.";
  const hash = crypto.createHash("sha256").update(content).digest("hex");
  const docs = path.join(root, ".ykantor-v22", "dokumen");
  fs.mkdirSync(docs, { recursive: true });
  fs.writeFileSync(path.join(docs, hash), content);
  const theme = { id: "tema-uji", nama: "Tema Uji", versi: "1", dokumen: [{ lokasi: "Panduan-AI.md", hash }] };
  fs.writeFileSync(path.join(dir, "tema.json"), JSON.stringify(theme));
  fs.mkdirSync(path.join(root, ".ykantor-v22"), { recursive: true });
  fs.writeFileSync(path.join(root, ".ykantor-v22", "tema.json"), JSON.stringify([theme]));
  const project = { dir, name: "video-uji", type: "edit", info: { lebar: 1280, tinggi: 720, durasiDtk: 12, fps: 30, adaAudio: false }, assets: [], saved: null, script: null, source: null };
  const options = { full: false, video: false, audio: false, aset: false, request: "Gunakan warna lembut." };
  const copied = aiPrompt(root, project, options);
  const zipped = packageEntries(root, project, options).find((entry) => entry.name === "00-BACA-SAYA-DULU.md").input;

  assert.equal(copied, zipped);
  assert.match(copied, /Tema Uji · versi 1/);
  assert.match(copied, /Gunakan warna lembut/);
});

test("Perintah episode tanpa tema tidak mengarang skill atau tema", () => {
  const prompt = buildAiPrompt({
    p: { name: "episode-uji", type: "episode", script: { scenes: [] }, assets: [] },
    info: { lebar: 1080, tinggi: 1920, durasiDtk: 10, fps: 60, adaAudio: false },
    skill: { terdeteksi: false, aturan: false, template: false },
  });

  assert.match(prompt, /Tidak ada tema aktif/);
  assert.match(prompt, /naskah episode tersedia/);
  assert.match(prompt, /Root\.tsx dan VideoSaya\.tsx/);
  assert.doesNotMatch(prompt, /Core versi/);
});
