const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { history, write } = require("../kantor/versi");
const { library } = require("../kantor/aset-v22");
const { routes } = require("../kantor/rute-v22");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "studio22-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

test("Riwayat memulihkan isi audio bernama sama dan mempertahankan B", (t) => {
  const h = history(fixture(t), "proyek");
  write(path.join(h.dir, "info.json"), { fps: 30 });
  const audio = path.join(h.dir, "audio/nada.wav");
  fs.mkdirSync(path.dirname(audio));
  fs.writeFileSync(audio, "A");
  const first = h.capture("awal");
  fs.writeFileSync(audio, "B");
  h.capture("kedua");
  const stage = h.dir + ".uji";
  h.materialize(first.id, stage);
  assert.equal(fs.readFileSync(audio, "utf8"), "B");
  h.publish(stage, "pulih");
  assert.equal(fs.readFileSync(audio, "utf8"), "A");
  assert.deepEqual(
    h.list().map((r) => r.label),
    ["awal", "kedua", "pulih"],
  );
});

test("EPERM saat mengganti folder menjaga proyek lama dan melepas sesi simpan", async (t) => {
  const root = fixture(t), name = "proyek";
  const h = history(root, name);
  write(path.join(h.dir, "info.json"), { fps: 30, durasiDtk: 1 });
  const api = routes(
    root,
    async (req) => Buffer.from(req.body || ""),
    (res, data, status = 200) => { res.data = data; res.status = status; },
    () => false,
    async () => {},
  );
  const started = {};
  await api.handle({ method: "POST" }, started, "/api/v22/begin/" + name);
  const token = started.data.token;
  const originalRename = fs.renameSync;
  fs.renameSync = function (source, destination, ...args) {
    if (source === h.dir && path.basename(destination).startsWith(".sebelum-")) {
      const error = Error("operation not permitted");
      error.code = "EPERM";
      throw error;
    }
    return originalRename.call(this, source, destination, ...args);
  };
  try {
    await assert.rejects(
      api.handle({ method: "POST", body: JSON.stringify({ token }) }, {}, "/api/v22/finish/" + name),
      /Folder proyek proyek sedang digunakan Windows/,
    );
  } finally {
    fs.renameSync = originalRename;
  }
  assert.equal(fs.readFileSync(path.join(h.dir, "info.json"), "utf8"), '{"fps":30,"durasiDtk":1}');
  const retry = {};
  await api.handle({ method: "POST" }, retry, "/api/v22/begin/" + name);
  assert.equal(retry.data.ok, true);
  await api.handle({ method: "POST", body: JSON.stringify({ token: retry.data.token }) }, {}, "/api/v22/abort/" + name);
});

test("Tema Senja bisa diimpor ulang, diarsipkan dan dibaca setelah restart", async (t) => {
  const root = fixture(t);
  const catalog = library(root);
  const zip = fs.readFileSync(path.join(__dirname, "../contoh/aset/Senja.zip"));
  for (const n of [2, 0]) {
    const preview = await catalog.inspect(zip);
    assert.equal(preview.baru, n);
    catalog.commit(preview.token);
  }
  catalog.archive("senja", "1");
  assert.equal(library(root).list().length, 1);
  assert.equal(library(root).list()[0].arsip, true);
  assert.equal(fs.readdirSync(catalog.media).length, 2);
  await assert.rejects(catalog.inspect(Buffer.from("bukan ZIP")));
});

test("ZIP lama melewati SVG aktif dan kode, menolak traversal", async (t) => {
  const { downloadZip } = await import(
    "../render-video/node_modules/client-zip/index.js"
  );
  const catalog = library(fixture(t));
  const zip = async (entries) =>
    Buffer.from(await downloadZip(entries).arrayBuffer());
  const result = await catalog.inspect(
    await zip([
      { name: "logo.svg", input: "<svg><script>alert(1)</script></svg>" },
      { name: "kode.js", input: "throw Error()" },
      {
        name: "valid.svg",
        input: '<svg xmlns="http://www.w3.org/2000/svg"><circle r="5"/></svg>',
      },
    ]),
  );
  assert(result.ditolak.some((item) => item.lokasi === "logo.svg" && item.alasan));
  assert(result.diterima.some((item) => item.lokasi === "kode.js"));
  assert(result.diterima.some((item) => item.lokasi === "valid.svg"));
  assert.equal(result.jumlahDokumen, 1);
  catalog.commit(result.token);
  assert.equal(fs.readdirSync(catalog.media).length, 1);
  await assert.rejects(
    catalog.inspect(await zip([{ name: "../bad.wav", input: "x" }])),
  );
});
