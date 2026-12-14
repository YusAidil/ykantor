const test = require("node:test"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs"),
  crypto = require("node:crypto"),
  { execFileSync } = require("node:child_process"),
  { Writable } = require("node:stream");
const { library } = require("../kantor/aset-v22");
const { history, json, write } = require("../kantor/versi");
const theme = require("../kantor/tema"),
  mixer = require("../kantor/mixer"),
  { project, packageEntries } = require("../kantor/project-v2");
const key = { id: "studio-default", versi: "1.0" };
async function zip(files) {
  const { downloadZip } = await import("../render-video/node_modules/client-zip/index.js");
  return Buffer.from(await downloadZip(files.map(([name, input]) => ({ name, input }))).arrayBuffer());
}
function python(args, options = {}) {
  const command = process.platform === "win32" ? "py" : "python3";
  return execFileSync(command, [...(process.platform === "win32" ? ["-3"] : []), ...args], {
    windowsHide: true, timeout: 30000, ...options,
  });
}
async function fixture(t) {
  const base = path.resolve(__dirname, "../.ykantor-v2-test");
  fs.mkdirSync(base, { recursive: true });
  const root = fs.mkdtempSync(path.join(base, "test24-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const c = library(root),
    h = history(root, "tes");
  const demo = fs.readFileSync(
    path.resolve(__dirname, "../contoh/tema/Studio-Default.zip"),
  );
  c.commit((await c.inspect(demo)).token);
  write(path.join(h.dir, "info.json"), {
    durasiDtk: 3,
    fps: 25,
    adaAudio: true,
  });
  write(path.join(h.dir, "rencana.json"), { versi: 1, grafis: [] });
  return { root, c, h, demo, read: (n) => json(path.join(h.dir, n + ".json")) };
}
test("Tema v2 menyimpan dokumen pasif, menolak jalur asing, mengulang impor tanpa media ganda", async (t) => {
  const { root, c, demo } = await fixture(t);
  assert.equal((await c.inspect(demo)).baru, 0);
  assert.equal(fs.readdirSync(c.media).length, 2);
  const item = c
    .list()[0]
    .dokumen.find((d) => d.lokasi === "template/EditSaya.tsx");
  assert.deepEqual(
    fs.readFileSync(theme.doc(root, item)),
    fs.readFileSync(path.resolve(__dirname, "../contoh/tema/EditSaya.tsx")),
  );
  const { downloadZip } =
    await import("../render-video/node_modules/client-zip/index.js");
  const input = JSON.stringify({
    schema: 2,
    id: "bad",
    nama: "Tes",
    versi: "1",
    aset: [],
  });
  const componentZip = Buffer.from(await downloadZip([
    { name: "theme.json", input },
    { name: "components/x.js", input: "export const passive = true;" },
  ]).arrayBuffer());
  const componentResult = await c.inspect(componentZip);
  assert(componentResult.diterima.some((item) => item.lokasi === "components/x.js"));
  c.commit(componentResult.token);

  const traversal = Buffer.from(await downloadZip([
    { name: "theme.json", input },
    { name: "../file.tsx", input: "tidak sah" },
  ]).arrayBuffer());
  await assert.rejects(c.inspect(traversal), /jalur|ZIP/i);

  const unsupported = Buffer.from(await downloadZip([
    { name: "theme.json", input },
    { name: "preview/bad.mp4", input: "bukan video" },
  ]).arrayBuffer());
  const unsupportedResult = await c.inspect(unsupported);
  assert(unsupportedResult.ditolak.some((item) => item.lokasi === "preview/bad.mp4"));
  assert.equal(unsupportedResult.jumlahAset, 0);
  assert.equal(unsupportedResult.jumlahDokumen, 0);
});
test("Importer universal mengenali Core tanpa manifest dan menyimpan skill sebagai referensi pasif", async (t) => {
  const { root, c } = await fixture(t);
  const sourceDocs = new Map([
    ["Core/SKILL.md", "# Skill Neysa\nAturan editing asli.\n"],
    ["Core/PROMPT.txt", "Gunakan komposisi dan momentum sesuai skill.\n"],
    ["Core/README.md", "Referensi paket.\n"],
    ["Core/aturan/Editor.md", "Aturan editor.\n"],
    ["Core/aturan/Komponen.md", "Aturan komponen.\n"],
    ["Core/aturan/Teknis.md", "Kontrak runtime.\n"],
    ["Core/contoh/Neysa.json", "{\"contoh\":true}\n"],
    ["Core/contoh/Storyboard.md", "Storyboard contoh.\n"],
    ["Core/template/EditSaya.tsx", "export const EditSaya = () => null;\n"],
    ["Core/susun.py", "raise RuntimeError('must not execute')\n"],
  ]);
  const files = [...sourceDocs].map(([name, body]) => ["Neysa-Editing/" + name, body]);
  files.push(["Neysa-Editing/Core/assets/music.mp3", Buffer.concat([Buffer.from("ID3"), Buffer.from([255, 251]), Buffer.alloc(64)])]);
  files.push(["Neysa-Editing/.env", "TOKEN=not-for-export\n"]);
  const archive = await zip(files);
  const inspected = await c.inspect(archive);
  assert.equal(inspected.jenisPaket, "tema-skill");
  assert.equal(inspected.skill.status, "lengkap");
  assert.equal(inspected.jumlahDokumen, sourceDocs.size);
  assert(inspected.ditolak.some((item) => item.lokasi.endsWith(".env")));
  c.commit(inspected.token);
  const theme = c.list().find((item) => item.id === inspected.id);
  assert.equal(theme.aset.length, 1);
  assert.equal(theme.dokumen.length, sourceDocs.size);
  for (const [location, expected] of sourceDocs) {
    const item = theme.dokumen.find((doc) => doc.lokasi === location);
    assert(item, "dokumen diterima: " + location);
    const bytes = fs.readFileSync(path.join(c.docs, item.hash));
    assert.equal(bytes.toString("utf8"), expected, location);
    assert.equal(item.hash, crypto.createHash("sha256").update(expected).digest("hex"));
  }
  assert(inspected.diterima.some((item) => item.lokasi === "Core/susun.py"));
  assert.equal(fs.readFileSync(path.join(c.docs, theme.dokumen.find((item) => item.lokasi === "Core/susun.py").hash), "utf8"), "raise RuntimeError('must not execute')\n");
  assert.equal((await c.inspect(archive)).baru, 0);
  assert.equal(c.list().length, 2);
  assert.equal(c.list()[1].id, theme.id);
});

test("Studio Canvas Pro memakai Panduan-AI.md sebagai skill pada impor dan Paket AI", async (t) => {
  const { root, c } = await fixture(t);
  const guide = "# Panduan-AI Studio Canvas Pro\nGunakan layout kanvas dan animasi sesuai konteks.\n";
  const archive = await zip([
    ["Studio-Canvas-Pro/Panduan-AI.md", guide],
    ["Studio-Canvas-Pro/EditSaya.tsx", "export const EditSaya = () => null;\n"],
    ["Studio-Canvas-Pro/Preview-SFX.mp3", Buffer.concat([Buffer.from("ID3"), Buffer.from([255, 251]), Buffer.alloc(64)])],
  ]);
  const inspected = await c.inspect(archive);
  assert.equal(inspected.skill.terdeteksi, true);
  assert.equal(inspected.jenisPaket, "tema-skill");
  assert(inspected.diterima.some((item) => item.lokasi === "Panduan-AI.md"));
  c.commit(inspected.token);
  const active = c.list().find((item) => item.id === inspected.id);
  const dir = path.join(root, "render-video/public/video-edit/studio-canvas-test");
  fs.mkdirSync(dir, { recursive: true });
  write(path.join(dir, "info.json"), { durasiDtk: 3, fps: 30, adaAudio: false });
  fs.writeFileSync(path.join(dir, "sumber.mp4"), "placeholder video");
  write(path.join(dir, "tema.json"), { id: active.id, versi: active.versi });
  const p = project(root, "video", "studio-canvas-test");
  const entries = packageEntries(root, p, { video: false, audio: false, aset: false, full: false });
  assert.equal(entries.find((item) => item.name === "tema/Panduan-AI.md").input, guide);
  const instructions = entries.find((item) => item.name === "00-BACA-SAYA-DULU.md").input;
  assert.match(instructions, /Baca panduan skill tema terlebih dahulu/);
  assert.match(instructions, /tema\/Panduan-AI\.md/);
});

test("Importer menerima schema V2.2/V2.4, menolak symlink dan ZIP bomb", async (t) => {
  const { c, root } = await fixture(t);
  for (const [schema, id] of [["V2.2", "legacy-skill"], ["V2.4", "modern-skill"]]) {
    const archive = await zip([
      ["Folder/theme.json", JSON.stringify({ schema, id, nama: id, versi: "1", aset: [], gaya: {} })],
      ["Folder/Core/SKILL.md", "# " + id + "\nSkill.\n"],
      ["Folder/Core/rules/edit.md", "Rule.\n"],
      ["Folder/Core/templates/EditSaya.tsx", "export const EditSaya = () => null;\n"],
    ]);
    const inspected = await c.inspect(archive);
    assert.equal(inspected.id, id);
    assert.equal(inspected.skill.status, "lengkap");
    assert(inspected.diterima.some((item) => item.lokasi === "Core/SKILL.md"));
    c.commit(inspected.token);
  }
  const symlink = path.join(root, "symlink.zip");
  python(["-c", "import sys,zipfile,stat; z=zipfile.ZipFile(sys.argv[1],'w'); i=zipfile.ZipInfo('Core/link'); i.create_system=3; i.external_attr=(stat.S_IFLNK|0o777)<<16; z.writestr(i,'target'); z.close()", symlink]);
  await assert.rejects(c.inspect(fs.readFileSync(symlink)), /tautan|jalur|ZIP/i);
  const bomb = path.join(root, "bomb.zip");
  python(["-c", "import sys,zipfile; z=zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED); z.writestr('Core/SKILL.md',b'x'*(65*1024*1024)); z.close()", bomb]);
  await assert.rejects(c.inspect(fs.readFileSync(bomb)), /64 MiB|ZIP/i);
});

test("Pembaruan skill menjaga ID aset, pengaturan proyek, mixer, dan riwayat", async (t) => {
  const { root, c, h, read } = await fixture(t);
  const audio = Buffer.concat([Buffer.from("ID3"), Buffer.from([255, 251]), Buffer.alloc(64)]);
  const make = async (assetId, body) => zip([
    ["theme.json", JSON.stringify({ schema: 2, id: "skill-update", nama: "Skill Editing", versi: "1", gaya: {}, aset: [{ id: assetId, lokasi: "Core/music.mp3", tipe: "audio" }] })],
    ["Core/music.mp3", audio],
    ["Core/SKILL.md", body],
    ["Core/aturan/Edit.md", "Rule.\n"],
    ["Core/template/EditSaya.tsx", "export const EditSaya=()=>null;\n"],
  ]);
  c.commit((await c.inspect(await make("musik-asli", "# Skill\nVersi lama.\n"))).token);
  const old = c.list().find((item) => item.id === "skill-update");
  theme.apply(c, { id: old.id, versi: old.versi }, h.dir);
  const projectTheme = read("tema");
  const projectAssets = read("aset-v22");
  write(path.join(h.dir, "mixer.json"), { edit: { catatan: "pertahankan" } });
  const mixerBefore = read("mixer");
  const revisionBefore = fs.readFileSync(path.join(h.dir, "info.json"), "utf8");
  const update = await c.inspect(await make("id-baru", "# Skill\nVersi baru.\n"));
  c.commit(update.token, { id: old.id, versi: old.versi });
  const updated = c.list().find((item) => item.id === old.id);
  assert.equal(updated.aset[0].id, "musik-asli");
  assert.equal(updated.aset[0].hash, old.aset[0].hash);
  assert.equal(updated.nama, old.nama);
  assert.equal(updated.dokumen.find((item) => item.lokasi === "Core/SKILL.md").hash,
    crypto.createHash("sha256").update("# Skill\nVersi baru.\n").digest("hex"));
  assert.deepEqual(read("tema"), projectTheme);
  assert.deepEqual(read("aset-v22"), projectAssets);
  assert.deepEqual(read("mixer"), mixerBefore);
  assert.equal(fs.readFileSync(path.join(h.dir, "info.json"), "utf8"), revisionBefore);
});

test("Ekspor Paket AI menyertakan semua dokumen skill dan hash sumber pada ZIP", async (t) => {
  const { root, c } = await fixture(t);
  const expected = [
    ["Core/SKILL.md", "# Skill asli\nPakai transisi sesuai momentum.\n"],
    ["Core/PROMPT.txt", "Pertahankan gaya asli.\n"],
    ["Core/aturan/Editor.md", "Aturan editing asli.\n"],
    ["Core/contoh/Storyboard.md", "Contoh storyboard.\n"],
    ["Core/contoh/Kode.json", "{\"safe\":true}\n"],
    ["Core/template/EditSaya.tsx", "export const EditSaya = () => null;\n"],
    ["Core/susun.py", "print('referensi pasif')\n"],
  ];
  const pdf = Buffer.from("%PDF-1.4\nreference\n");
  const files = expected.map(([name, body]) => ["Pack/" + name, body]);
  files.push(["Pack/Core/references/guide.pdf", pdf]);
  files.push(["Pack/Core/assets/music.mp3", Buffer.concat([Buffer.from("ID3"), Buffer.from([255, 251]), Buffer.alloc(64)])]);
  const imported = await c.inspect(await zip(files));
  c.commit(imported.token);
  const active = c.list().find((item) => item.id === imported.id);
  const dir = path.join(root, "render-video/public/video-edit/skill-export");
  fs.mkdirSync(dir, { recursive: true });
  write(path.join(dir, "info.json"), { durasiDtk: 8, fps: 30, adaAudio: false });
  fs.writeFileSync(path.join(dir, "sumber.mp4"), "placeholder video");
  write(path.join(dir, "tema.json"), { id: active.id, versi: active.versi, nama: active.nama });
  const p = project(root, "video", "skill-export");
  const light = packageEntries(root, p, { video: false, audio: false, aset: false, full: false });
  const complete = packageEntries(root, p, { video: false, audio: false, aset: false, full: true });
  const names = new Set(light.map((entry) => entry.name));
  for (const [location] of expected) assert(names.has("tema/" + location), location);
  assert(names.has("00-BACA-SAYA-DULU.md"));
  assert(names.has("PROMPT-AI.md"));
  assert(names.has("tema/aset-pemetaan.json"));
  const mapping = JSON.parse(light.find((entry) => entry.name === "tema/aset-pemetaan.json").input);
  assert.equal(mapping.aset[0].lokasiAsli, "Core/assets/music.mp3");
  assert.equal(mapping.aset[0].id, active.aset[0].id);
  assert(!names.has("tema/Core/references/guide.pdf"), "media biner opsional tidak masuk ekspor ringan");
  assert(complete.some((entry) => entry.name === "tema/Core/references/guide.pdf"));
  const instructions = light.find((entry) => entry.name === "00-BACA-SAYA-DULU.md").input;
  assert.match(instructions, /Baca panduan skill tema terlebih dahulu/);
  assert.match(instructions, /Hasilkan satu file EditSaya\.tsx lengkap/);
  assert.doesNotMatch(instructions, /guide\.pdf/);
  const { downloadZip } = await import("../render-video/node_modules/client-zip/index.js");
  const archive = Buffer.from(await downloadZip(light.map((entry) => ({
    name: entry.name,
    input: entry.file ? fs.createReadStream(entry.file) : entry.input,
  }))).arrayBuffer());
  const zipPath = path.join(root, "ai-package.zip"), extracted = path.join(root, "ai-package");
  fs.writeFileSync(zipPath, archive);
  python(["-c", "import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])", zipPath, extracted]);
  for (const [location, body] of expected) {
    const actual = fs.readFileSync(path.join(extracted, "tema", location));
    assert.equal(crypto.createHash("sha256").update(actual).digest("hex"), crypto.createHash("sha256").update(body).digest("hex"), location);
  }
  assert.match(fs.readFileSync(path.join(extracted, "00-BACA-SAYA-DULU.md"), "utf8"), /skill asli/);

  const themeChunks = [];
  const response = new Writable({ write(chunk, _encoding, callback) { themeChunks.push(Buffer.from(chunk)); callback(); } });
  response.writeHead = () => {};
  await theme.send(c, { id: active.id, versi: active.versi }, response);
  const themeZip = Buffer.concat(themeChunks);
  const themeZipPath = path.join(root, "theme-export.zip"), themeExtracted = path.join(root, "theme-export");
  fs.writeFileSync(themeZipPath, themeZip);
  python(["-c", "import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])", themeZipPath, themeExtracted]);
  for (const [location, body] of expected) {
    const actual = fs.readFileSync(path.join(themeExtracted, location));
    assert.equal(crypto.createHash("sha256").update(actual).digest("hex"), crypto.createHash("sha256").update(body).digest("hex"), "ekspor tema: " + location);
  }
  const roundTrip = await c.inspect(themeZip);
  assert.equal(roundTrip.jumlahDokumen, expected.length + 1);
  assert.equal(roundTrip.skill.status, "lengkap");
});

test("Versi tema dan mixer pulih bersama walau diarsipkan, kode lama utuh", async (t) => {
  const { c, h, read } = await fixture(t);
  const file = path.join(h.dir, "kode/EditSaya.tsx");
  fs.mkdirSync(path.dirname(file));
  fs.writeFileSync(file, "export const EditSaya=()=>null;");
  theme.apply(c, key, h.dir);
  const a = h.capture("A");
  assert(!mixer.contract(h.dir).tema);
  assert.equal(mixer.savedMix(h.dir, "kode", "tes"), undefined);
  assert.equal(read("aset-v22").length, 2);
  const initial = read("tema");
  theme.apply(
    c,
    { ...key, override: { utama: "#654321", preset: "Cinematic" } },
    h.dir,
  );
  h.capture("B");
  assert.equal(read("mixer").edit.mix.channels.musik.level, 35);
  assert.equal(c.list()[0].gaya.utama, initial.gaya.utama);
  c.archive(key.id, key.versi, true);
  const stage = h.dir + "-temp";
  h.materialize(a.id, stage);
  h.publish(stage, "C");
  assert.deepEqual(read("tema"), initial);
  assert.equal(read("mixer").edit.mix.channels.musik.level, 12);
  assert.equal(
    fs.readFileSync(file, "utf8"),
    "export const EditSaya=()=>null;",
  );
});
test("Override lintas tema dan salinan mengacu hash yang sama", async (t) => {
  const { c, h, read } = await fixture(t);
  c.commit(
    (
      await c.inspect(
        fs.readFileSync(path.resolve(__dirname, "../contoh/aset/Senja.zip")),
      )
    ).token,
  );
  const other = c.list()[1].aset.find((a) => a.tipe === "audio");
  write(path.join(h.dir, "aset-v22.json"), [
    { ...other, tema: "senja", versi: "1" },
  ]);
  const d = {
    ...key,
    nama: "Biru",
    override: { sfx: other.id, utama: "#3344ff" },
  };
  theme.apply(c, d, h.dir);
  assert.equal(read("tema").gaya.sfx, other.id);
  const copy = theme.duplicate(c, d, h.dir);
  assert.notEqual(copy.id, key.id);
  assert.equal(copy.aset.at(-1).hash, other.hash);
  assert.throws(() => theme.settings(copy, { animasi: -1 }));
  assert.throws(() => theme.settings(copy, { background: "unknown" }));
  assert.equal(fs.readdirSync(c.media).length, 4);
});
