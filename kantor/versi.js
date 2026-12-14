const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const uid = () => crypto.randomUUID();
const json = (file, fallback) =>
  fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : fallback;
function write(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + "." + uid();
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, file);
}
function hash(file) {
  const digest = crypto.createHash("sha256");
  const fd = fs.openSync(file, "r");
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  try {
    for (let n; (n = fs.readSync(fd, buffer, 0, buffer.length, null)); )
      digest.update(buffer.subarray(0, n));
  } finally {
    fs.closeSync(fd);
  }
  return digest.digest("hex");
}
function history(root, name) {
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(name))
    throw Error("Nama proyek tidak sah.");
  const store = path.join(root, ".ykantor-v22");
  const blobs = path.join(store, "media");
  const index = path.join(store, "versi", name + ".json");
  const base = path.join(root, "render-video/public/video-edit");
  const dir = path.join(base, name);
  const list = () => json(index, []);
  function capture(label, force = false) {
    if (!fs.existsSync(path.join(dir, "info.json"))) return null;
    const files = {};
    fs.mkdirSync(blobs, { recursive: true });
    function collect(folder, prefix = "") {
      for (const item of fs.readdirSync(folder, { withFileTypes: true })) {
        const key = prefix + item.name;
        if (item.isDirectory() && ["audio", "kode"].includes(key))
          collect(path.join(folder, item.name), key + "/");
        if (
          !item.isFile() ||
          !/^(sumber\.mp4|tema\.json|mixer\.json|info\.json|audio\.json|rencana\.json|aset-v22\.json|transkrip-v2\.json|audio\/[\w-]+\.(wav|mp3|m4a)|kode\/[\w-]+\.tsx?)$/i.test(
            key,
          )
        )
          continue;
        const source = path.join(dir, key),
          id = hash(source),
          dest = path.join(blobs, id);
        if (!fs.existsSync(dest)) {
          const tmp = dest + "." + uid();
          fs.copyFileSync(source, tmp);
          fs.renameSync(tmp, dest);
        }
        files[key] = id;
      }
    }
    collect(dir);
    const versions = list(),
      last = versions.at(-1);
    const changes = [
      ...new Set([...Object.keys(last?.files || {}), ...Object.keys(files)]),
    ].filter((k) => last?.files[k] !== files[k]);
    if (!changes.length && !force) return last;
    const rev = {
      id: uid(),
      waktu: new Date().toISOString(),
      label,
      changes,
      files,
    };
    write(index, [...versions, rev]);
    return rev;
  }
  function materialize(id, target) {
    const rev = list().find((r) => r.id === id);
    if (!rev) throw Error("Versi tidak ditemukan.");
    fs.mkdirSync(target, { recursive: true });
    for (const [file, digest] of Object.entries(rev.files)) {
      const dest = path.join(target, file);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(
        path.join(blobs, digest),
        dest,
        fs.constants.COPYFILE_FICLONE,
      );
    }
  }
  function publish(stage, label) {
    const previous = path.join(base, ".sebelum-" + uid());
    const existed = fs.existsSync(dir);
    if (existed) {
      for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
        if (
          [
            "kode",
            "audio",
            "sumber.mp4",
            "info.json",
            "tema.json",
            "mixer.json",
            "rencana.json",
            "audio.json",
            "aset-v22.json",
            "transkrip-v2.json",
          ].includes(item.name)
        )
          continue;
        fs.cpSync(path.join(dir, item.name), path.join(stage, item.name), {
          recursive: true,
          errorOnExist: true,
          force: false,
        });
      }
      try {
        fs.renameSync(dir, previous);
      } catch (error) {
        if (["EPERM", "EBUSY", "EACCES"].includes(error.code)) {
          throw Error(
            `Folder proyek ${path.basename(dir)} sedang digunakan Windows. Tutup preview/render atau aplikasi yang membuka folder proyek, lalu coba simpan lagi. Berkas lama belum diganti.`,
            { cause: error },
          );
        }
        throw error;
      }
    }
    try {
      fs.renameSync(stage, dir);
      try {
        capture(label, true);
      } catch (e) {
        fs.renameSync(dir, stage);
        throw e;
      }
    } catch (e) {
      if (existed) fs.renameSync(previous, dir);
      throw e;
    }
    if (existed) fs.rmSync(previous, { recursive: true, force: true });
  }
  return {
    dir,
    list,
    capture,
    materialize,
    publish,
    rename(id, label) {
      const versions = list(),
        rev = versions.find((r) => r.id === id);
      if (!rev) throw Error("Versi tidak ditemukan.");
      rev.label = String(label).trim().slice(0, 100);
      write(index, versions);
    },
  };
}
module.exports = { history, write, json, uid, hash };
