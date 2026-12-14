const fs = require("node:fs");
const path = require("node:path");

const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const { json, write, uid } = require("./versi");
const same = (a,b) => require("node:util").isDeepStrictEqual(a,b);
function skillProfile(theme) {
  const docs = theme.dokumen || [];
  const paths = docs.map((doc) => String(doc.lokasi || "").toLowerCase().split("/"));
  const has = (fn) => paths.some(fn);
  const skill = has((parts) => ["skill.md", "panduan-ai.md"].includes(parts.at(-1)));
  const rules = has((parts) => parts.slice(0, -1).some((part) => ["aturan", "rules", "references", "reference"].includes(part)));
  const examples = has((parts) => parts.slice(0, -1).some((part) => ["contoh", "examples", "example"].includes(part)));
  const templates = has((parts) => parts.slice(0, -1).some((part) => ["template", "templates"].includes(part)) || parts.at(-1) === "editsaya.tsx");
  return {
    terdeteksi: skill, aturan: rules, contoh: examples, template: templates,
    file: docs.filter((doc) => String(doc.jenis) === "skill").map((doc) => doc.lokasi),
    status: skill && rules && templates ? "lengkap" : skill ? "sebagian" : "tidak ada",
  };
}

function library(root) {
  const index = path.join(root, ".ykantor-v22", "tema.json");
  const media = path.join(root, "render-video/public/aset-v22");
  const docs = path.join(root, ".ykantor-v22/dokumen");
  const pending = new Map();
  const list = () => json(index, []);
  async function inspect(bytes) {
    fs.mkdirSync(docs, { recursive: true });
    const stage = fs.mkdtempSync(path.join(docs, "staging-"));
    try {
      const zip = path.join(stage, "paket.zip");
      fs.writeFileSync(zip, bytes);
      const { stdout } = await promisify(execFile)(
        process.platform === "win32" ? "py" : "python3",
        [
          ...(process.platform === "win32" ? ["-3"] : []),
          path.join(__dirname, "impor-tema.py"),
          zip,
          stage,
        ],
        { windowsHide: true, timeout: 20000 },
      );
      const theme = JSON.parse(stdout),
        token = uid();
      theme.skill = skillProfile(theme);
      theme.jenisPaket = theme.skill.terdeteksi
        ? theme.aset.length ? "tema-skill" : "skill"
        : "aset";
      if (theme.schema === 2) require("./tema").validate(theme);
      const existing = list();
      const known = new Set(existing.flatMap((t) => t.aset.map((a) => a.hash)));
      const conflict = existing.some(
        ({ arsip, ...t }) =>
          t.id === theme.id &&
          t.versi === theme.versi &&
          !same(t,theme),
      );
      let baru = 0;
      for (const item of theme.aset) {
        if (!known.has(item.hash)) baru++;
        known.add(item.hash);
      }
      const timer = setTimeout(() => {
        pending.delete(token);
        fs.rmSync(stage, { recursive: true, force: true });
      }, 300000);
      timer.unref();
      pending.set(token, { theme, stage, timer });
      return {
        token,
        baru,
        ulang: theme.aset.length - baru,
        konflik: conflict,
        id: theme.id,
        nama: theme.nama,
        versi: theme.versi,
        jenisPaket: theme.jenisPaket,
        skill: theme.skill,
        jumlahAset: theme.aset.length,
        jumlahDokumen: theme.dokumen.length,
        diterima: theme.berkas?.diterima || [],
        ditolak: theme.berkas?.ditolak || theme.ditolak || [],
        ukuran: theme.aset.reduce((n, a) => n + a.ukuran, 0),
      };
    } catch (e) {
      fs.rmSync(stage, { recursive: true, force: true });
      throw Error(e.stderr?.trim() || e.message);
    }
  }
  function mergeUpdate(old, incoming) {
    const assets = [...(old.aset || [])];
    const ids = new Set(assets.map((asset) => asset.id));
    for (const item of incoming.aset || []) {
      const sameContent = assets.find((asset) => asset.hash === item.hash);
      if (sameContent) {
        Object.assign(sameContent, { ...item, id: sameContent.id });
        continue;
      }
      let id = item.id;
      if (ids.has(id)) {
        id = "asset-" + item.hash.slice(0, 16);
        let suffix = 1;
        while (ids.has(id)) id = "asset-" + item.hash.slice(0, 12) + "-" + suffix++;
      }
      ids.add(id);
      assets.push({ ...item, id });
    }
    const docs = new Map((old.dokumen || []).map((doc) => [doc.lokasi.toLowerCase(), doc]));
    for (const doc of incoming.dokumen || []) docs.set(doc.lokasi.toLowerCase(), doc);
    const dokumen = [...docs.values()];
    const skill = skillProfile({ dokumen });
    const genericName = /^Impor media [a-f0-9]+$/i.test(old.nama || "");
    return {
      ...old,
      schema: 2,
      schemaAsli: incoming.schemaAsli,
      nama: genericName ? incoming.nama : old.nama,
      gaya: Object.keys(old.gaya || {}).length ? old.gaya : incoming.gaya,
      kategori: old.kategori || incoming.kategori,
      deskripsi: old.deskripsi || incoming.deskripsi,
      supportedModes: incoming.modeCompatibility === "declared" ? incoming.supportedModes : (old.supportedModes || []),
      modeCompatibility: incoming.modeCompatibility === "declared" ? "declared" : (old.modeCompatibility || "unknown"),
      aset: assets,
      dokumen,
      skill,
      jenisPaket: skill.terdeteksi ? (assets.length ? "tema-skill" : "skill") : "aset",
      berkas: incoming.berkas,
      ditolak: incoming.ditolak,
    };
  }

  function commit(token, update) {
    const entry = pending.get(token);
    if (!entry) throw Error("Periksa kembali ZIP.");
    const { theme, stage, timer } = entry;
    const created = [];
    try {
      const themes = list();
      let target = null;
      if (update) {
        if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/.test(update.id || "") || typeof update.versi !== "string")
          throw Error("Tema tujuan pembaruan tidak sah.");
        target = themes.find((item) => item.id === update.id && item.versi === update.versi);
        if (!target) throw Error("Tema tujuan pembaruan tidak ditemukan.");
      }
      const saved = target ? mergeUpdate(target, theme) : theme;
      const old = themes.find((item) => item.id === saved.id && item.versi === saved.versi);
      if (old && !target) {
        const { arsip, ...prior } = old;
        if (!same(prior, saved)) throw Error("Konflik versi tema. Gunakan versi baru atau pilih Perbarui tema.");
      }
      if (!saved.aset.length && !saved.dokumen?.length)
        throw Error("ZIP tidak berisi dokumen skill atau aset yang diterima.");
      fs.mkdirSync(media, { recursive: true });
      for (const asset of theme.aset) {
        const dest = path.join(
          media,
          asset.hash + path.extname(asset.nama).toLowerCase().replace(".jpeg", ".jpg"),
        );
        if (!fs.existsSync(dest)) {
          fs.copyFileSync(path.join(stage, asset.hash), dest, fs.constants.COPYFILE_EXCL);
          created.push(dest);
        }
      }
      for (const doc of theme.dokumen || []) {
        const dest = path.join(docs, doc.hash);
        if (!fs.existsSync(dest)) fs.copyFileSync(path.join(stage, doc.hash), dest);
      }
      if (target) {
        const position = themes.indexOf(target);
        themes[position] = saved;
        write(index, themes);
      } else if (!old) write(index, [...themes, saved]);
    } catch (error) {
      for (const file of created) fs.rmSync(file, { force: true });
      throw error;
    } finally {
      clearTimeout(timer);
      pending.delete(token);
      fs.rmSync(stage, { recursive: true, force: true });
    }
  }
  function archive(id, versi, arsip = true) {
    write(
      index,
      list().map((t) =>
        t.id === id && t.versi === versi ? { ...t, arsip } : t,
      ),
    );
  }
  function remove(id, versi, users) {
    const themes = list();
    const target = themes.find((t) => t.id === id && t.versi === versi);
    if (!target?.arsip) throw Error("Arsipkan tema terlebih dahulu.");
    const hashes = new Set(target.aset.map((a) => a.hash));
    if ([...hashes].some((hash) => users[hash]?.length))
      throw Error("Media masih dipakai proyek.");
    const folder = path.join(root, ".ykantor-v22/versi");
    if (fs.existsSync(folder))
      for (const file of fs.readdirSync(folder)) {
        if (!file.endsWith(".json")) continue;
        for (const revision of json(path.join(folder, file), [])) {
          const digest = revision.files["aset-v22.json"];
          if (!digest) continue;
          const selected = json(
            path.join(root, ".ykantor-v22/media", digest),
            null,
          );
          if (!selected || selected.some((a) => hashes.has(a.hash)))
            throw Error("Media dilindungi riwayat versi.");
        }
      }
    const remaining = themes.filter((t) => t !== target);
    write(index, remaining);
    for (const a of target.aset) {
      if (!remaining.some((t) => t.aset.some((b) => b.hash === a.hash))) {
        fs.rmSync(
          path.join(
            media,
            a.hash +
              path.extname(a.nama).toLowerCase().replace(".jpeg", ".jpg"),
          ),
          { force: true },
        );
      }
    }
  }
  return { index, docs, list, inspect, commit, archive, media, remove };
}
module.exports = { library };
