const fs = require("node:fs"),
  path = require("node:path");
const { json, write, uid } = require("./versi");
const mixer = require("./mixer");
const defaults = {
  utama: "#292441",
  sekunder: "#ffffff",
  aksen: "#ffb35c",
  font: "Arial",
  ukuran: 48,
  background: "",
  subtitle: "Kotak",
  animasi: 60,
  transisi: "Geser",
  sfx: "",
  preset: "Pertahankan",
};
const presets = {
  "Talking Head": [100, 18, 35],
  Tutorial: [100, 12, 25],
  Cinematic: [100, 35, 45],
  Netral: [100, 100, 100],
};
function settings(t, over = {}) {
  const g = { ...defaults };
  for (const k of Object.keys(g)) g[k] = over[k] ?? t.gaya[k] ?? g[k];
  const valid = (id, type) =>
    t.aset.some((a) => a.id === id && a.tipe === type);
  if (
    ![g.utama, g.sekunder, g.aksen].every(
      (v) => typeof v === "string" && /^#[\da-f]{6}$/i.test(v),
    ) ||
    !Number.isInteger(g.ukuran) ||
    g.ukuran < 10 ||
    g.ukuran > 220 ||
    !Number.isInteger(g.animasi) ||
    g.animasi < 0 ||
    g.animasi > 100 ||
    (!["Arial", "Georgia", "Verdana", "Courier New", "Tahoma"].includes(
      g.font,
    ) &&
      !valid(g.font, "font")) ||
    !["Kotak", "Polos", "Garis"].includes(g.subtitle) ||
    !["Geser", "Pudar", "Tanpa"].includes(g.transisi) ||
    !["Pertahankan", ...Object.keys(presets)].includes(g.preset) ||
    (g.background !== "" && !valid(g.background, "gambar")) ||
    (g.sfx !== "" && !valid(g.sfx, "audio"))
  )
    throw Error("Periksa gaya, font dan ID aset tema.");
  return g;
}
function validate(t) {
  settings(t);
}
function find(c, d) {
  const t = c.list().find((t) => t.id === d.id && t.versi === d.versi);
  if (!t) throw Error("Tema tidak ditemukan.");
  return t;
}
// Only borrow assets already selected in this project. Never scan other projects.
function linked(c, d, dir) {
  const t = find(c, d);
  if (!dir || !d.override) return t;
  const wanted = [d.override.background, d.override.sfx, d.override.font];
  const extra = json(path.join(dir, "aset-v22.json"), []).filter(
    (a) => wanted.includes(a.id) && !t.aset.some((b) => b.id === a.id),
  );
  return { ...t, aset: [...t.aset, ...extra] };
}
function duplicate(c, d, dir) {
  const t = linked(c, d, dir),
    nama = String(d.nama || "").trim();
  if (!nama || nama.length > 100) throw Error("Periksa nama tema.");
  const copy = {
    ...t,
    aset: t.aset.map((a) => {
      if (!a.tema) return a;
      const { tema, versi, gaya, ...item } = a;
      const ext = path.extname(item.nama).toLowerCase();
      item.nama = "linked-" + item.id + ext;
      if (t.schema === 2)
        item.lokasi =
          "assets/" +
          { gambar: "icons", audio: "sfx", font: "fonts" }[item.tipe] +
          "/" +
          item.nama;
      else delete item.lokasi;
      return item;
    }),
    nama,
    id: "tema-" + uid(),
    versi: "1",
    gaya: { ...t.gaya, ...settings(t, d.override) },
  };
  delete copy.arsip;
  write(c.index, [...c.list(), copy]);
  return copy;
}
function apply(c, d, dir) {
  const t = linked(c, d, dir);
  if (t.arsip) throw Error("Pulihkan arsip tema dahulu.");
  const gaya = settings(t, d.override),
    base = settings(t);
  const file = path.join(dir, "aset-v22.json"),
    list = json(file, []);
  for (const a of t.aset) {
    const old = list.find((b) => b.id === a.id);
    if (old && old.hash !== a.hash)
      throw Error("ID aset berbeda isi: " + a.id + ". Lepas aset lama dahulu.");
    if (!old) list.push({ ...a, tema: t.id, versi: t.versi, gaya: t.gaya });
  }
  write(file, list);
  const override = Object.fromEntries(
    Object.entries(gaya).filter(([k, v]) => v !== base[k]),
  );
  write(path.join(dir, "tema.json"), {
    id: t.id,
    versi: t.versi,
    nama: t.nama,
    kategori: t.kategori,
    deskripsi: t.deskripsi,
    supportedModes: t.supportedModes || [],
    modeCompatibility: t.modeCompatibility || "unknown",
    gaya,
    override,
    dokumen: t.dokumen || [],
    aset: t.aset.map((a) => a.id),
  });
  if (gaya.preset !== "Pertahankan") {
    const dst = path.join(dir, "mixer.json"),
      saved = json(dst, { versi: 1 });
    for (const mode of ["edit", "kode"]) {
      if (
        !fs.existsSync(
          path.join(
            dir,
            mode === "edit" ? "rencana.json" : "kode/EditSaya.tsx",
          ),
        )
      )
        continue;
      const ctx = mixer.describe(dir, mode);
      if (ctx.code && !ctx.code.supported) continue;
      const { mix, signature, plan, source, fingerprint } = ctx;
      levels(mix, gaya.preset);
      saved[mode] = {
        mix: mixer.validate(mix, ctx),
        signature,
        plan,
        source,
        fingerprint,
      };
    }
    write(dst, saved);
  }
}
function levels(mix, preset) {
  if (Object.hasOwn(presets, preset))
    ["sumber", "musik", "sfx"].forEach(
      (k, i) => (mix.channels[k].level = presets[preset][i]),
    );
}
function doc(root, d) {
  if (!/^[a-f0-9]{64}$/.test(d.hash)) throw Error("Dokumen tidak sah");
  return path.join(root, ".ykantor-v22/dokumen", d.hash);
}
function archivePath(value) {
  if (typeof value !== "string" || !value || value.startsWith("/") || value.includes("\\") ||
      value.split("/").some((part) => !part || part === "." || part === "..") || /[\0-\x1f]/.test(value))
    throw Error("Jalur tema tidak aman untuk diekspor.");
  return value;
}
async function send(c, d, res) {
  const t = find(c, d);
  const { makeZip } =
    await import("../render-video/node_modules/client-zip/index.js");
  const { id, versi, nama, gaya, kategori, deskripsi } = t;
  const files = [];
  const aset = t.aset.map(
    ({ id, tipe, nama, hash, lisensi, kredit, tag, lokasi }) => {
      const ext = path.extname(nama).toLowerCase();
      lokasi = archivePath(
        lokasi ||
          "assets/" +
            { audio: "music", gambar: "icons", font: "fonts" }[tipe] +
            "/" + id + "/" + nama,
      );
      files.push([
        lokasi,
        path.join(c.media, hash + ext.replace(".jpeg", ".jpg")),
      ]);
      return { id, tipe, lokasi, lisensi, kredit, tag };
    },
  );
  for (const item of t.dokumen || [])
    files.push([archivePath(item.lokasi), doc(path.dirname(path.dirname(c.index)), item)]);
  const names = new Set();
  for (const [name] of files) {
    if (names.has(name)) throw Error("Jalur dokumen dan aset tema bertabrakan: " + name);
    names.add(name);
  }
  const manifest = {
    schema: 2,
    id,
    versi,
    nama,
    gaya,
    kategori,
    deskripsi,
    aset,
    skill: t.skill || null,
    dokumen: (t.dokumen || []).map(({ lokasi, hash, binary, jenis }) => ({
      lokasi: archivePath(lokasi), hash, binary: binary === true, jenis: jenis || "dokumen",
    })),
  };
  for (const [, file] of files) fs.accessSync(file);
  async function* entries() {
    yield { name: "theme.json", input: JSON.stringify(manifest, null, 2) };
    for (const [name, file] of files)
      yield {
        name,
        input: require("node:stream").Readable.toWeb(fs.createReadStream(file)),
      };
  }
  res.writeHead(200, {
    "Content-Type": "application/zip",
    "Content-Disposition": 'attachment; filename="' + id + '.zip"',
  });
  await require("node:stream/promises").pipeline(
    require("node:stream").Readable.fromWeb(makeZip(entries())),
    res,
  );
}
module.exports = {
  find,
  defaults,
  settings,
  validate,
  apply,
  duplicate,
  send,
  doc,
  levels,
};
