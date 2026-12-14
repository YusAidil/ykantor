const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const http = require("node:http");
const { test } = require("node:test");
const { project, packageEntries, download, previewEpisode } = require("../kantor/project-v2");
const { transcript, fromWhisper, formatTranscript } = require("../kantor/transcript-v2");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ykantor-v2-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const add = (relative, data) => {
    const file = path.join(root, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof data === "string" ? data : JSON.stringify(data));
  };
  const base = "render-video/public/video-edit/";
  add(base + "uji/sumber.mp4", "fake-video");
  add(base + "uji/info.json", { lebar: 720, tinggi: 1280, fps: 30, adaAudio: true, durasiDtk: 12 });
  add(base + "uji/audio/musik.wav", "fake-audio");
  add(base + "uji/audio.json", { "musik.wav": { durasiDtk: 8 } });
  add(base + "uji/kode/EditSaya.tsx", 'const password = "secret-test-value";\nexport const EditSaya = () => null;');
  add(base + "uji/.env", "do-not-export");
  add(base + "lain/kode/EditSaya.tsx", "do-not-export");
  add("contoh/edit-kode/EditSaya.tsx", "export const EditSaya = () => null;");
  return { root, add };
}

test("ZIP ringan hanya memuat proyek yang dipilih dan menyamarkan kredensial yang dikenali", (t) => {
  const { root } = fixture(t);
  const p = project(root, "edit", "uji");
  const entries = packageEntries(root, p, { manual: "Naskah manual terpilih" });
  const get = (name) => entries.find((entry) => entry.name === name)?.input;
  assert(!entries.some(({ name }) => name.startsWith("media/") || name.includes(".env") || name.includes("lain")));
  assert.match(get("kode-terakhir/EditSaya.tsx"), /rahasia disamarkan/);
  assert(!get("kode-terakhir/EditSaya.tsx").includes("secret-test-value"));
  const manifest = JSON.parse(get("manifest.json"));
  assert.equal(manifest.berkasDisamarkan, 1);
  assert.deepEqual(manifest.media, { video: false, audio: false });
  assert.deepEqual(manifest.daftar, entries.map(({ name }) => name).sort());
  assert.match(get("naskah-manual.txt"), /terpilih/);
  assert.equal(JSON.parse(get("metadata.json")).fps, 30);
  assert.equal(JSON.parse(get("aset.json")).length, 3);
});

test("ZIP mengalirkan hanya media opsional dengan panjang yang benar", async (t) => {
  const { root } = fixture(t);
  const p = project(root, "edit", "uji");
  const server = http.createServer((_req, res) => { download(root, res, p, { video: true, audio: false }).catch(() => res.destroy()); });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const reply = await fetch("http://127.0.0.1:" + server.address().port);
  const zip = Buffer.from(await reply.arrayBuffer());
  assert.equal(zip.length, Number(reply.headers.get("content-length")));
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  assert(zip.includes("media/sumber.mp4") && zip.includes("fake-video"));
  assert(!zip.includes("media/musik.wav") && !zip.includes("fake-audio"));
});

test("ekspor episode mempertahankan waktu naskah dan kode pendukung milik episode", (t) => {
  const { root, add } = fixture(t);
  add("inbox/uji/naskah.json", { scenes: [{ mulai_dtk: 0, narasi: "Halo" }, { mulai_dtk: 2, narasi: "Sampai jumpa" }] });
  add("inbox/uji/durasi.json", { durasi_dtk: 5 });
  add("inbox/uji/voice.wav", "voice");
  add("inbox/uji/Tambahan.tsx", "export const X = () => null;");
  const entries = packageEntries(root, project(root, "episode", "uji"), { audio: true });
  const script = JSON.parse(entries.find((entry) => entry.name === "naskah.json").input);
  assert.deepEqual(script.timestamp.map((s) => [s.mulai, s.selesai, s.perkiraan]), [[0, 2, false], [2, 5, false]]);
  assert(entries.some((entry) => entry.name === "kode-terakhir/Tambahan.tsx"));
  assert(entries.some((entry) => entry.name === "media/voice.wav"));
});

test("timing Whisper memakai kata yang tersedia dan menandai estimasi pemisahan kalimat", () => {
  const reply = fromWhisper({ result: { language: "id" }, transcription: [
    { text: "Halo.", offsets: { from: 0, to: 1000 }, tokens: [
      { text: " Ha", offsets: { from: 120, to: 300 } }, { text: "lo.", offsets: { from: 300, to: 600 } },
    ] },
    { text: "Selamat datang. Silakan duduk.", offsets: { from: 1000, to: 3000 }, tokens: [] },
  ] }, "tiny", "id");
  assert.equal(reply.bahasa, "id");
  assert.deepEqual(reply.segmen[0].kata, [{ teks: "Halo.", mulai: 0.12, selesai: 0.6 }]);
  assert.deepEqual(reply.segmen.slice(1).map((s) => s.perkiraan), [true, true]);
  assert.match(formatTranscript(reply, "srt"), /00:00:00,000 --> 00:00:01,000\nHalo\./);
  assert.match(formatTranscript(reply, "txt"), /Silakan duduk\./);
  assert.deepEqual(JSON.parse(formatTranscript(reply, "json")), reply);
  assert.throws(() => transcript({ segmen: [{ mulai: 2, selesai: 1, teks: "salah" }] }), /timestamp/);
});

test("entry preview episode mengalihkan Composition tanpa menyentuh Root pengguna", (t) => {
  const { root, add } = fixture(t);
  const initial = 'import { Composition as Scene } from "remotion";\nexport const Root = () => <Scene />;\n';
  add("render-video/src/Root.tsx", initial);
  previewEpisode(path.join(root, "render-video"));
  assert.equal(fs.readFileSync(path.join(root, "render-video/src/Root.tsx"), "utf8"), initial);
  const source = fs.readFileSync(path.join(root, "render-video/src/Root.preview-v2.tsx"), "utf8");
  assert.match(source, /Composition as Scene.*studio-remotion\.v2/);
  const entry = fs.readFileSync(path.join(root, "render-video/src/index.preview-v2.ts"), "utf8");
  assert.match(entry, /registerRoot\(Root\)/);
});
