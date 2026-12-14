const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { createOfficeLoop } = require("../kantor/office-loop.mjs");
const { library } = require("../kantor/aset-v22");
const { packageEntries, project } = require("../kantor/project-v2");

test("office RAF pauses once for multiple reasons and resumes without a delta jump", () => {
  let nextId = 0;
  const queue = new Map();
  const cancelled = [];
  const frames = [];
  const loop = createOfficeLoop(
    (now, delta, elapsed) => frames.push({ now, delta, elapsed }),
    (callback) => { const id = ++nextId; queue.set(id, callback); return id; },
    (id) => { cancelled.push(id); queue.delete(id); },
  );
  const tick = (now) => {
    const [id, callback] = queue.entries().next().value;
    queue.delete(id);
    callback(now);
  };

  assert.equal(queue.size, 1);
  tick(100);
  assert.equal(frames.length, 1);
  loop.pause("panel");
  loop.pause("heavy");
  assert.equal(queue.size, 0);
  assert.deepEqual([...loop.reasons].sort(), ["heavy", "panel"]);
  loop.resume("panel");
  assert.equal(queue.size, 0);
  loop.resume("heavy");
  assert.equal(queue.size, 1);
  tick(50000);
  assert.equal(frames.at(-1).delta, 0);
  tick(50040);
  assert.equal(frames.at(-1).delta, 0.04);
  assert.equal(queue.size, 1);
  assert(cancelled.length >= 1);
});

test("buka-tutup panel berulang tidak menggandakan RAF kantor", () => {
  let id = 0;
  const queue = new Map();
  const loop = createOfficeLoop(() => {}, (callback) => { queue.set(++id, callback); return id; }, (frame) => queue.delete(frame));
  for (let i = 0; i < 20; i++) {
    loop.pause("panel");
    assert.equal(queue.size, 0);
    loop.resume("panel");
    assert.equal(queue.size, 1);
  }
  loop.pause("hidden");
  loop.pause("manual");
  loop.resume("hidden");
  assert.equal(queue.size, 0);
  loop.resume("manual");
  assert.equal(queue.size, 1);
});

test("Menu dan target kantor mengarah ke tujuh fungsi utama yang ditetapkan", () => {
  const studio = fs.readFileSync(path.join(__dirname, "../kantor/moka-studio.js"), "utf8");
  const start = studio.indexOf('<div class="moka-menu">');
  const end = studio.indexOf('<button class="moka-status"', start);
  const menu = studio.slice(start, end);
  const routes = [...menu.matchAll(/<button data-panel="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(routes, ["buat", "motion-graphics", "animation-studio", "proyek-menu", "tema-menu", "render", "pengaturan"]);
  assert(menu.includes("Mulai produksi") && menu.includes("Kelola studio"), "menu mengelompokkan jalur produksi dan pengelolaan");
  assert(menu.includes("Potong, tata, dan edit rekaman MP4") && menu.includes("Buat cerita dengan karakter dan dialog"), "jalur utama memiliki deskripsi singkat untuk pemula");
  for (const [action, label] of [["buat", "Edit Video"], ["motion-graphics", "Motion Graphics"], ["animation-studio", "Animation Studio"], ["proyek-menu", "Proyek Saya"], ["tema-menu", "Tema & Aset"], ["render", "Preview & Render"], ["status", "Status Moka & Bantuan"]]) {
    assert(studio.includes(`'${action}','${label}'`), `target ${label} memiliki rute raycast`);
  }
  assert(studio.includes("addEventListener('pointerdown'"));
  assert(studio.includes("addEventListener('pointermove'"));
  assert(studio.includes("addEventListener('pointerup'"));
  assert(studio.includes("setPauseReason('panel',true)"));
  assert(studio.includes("setPauseReason('hidden',document.hidden)"));
  assert(studio.includes("setPauseReason('heavy',busy)"));
  assert(studio.includes("'animation-studio','Animation Studio'"));
  assert(studio.includes("tagInteraction(group(desk,0,0,0),'animation-studio','Animation Studio')"));
});

test("episode Motion Graphics tidak memaketkan kontrak EditSaya", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ykantor-motion-v26-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const episodeDir = path.join(root, "inbox", "episode-uji");
  const examples = path.join(root, "contoh", "kode-dasar");
  fs.mkdirSync(episodeDir, { recursive: true });
  fs.mkdirSync(examples, { recursive: true });
  fs.writeFileSync(path.join(episodeDir, "naskah.json"), JSON.stringify({
    judul: "Episode Uji",
    scenes: [{ narasi: "Cerita animasi tanpa wajah", adegan: "langit" }],
  }));
  fs.writeFileSync(path.join(episodeDir, "Root.tsx"), "export const RemotionRoot = () => null;\n");
  fs.writeFileSync(path.join(episodeDir, "VideoSaya.tsx"), "export const VideoSaya = () => null;\n");
  fs.writeFileSync(path.join(examples, "Root.tsx"), "export const RemotionRoot = () => null;\n");
  fs.writeFileSync(path.join(examples, "VideoSaya.tsx"), "export const VideoSaya = () => null;\n");
  const p = project(root, "episode", "episode-uji");
  const entries = packageEntries(root, p, { full: false, video: false, audio: false, aset: false });
  const names = entries.map((entry) => entry.name);
  const prompt = entries.find((entry) => entry.name === "00-BACA-SAYA-DULU.md").input;
  const continuation = entries.find((entry) => entry.name === "PROMPT-AI.md").input;

  assert(names.includes("kode-terakhir/Root.tsx"));
  assert(names.includes("kode-terakhir/VideoSaya.tsx"));
  assert(!names.some((name) => /EditSaya\.tsx|KOMPATIBILITAS-EDITSAYA/i.test(name)));
  assert.match(prompt, /Motion Graphics tanpa wajah/);
  assert.match(prompt, /Jangan mewajibkan unggahan MP4/);
  assert.match(prompt, /kontrak episode yang benar-benar ada/);
  assert.doesNotMatch(prompt, /posisi wajah|talking-head|framing\/zoom wajah/i);
  assert.match(continuation, /Jangan meminta MP4/);
  assert.doesNotMatch(continuation, /Hasilkan satu EditSaya\.tsx/);
});

test("arsip/pulihkan tema hanya mengubah flag katalog dan menjaga file fisik", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ykantor-archive-v26-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const catalog = library(root);
  const assetHash = "a".repeat(64);
  const docHash = "b".repeat(64);
  const assetPath = path.join(catalog.media, assetHash + ".png");
  const docPath = path.join(catalog.docs, docHash);
  const historyPath = path.join(root, ".ykantor-v22", "versi", "proyek.json");
  fs.mkdirSync(path.dirname(assetPath), { recursive: true });
  fs.mkdirSync(path.dirname(docPath), { recursive: true });
  fs.mkdirSync(path.dirname(historyPath), { recursive: true });
  fs.writeFileSync(assetPath, Buffer.from("asset tetap"));
  fs.writeFileSync(docPath, "dokumen tema tetap");
  fs.writeFileSync(historyPath, "riwayat tetap");
  const theme = {
    id: "tema-pengganti-uji", versi: "1", nama: "Tema uji", arsip: false,
    aset: [{ id: "aset-uji", hash: assetHash, nama: "aset.png" }],
    dokumen: [{ lokasi: "Panduan.md", hash: docHash }],
  };
  fs.writeFileSync(catalog.index, JSON.stringify([theme], null, 2) + "\n");
  const filesBefore = [assetPath, docPath, historyPath].map((file) => fs.readFileSync(file));
  const detailsBefore = { aset: catalog.list()[0].aset, dokumen: catalog.list()[0].dokumen };

  catalog.archive(theme.id, theme.versi, true);
  assert.equal(catalog.list()[0].arsip, true);
  assert.deepEqual({ aset: catalog.list()[0].aset, dokumen: catalog.list()[0].dokumen }, detailsBefore);
  catalog.archive(theme.id, theme.versi, false);
  assert.equal(catalog.list()[0].arsip, false);
  assert.deepEqual([assetPath, docPath, historyPath].map((file) => fs.readFileSync(file)), filesBefore);
});
