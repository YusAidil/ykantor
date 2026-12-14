const fs = require("node:fs");
const path = require("node:path");
const { history, json, write, uid } = require("./versi");
const tema = require("./tema");
const { library } = require("./aset-v22");

function routes(root, read, reply, busy, preview, streamVideo) {
  const catalog = library(root);
  const base = path.join(root, "render-video/public/video-edit");
  const sessions = new Map();
  function begin(name) {
    if (busy(name) || sessions.has(name))
      throw Error("Proyek sedang digunakan. Coba lagi setelah proses selesai.");
    const h = history(root, name);
    const initial = h.capture("Versi awal");
    if (!initial && fs.existsSync(h.dir) && fs.readdirSync(h.dir).length)
      throw Error("Folder proyek belum lengkap. Gunakan nama lain.");
    const token = uid();
    const stage = path.join(base, ".unggah-" + token);
    fs.mkdirSync(stage, { recursive: true });
    try {
      if (initial) h.materialize(initial.id, stage);
      const timer = setTimeout(() => discard(name, token), 1800000);
      timer.unref();
      sessions.set(name, { token, stage, timer, h });
      return token;
    } catch (e) {
      fs.rmSync(stage, { recursive: true, force: true });
      throw e;
    }
  }
  function session(name, token) {
    const s = sessions.get(name);
    if (!s || s.token !== token)
      throw Error("Sesi simpan berakhir. Ulangi penyimpanan.");
    return s;
  }
  function discard(name, token) {
    const s = session(name, token);
    clearTimeout(s.timer);
    sessions.delete(name);
    fs.rmSync(s.stage, { recursive: true, force: true });
  }
  function finish(name, token, label = "Simpan proyek") {
    const s = session(name, token);
    if (!fs.existsSync(path.join(s.stage, "info.json")))
      throw Error("Video belum tersedia.");
    try {
      s.h.publish(s.stage, label);
    } catch (error) {
      discard(name, token);
      throw error;
    }
    discard(name, token);
  }
  function assets(dir) {
    return json(path.join(dir, "aset-v22.json"), []);
  }
  function users() {
    const result = {};
    if (fs.existsSync(base))
      for (const name of fs.readdirSync(base)) {
        if (
          !/^[a-z0-9][a-z0-9-]*$/.test(name) ||
          fs.existsSync(path.join(base, name, ".preview"))
        )
          continue;
        for (const a of assets(path.join(base, name)))
          (result[a.hash] ??= []).push(name);
      }
    return result;
  }
  async function handle(req, res, url) {
    const ok = (data = {}) => reply(res, { ok: true, ...data });
    const documentFile = /^\/api\/v22\/doc\/([a-f0-9]{64})$/.exec(url);
    if (documentFile) {
      const doc = catalog.list().flatMap((item) => item.dokumen || []).find((item) => item.hash === documentFile[1]);
      if (!doc || doc.binary) throw Error("Dokumen teks tidak tersedia.");
      const file = tema.doc(root, doc);
      res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Length": fs.statSync(file).size,
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cache-Control": "no-store",
      });
      return res.end(fs.readFileSync(file));
    }
    const previewFile = /^\/api\/v22\/thumbnail\/([a-f0-9]{64})$/.exec(url);
    if (previewFile) {
      const d = catalog
        .list()
        .flatMap((t) => t.dokumen || [])
        .find(
          (i) => i.hash === previewFile[1] && i.lokasi.startsWith("preview/"),
        );
      if (!d) throw Error("Preview tidak tersedia");
      const file = tema.doc(root, d);
      if (d.lokasi.endsWith(".mp4") && streamVideo)
        return streamVideo(req, res, file, "video/mp4");
      res.writeHead(200, {
        "Content-Length": fs.statSync(file).size,
        "Content-Type": d.lokasi.endsWith(".mp4")
          ? "video/mp4"
          : d.lokasi.endsWith(".png")
            ? "image/png"
            : "image/jpeg",
        "X-Content-Type-Options": "nosniff",
      });
      return fs.createReadStream(file).pipe(res);
    }
    const media = /^\/api\/v22\/media\/([a-f0-9]{64})$/.exec(url);
    if (media) {
      const a = catalog
        .list()
        .flatMap((t) => t.aset)
        .find((a) => a.hash === media[1]);
      if (!a) throw Error("Aset tidak ditemukan.");
      const types = {
        svg: "image/svg+xml",
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        png: "image/png",
        wav: "audio/wav",
        mp3: "audio/mpeg",
      };
      const ext = path.extname(a.nama).slice(1).toLowerCase();
      const file = path.join(
        catalog.media,
        a.hash + path.extname(a.nama).toLowerCase().replace(".jpeg", ".jpg"),
      );
      res.writeHead(200, {
        "Content-Type": types[ext] || "font/" + ext,
        "Content-Length": fs.statSync(file).size,
        "Content-Security-Policy": "default-src 'none'; sandbox",
      });
      return fs.createReadStream(file).pipe(res);
    }
    const match = /^\/api\/v22\/([a-z]+)(?:\/([a-z0-9][a-z0-9-]{0,39}))?$/.exec(
      url,
    );
    if (!match) throw Error("Rute tidak valid.");
    const [, action, name] = match;
    const h = name && history(root, name);
    if (req.method === "GET" && action === "list") {
      return ok({
        themes: catalog.list(),
        defaults: tema.defaults,
        current: h ? json(path.join(h.dir, "tema.json"), null) : null,
        support: h ? require("./mixer").contract(h.dir)?.tema : false,
        users: users(),
        selected: h ? assets(h.dir) : [],
        versions: h
          ? h.list().map(({ files, ...r }) => ({
              ...r,
              kode: !!files["kode/EditSaya.tsx"],
              json: !!files["rencana.json"],
            }))
          : [],
      });
    }
    if (req.method !== "POST") throw Error("Gunakan POST.");
    if (action === "demo")
      return ok(
        await catalog.inspect(
          fs.readFileSync(path.join(root, "contoh/tema/Studio-Default.zip")),
        ),
      );
    if (action === "inspect")
      return ok(await catalog.inspect(await read(req, 65 * 1024 * 1024)));
    const data = JSON.parse((await read(req, 4096)).toString() || "{}");
    if (action === "import") {
      catalog.commit(data.token, data.update);
      return ok({ updated: !!data.update });
    }
    if (action === "duplicate")
      return ok({ theme: tema.duplicate(catalog, data, h?.dir) });
    if (action === "export") return tema.send(catalog, data, res);
    if (action === "remove") {
      catalog.remove(data.id, data.versi, users());
      return ok();
    }
    if (action === "archive") {
      catalog.archive(data.id, data.versi, data.arsip);
      return ok();
    }
    if (!h) throw Error("Pilih proyek MP4.");
    if (action === "begin") return ok({ token: begin(name) });
    if (busy(name)) throw Error("Proyek sedang diproses.");
    if (action === "abort") {
      discard(name, data.token);
      return ok();
    }
    if (action === "finish") {
      finish(name, data.token);
      return ok();
    }
    if (sessions.has(name)) throw Error("Penyimpanan belum selesai.");
    if (action === "label") {
      h.rename(data.id, data.label);
      return ok();
    }
    if (action === "preview") {
      const target = "v22-" + uid().replaceAll("-", "");
      const folder = path.join(base, target);
      h.materialize(data.id, folder);
      write(path.join(folder, ".preview"), { name, id: data.id });
      try {
        await preview(target, data.mode === "kode" ? "kode" : "edit");
      } catch (e) {
        fs.rmSync(folder, { recursive: true, force: true });
        throw e;
      }
      return ok();
    }
    if (!["restore", "toggle", "apply", "detach"].includes(action))
      throw Error("Aksi tidak dikenal.");
    if (
      ["apply", "detach"].includes(action) &&
      data.revision !== undefined &&
      h.list().at(-1)?.id !== data.revision
    )
      throw Error("Revisi berubah. Buka ulang Tema Video.");
    const token = begin(name);
    try {
      const { stage } = session(name, token);
      if (action === "apply") {
        tema.apply(catalog, data, stage);
      } else if (action === "detach") {
        fs.rmSync(path.join(stage, "tema.json"), { force: true });
      } else if (action === "restore") {
        fs.rmSync(stage, { recursive: true, force: true });
        h.materialize(data.id, stage);
      } else {
        const theme = catalog
          .list()
          .find((t) => t.id === data.tema && t.versi === data.versi);
        const item = theme?.aset.find((a) => a.id === data.id);
        if (!item) throw Error("Aset tidak tersedia.");
        const selected = assets(stage);
        const old = selected.find((a) => a.id === item.id);
        if (
          old &&
          (old.hash !== item.hash ||
            old.tema !== theme.id ||
            old.versi !== theme.versi)
        )
          throw Error("ID sudah digunakan. Lepas aset lama dahulu.");
        if (
          old &&
          json(path.join(stage, "tema.json"), {})?.aset?.includes(old.id)
        )
          throw Error("Aset digunakan tema aktif.");
        const next = old
          ? selected.filter((a) => a.id !== item.id)
          : [
              ...selected,
              { ...item, tema: theme.id, versi: theme.versi, gaya: theme.gaya },
            ];
        write(path.join(stage, "aset-v22.json"), next);
      }
      finish(
        name,
        token,
        action === "restore"
          ? "Pulihkan " + data.id.slice(0, 8)
          : action === "apply"
            ? "Tema " + data.id
            : action === "detach"
              ? "Lepas tema"
              : "Pilihan aset",
      );
      return ok();
    } finally {
      if (sessions.has(name)) discard(name, token);
    }
  }
  return {
    handle,
    begin,
    finish,
    discard,
    session,
    assets,
    locked: (name) => sessions.has(name),
  };
}
module.exports = { routes };
