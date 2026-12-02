// Server lokal Kantorin. Tanpa paket tambahan.
// - Melayani halaman dashboard di folder ini
// - Menerima naskah dan voice-over ke kantorin/inbox/<episode>
// - Menjalankan cek-inbox, siapkan-episode, dan render Remotion
const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const PORT = Number(process.env.KANTOR_PORT) || 4310;
const kantorDir = __dirname;
const rootDir = path.join(__dirname, "..");
const inboxDir = path.join(rootDir, "inbox");
const statusPath = path.join(rootDir, "status.json");
const renderDir = path.join(rootDir, "render-video");
const hasilDir = path.join(renderDir, "hasil");

const NAMA_EPISODE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const EKSTENSI_VOICE = ["wav", "mp3", "m4a"];
const BATAS_KODE = 512 * 1024;
const BERKAS_KODE = { root: "Root.tsx", video: "VideoSaya.tsx" };
const BERKAS_TAMBAHAN = /^[A-Za-z][A-Za-z0-9_-]{0,39}\.tsx?$/;
const ADEGAN_DIKENAL = ["langit", "desa", "teras", "penutup"];
const BATAS_NASKAH = 1024 * 1024;
const BATAS_VOICE = 300 * 1024 * 1024;
const HOST_SAH = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
const ORIGIN_SAH = HOST_SAH.map((h) => `http://${h}`);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".mp4": "video/mp4",
};

/* ---------- Util ---------- */
function bacaJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function setStatus(agen, status, pesan) {
  const data = bacaJson(statusPath) || {};
  data.agents = data.agents || {};
  data.agents[agen] = { status, pesan: pesan || "" };
  data.diperbarui = new Date().toISOString();
  fs.writeFileSync(statusPath, JSON.stringify(data, null, 2) + "\n");
}

function kirimJson(res, data, kode = 200) {
  res.writeHead(kode, { "Content-Type": MIME[".json"], "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}

function cariVoice(dir) {
  for (const ext of EKSTENSI_VOICE) {
    if (fs.existsSync(path.join(dir, `voice.${ext}`))) return `voice.${ext}`;
  }
  return null;
}

function daftarEpisode() {
  if (!fs.existsSync(inboxDir)) return [];
  return fs
    .readdirSync(inboxDir)
    .filter((n) => fs.statSync(path.join(inboxDir, n)).isDirectory())
    .sort()
    .map((nama) => {
      const dir = path.join(inboxDir, nama);
      const naskah = bacaJson(path.join(dir, "naskah.json"));
      const durasi = bacaJson(path.join(dir, "durasi.json"));
      const voice = cariVoice(dir) || (naskah && naskah.voice) || "voice.wav";
      const adaVoice = fs.existsSync(path.join(dir, voice));
      return {
        episode: nama,
        judul: naskah ? naskah.judul : null,
        scene: naskah && Array.isArray(naskah.scenes) ? naskah.scenes.length : 0,
        adaNaskah: !!naskah,
        adaVoice,
        adaKode: fs.existsSync(path.join(dir, BERKAS_KODE.root)) && fs.existsSync(path.join(dir, BERKAS_KODE.video)),
        durasiDtk: durasi ? durasi.durasi_dtk : null,
      };
    });
}

function daftarHasil() {
  if (!fs.existsSync(hasilDir)) return [];
  return fs
    .readdirSync(hasilDir)
    .filter((n) => n.toLowerCase().endsWith(".mp4"))
    .map((n) => {
      const st = fs.statSync(path.join(hasilDir, n));
      return { nama: n, ukuranMB: +(st.size / 1048576).toFixed(1), waktu: st.mtime.toISOString() };
    })
    .sort((a, b) => b.waktu.localeCompare(a.waktu))
    .slice(0, 12);
}

/* ---------- Menjalankan proses ---------- */
// Di Mac/Linux proses dibuat dalam grup sendiri (detached) agar bisa dihentikan beserta anak-anaknya.
function mulaiProses(perintah, args, cwd, onBaris, env) {
  const p = spawn(perintah, args, { cwd, env: env || process.env, shell: true, windowsHide: true, detached: process.platform !== "win32" });
  prosesAktif.add(p);
  const selesai = new Promise((resolve) => {
    let sisa = "";
    const olah = (buf) => {
      sisa += buf.toString();
      const bagian = sisa.split(/\r|\n/);
      sisa = bagian.pop();
      for (const b of bagian) if (b.trim()) onBaris(b.replace(/\x1b\[[0-9;]*[A-Za-z]/g, ""));
    };
    p.stdout.on("data", olah);
    p.stderr.on("data", olah);
    p.on("error", (e) => {
      onBaris("gagal menjalankan: " + e.message);
      prosesAktif.delete(p);
      resolve(1);
    });
    p.on("close", (kode) => {
      if (sisa.trim()) onBaris(sisa.replace(/\x1b\[[0-9;]*[A-Za-z]/g, ""));
      prosesAktif.delete(p);
      resolve(kode);
    });
  });
  return { proses: p, selesai };
}

function jalankan(perintah, args, cwd, onBaris) {
  return mulaiProses(perintah, args, cwd, onBaris).selesai;
}

const prosesAktif = new Set();

function hentikanProses(p) {
  if (!p || p.exitCode !== null || !p.pid) return;
  try {
    if (process.platform === "win32") {
      spawn("taskkill", ["/pid", String(p.pid), "/T", "/F"], { windowsHide: true });
    } else {
      process.kill(-p.pid, "SIGTERM");
    }
  } catch {}
}

function hentikanSemua() {
  for (const p of prosesAktif) hentikanProses(p);
}
for (const sinyal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(sinyal, () => {
    hentikanSemua();
    process.exit(0);
  });
}
process.on("exit", hentikanSemua);

function stempelWaktu() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

let job = { status: "diam", episode: null, persen: 0, tahap: "", output: null, log: [], pesan: "" };
let prosesRender = null;
let renderDibatalkan = false;

async function jalankanRender(nama) {
  job = { status: "jalan", episode: nama, persen: 0, tahap: "menyiapkan", output: null, log: [], pesan: "" };
  renderDibatalkan = false;
  const catat = (b) => {
    job.log.push(b);
    if (job.log.length > 40) job.log.shift();
  };
  const gagal = (pesan) => {
    if (renderDibatalkan) return batal();
    job.status = "gagal";
    job.pesan = pesan;
    setStatus("animator", "error", pesan);
  };
  const batal = () => {
    if (job.output) fs.rmSync(path.join(hasilDir, job.output), { force: true });
    job.status = "dibatalkan";
    job.pesan = "render dibatalkan";
    setStatus("animator", "siap", "render dibatalkan");
  };
  const langkah = async (perintah, args, cwd, onBaris) => {
    const { proses, selesai } = mulaiProses(perintah, args, cwd, onBaris);
    prosesRender = proses;
    const kode = await selesai;
    prosesRender = null;
    return kode;
  };

  try {
    setStatus("animator", "kerja", `menyiapkan ${nama}`);
    let kode = await langkah("node", ["cek-inbox.js"], rootDir, catat);
    if (renderDibatalkan) return batal();
    if (kode !== 0) return gagal("cek-inbox gagal");
    kode = await langkah("node", ["siapkan-episode.js", nama], rootDir, catat);
    if (renderDibatalkan) return batal();
    if (kode !== 0) return gagal("siapkan-episode gagal");
    if (preview.status !== "mati") preview.episode = nama;

    fs.mkdirSync(hasilDir, { recursive: true });
    const berkas = `${nama}-${stempelWaktu()}.mp4`;
    job.tahap = "render";
    job.output = berkas;
    setStatus("animator", "kerja", "render 0%");

    let terakhir = -1;
    kode = await langkah(
      "npm",
      ["run", "render", "--", "--output", path.join("hasil", berkas), "--overwrite=false", "--concurrency=1"],
      renderDir,
      (b) => {
        catat(b);
        const m = /(Render(?:ing|ed)|Encod(?:ing|ed)|Stitch\w*)[^\d]*(\d+)\s*\/\s*(\d+)/i.exec(b);
        if (m && +m[3] > 0) {
          const persen = Math.min(99, Math.floor((+m[2] / +m[3]) * 100));
          if (/^Render/i.test(m[1]) || persen > job.persen) job.persen = persen;
          job.tahap = /^Encod|^Stitch/i.test(m[1]) ? "encode" : "render";
          if (job.persen !== terakhir) {
            terakhir = job.persen;
            setStatus("animator", "kerja", `render ${job.persen}%`);
          }
        }
      }
    );

    if (renderDibatalkan) return batal();
    if (kode !== 0 || !fs.existsSync(path.join(hasilDir, berkas))) return gagal("render gagal, lihat log");
    job.status = "selesai";
    job.persen = 100;
    job.tahap = "selesai";
    job.pesan = berkas;
    setStatus("animator", "selesai", `MP4 jadi: ${berkas}`);
  } catch (e) {
    gagal("kesalahan: " + e.message);
  }
}

function batalkanRender() {
  if (job.status !== "jalan") return false;
  renderDibatalkan = true;
  job.tahap = "membatalkan";
  hentikanProses(prosesRender);
  return true;
}

/* ---------- Preview (Remotion Studio) ---------- */
const PREVIEW_PORT = Number(process.env.PREVIEW_PORT) || 4311;
let preview = { status: "mati", episode: null, url: null, log: [], pesan: "" };
let prosesPreview = null;
let previewSibuk = false;

async function siapkanPreview(nama) {
  const log = [];
  const catat = (b) => {
    log.push(b);
    if (log.length > 40) log.shift();
  };
  let kode = await jalankan("node", ["cek-inbox.js"], rootDir, catat);
  if (kode === 0) kode = await jalankan("node", ["siapkan-episode.js", nama], rootDir, catat);
  preview.log = log;
  if (kode !== 0) throw new Error("gagal menyiapkan episode untuk preview");
  preview.episode = nama;

  if (prosesPreview) return;
  preview.status = "menyalakan";
  preview.url = null;
  const preload = path.join(kantorDir, "preview-lokal.js").replace(/\\/g, "/");
  const env = { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS || ""} --require "${preload}"`.trim() };
  const { proses, selesai } = mulaiProses(
    "npx",
    ["remotion", "studio", "--port", String(PREVIEW_PORT), "--no-open"],
    renderDir,
    (b) => {
      preview.log.push(b);
      if (preview.log.length > 40) preview.log.shift();
      const m = /https?:\/\/(?:localhost|127\.0\.0\.1):(\d+)/.exec(b);
      if (m && !preview.url) {
        preview.url = `http://127.0.0.1:${m[1]}`;
        preview.status = "siap";
      }
    },
    env
  );
  prosesPreview = proses;
  selesai.then((kodeKeluar) => {
    if (prosesPreview !== proses) return;
    prosesPreview = null;
    const dimatikan = preview.status === "mematikan";
    preview = { ...preview, status: "mati", url: null, pesan: dimatikan || !kodeKeluar ? "" : "preview berhenti, lihat log" };
  });
}

function matikanPreview() {
  if (!prosesPreview) return false;
  preview.status = "mematikan";
  hentikanProses(prosesPreview);
  return true;
}

/* ---------- Penerimaan file ---------- */
function bacaBody(req, batas) {
  return new Promise((resolve, reject) => {
    const bagian = [];
    let n = 0;
    req.on("data", (c) => {
      n += c.length;
      if (n > batas) {
        reject(new Error("isi terlalu besar"));
        req.destroy();
        return;
      }
      bagian.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(bagian)));
    req.on("error", reject);
  });
}

function simpanStream(req, tujuan, batas) {
  return new Promise((resolve, reject) => {
    const sementara = tujuan + ".tmp";
    const out = fs.createWriteStream(sementara);
    let n = 0;
    req.on("data", (c) => {
      n += c.length;
      if (n > batas) {
        req.destroy();
        out.destroy();
        fs.rmSync(sementara, { force: true });
        reject(new Error("file terlalu besar"));
      }
    });
    req.on("error", reject);
    out.on("error", reject);
    out.on("finish", () => {
      fs.renameSync(sementara, tujuan);
      resolve(n);
    });
    req.pipe(out);
  });
}

function validasiKode(jenis, teks) {
  if (!teks.trim()) return "file kosong";
  if (jenis === "video") {
    if (!/export\s+(const|function)\s+VideoSaya\b/.test(teks)) return "VideoSaya.tsx harus mengekspor komponen VideoSaya";
  } else {
    if (!/export\s+(const|function)\s+RemotionRoot\b/.test(teks)) return "Root.tsx harus mengekspor RemotionRoot";
    if (!/from\s+["']\.\/VideoSaya["']/.test(teks)) return "Root.tsx harus mengimpor VideoSaya dari ./VideoSaya";
    if (!/id\s*=\s*["']SkillRemotion["']/.test(teks)) return 'composition harus memakai id="SkillRemotion" (dipakai perintah render)';
  }
  return null;
}

function validasiNaskah(obj) {
  if (!obj || typeof obj !== "object" || !Array.isArray(obj.scenes) || obj.scenes.length === 0) {
    return "naskah harus punya daftar scenes yang tidak kosong";
  }
  for (const [i, s] of obj.scenes.entries()) {
    if (!s || typeof s.narasi !== "string" || !s.narasi.trim()) return `scene ${i + 1} tidak punya narasi`;
  }
  return null;
}

function reviewKode(root, video, lain = []) {
  const temuan = [];
  const galat = (pesan) => temuan.push({ jenis: "galat", pesan });
  const peringatan = (pesan) => temuan.push({ jenis: "peringatan", pesan });
  const berkas = [];
  if (root !== null) berkas.push({ nama: "Root.tsx", teks: root, jenis: "root" });
  if (video !== null) berkas.push({ nama: "VideoSaya.tsx", teks: video, jenis: "video" });
  const lainBerkas = lain.map((l) => ({ nama: l.nama, teks: l.teks, jenis: "lain" }));
  const lokal = new Set(lain.map((l) => l.nama.replace(/\.tsx?$/, "")));
  if (berkas.length === 0 && lainBerkas.length === 0) {
    galat("tidak ada kode yang dikirim");
    return temuan;
  }
  if (berkas.length === 1) peringatan(`hanya ${berkas[0].nama} yang dikirim; untuk disimpan, Root.tsx dan VideoSaya.tsx harus dikirim bersamaan`);

  const pkgJson = bacaJson(path.join(renderDir, "package.json")) || {};
  const deps = { ...pkgJson.dependencies, ...pkgJson.devDependencies };
  const srcDir = path.join(renderDir, "src");
  for (const b of [...berkas, ...lainBerkas]) {
    const salah = b.jenis === "lain" ? null : validasiKode(b.jenis, b.teks);
    if (salah) galat(`${b.nama}: ${salah}`);
    if (/requestAnimationFrame|Date\.now\(|performance\.now\(|new Date\(/.test(b.teks)) {
      peringatan(`${b.nama}: pakai useCurrentFrame(), bukan waktu nyata, agar hasil render sama setiap kali`);
    }
    for (const m of b.teks.matchAll(/from\s+["']([^"']+)["']/g)) {
      const imp = m[1];
      if (imp.startsWith(".")) {
        const ada = ["Root", "VideoSaya", ...lokal].includes(imp.replace(/^\.\//, "")) || ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].some((s) => fs.existsSync(path.join(srcDir, imp + s)));
        if (!ada) galat(`${b.nama}: impor "${imp}" tidak ditemukan di src`);
        continue;
      }
      const pkg = imp.startsWith("@") ? imp.split("/").slice(0, 2).join("/") : imp.split("/")[0];
      if (!deps[pkg]) galat(`${b.nama}: paket "${pkg}" belum ada di package.json`);
      else if (!fs.existsSync(path.join(renderDir, "node_modules", pkg, "package.json"))) {
        galat(`${b.nama}: paket "${pkg}" belum terpasang; jalankan PASANG_PAKET.bat (Windows) atau pasang-paket.command (Mac)`);
      }
    }
  }
  return [...new Map(temuan.map((t) => [t.jenis + t.pesan, t])).values()];
}

/* ---------- Router ---------- */
function aksesDiizinkan(req, ubah) {
  if (!HOST_SAH.includes(req.headers.host || "")) return false;
  if (!ubah) return true;
  if (req.headers["x-kantorin"] !== "1") return false;
  const origin = req.headers.origin;
  return !origin || ORIGIN_SAH.includes(origin);
}

function kirimVideo(req, res, file) {
  const st = fs.statSync(file);
  const range = req.headers.range;
  const kepala = { "Content-Type": MIME[".mp4"], "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range);
  if (m) {
    const mulai = m[1] ? Number(m[1]) : Math.max(0, st.size - Number(m[2]));
    const akhir = m[1] && m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
    if (mulai > akhir || mulai >= st.size) {
      res.writeHead(416, { "Content-Range": `bytes */${st.size}` });
      return res.end();
    }
    res.writeHead(206, { ...kepala, "Content-Range": `bytes ${mulai}-${akhir}/${st.size}`, "Content-Length": akhir - mulai + 1 });
    return fs.createReadStream(file, { start: mulai, end: akhir }).pipe(res);
  }
  res.writeHead(200, { ...kepala, "Content-Length": st.size });
  fs.createReadStream(file).pipe(res);
}

async function tangani(req, res) {
  const metode = req.method || "GET";
  const ubah = metode !== "GET" && metode !== "HEAD";
  if (!aksesDiizinkan(req, ubah)) {
    res.writeHead(403);
    return res.end("Dilarang");
  }
  let url;
  try {
    url = decodeURIComponent((req.url || "/").split("?")[0]);
  } catch {
    res.writeHead(400);
    return res.end("URL tidak valid");
  }
  const query = new URL(req.url || "/", "http://localhost").searchParams;

  if (!ubah) {
    if (url === "/status.json") return kirimJson(res, bacaJson(statusPath) || {});
    if (url === "/episodes.json") return kirimJson(res, daftarEpisode());
    if (url === "/hasil.json") return kirimJson(res, daftarHasil());
    if (url === "/api/job") return kirimJson(res, job);
    if (url === "/api/preview") return kirimJson(res, preview);

    const hasil = /^\/hasil\/([A-Za-z0-9._-]+\.mp4)$/.exec(url);
    if (hasil) {
      const file = path.join(hasilDir, hasil[1]);
      if (!fs.existsSync(file)) {
        res.writeHead(404);
        return res.end("Tidak ditemukan");
      }
      return kirimVideo(req, res, file);
    }

    const relatif = url === "/" ? "index.html" : url.replace(/^\/+/, "");
    const file = path.join(kantorDir, relatif);
    if (!file.startsWith(kantorDir + path.sep) || file === __filename) {
      res.writeHead(403);
      return res.end("Dilarang");
    }
    return fs.readFile(file, (err, isi) => {
      if (err) {
        res.writeHead(404);
        return res.end("Tidak ditemukan");
      }
      res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
      res.end(isi);
    });
  }

  /* --- aksi yang mengubah data --- */
  const ep = /^\/api\/episode\/([a-z0-9][a-z0-9-]*)\/(naskah|voice|proses|root|video)$/.exec(url);
  if (ep && NAMA_EPISODE.test(ep[1])) {
    const nama = ep[1];
    const dir = path.join(inboxDir, nama);

    if (ep[2] === "naskah" && metode === "PUT") {
      let obj;
      try {
        obj = JSON.parse((await bacaBody(req, BATAS_NASKAH)).toString("utf8"));
      } catch (e) {
        return kirimJson(res, { ok: false, pesan: "naskah bukan JSON yang valid" }, 400);
      }
      const salah = validasiNaskah(obj);
      if (salah) return kirimJson(res, { ok: false, pesan: salah }, 400);
      obj.judul = typeof obj.judul === "string" && obj.judul.trim() ? obj.judul.trim() : nama;
      obj.channel = obj.channel || "cerita-bulan";
      obj.fps = 60;
      obj.format = "1080x1920";
      obj.voice = cariVoice(dir) || "voice.wav";
      const peringatan = [];
      obj.scenes = obj.scenes.map((s, i) => {
        let adegan = typeof s.adegan === "string" ? s.adegan.trim().toLowerCase() : "";
        if (adegan && !ADEGAN_DIKENAL.includes(adegan)) {
          peringatan.push(`scene ${i + 1}: adegan "${s.adegan}" tidak dikenal, dipakai "langit"`);
          adegan = "";
        }
        return { ...s, id: i + 1, adegan: adegan || "langit" };
      });
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "naskah.json"), JSON.stringify(obj, null, 2) + "\n");
      return kirimJson(res, { ok: true, scene: obj.scenes.length, peringatan });
    }

    if (ep[2] === "voice" && metode === "PUT") {
      const ext = String(query.get("ext") || "").toLowerCase();
      if (!EKSTENSI_VOICE.includes(ext)) {
        return kirimJson(res, { ok: false, pesan: `format suara harus ${EKSTENSI_VOICE.join(", ")}` }, 400);
      }
      if (!fs.existsSync(path.join(dir, "naskah.json"))) {
        return kirimJson(res, { ok: false, pesan: "kirim naskah dulu sebelum voice" }, 400);
      }
      try {
        const ukuran = await simpanStream(req, path.join(dir, `voice.${ext}`), BATAS_VOICE);
        for (const lain of EKSTENSI_VOICE.filter((e) => e !== ext)) fs.rmSync(path.join(dir, `voice.${lain}`), { force: true });
        fs.rmSync(path.join(dir, "durasi.json"), { force: true });
        const naskah = bacaJson(path.join(dir, "naskah.json"));
        naskah.voice = `voice.${ext}`;
        fs.writeFileSync(path.join(dir, "naskah.json"), JSON.stringify(naskah, null, 2) + "\n");
        return kirimJson(res, { ok: true, ukuranMB: +(ukuran / 1048576).toFixed(2) });
      } catch (e) {
        return kirimJson(res, { ok: false, pesan: e.message }, 413);
      }
    }

    if ((ep[2] === "root" || ep[2] === "video") && metode === "PUT") {
      let teks;
      try {
        teks = (await bacaBody(req, BATAS_KODE)).toString("utf8");
      } catch (e) {
        return kirimJson(res, { ok: false, pesan: e.message }, 413);
      }
      const salah = validasiKode(ep[2], teks);
      if (salah) return kirimJson(res, { ok: false, pesan: salah }, 400);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, BERKAS_KODE[ep[2]]), teks);
      return kirimJson(res, { ok: true, berkas: BERKAS_KODE[ep[2]] });
    }

    if (ep[2] === "proses" && metode === "POST") {
      if (job.status === "jalan") return kirimJson(res, { ok: false, pesan: "sedang ada render berjalan" }, 409);
      const baris = [];
      const kode = await jalankan("node", ["cek-inbox.js"], rootDir, (b) => baris.push(b));
      const e = daftarEpisode().find((x) => x.episode === nama);
      return kirimJson(res, { ok: kode === 0, episode: e || null, log: baris });
    }
  }

  const berkasTambahan = /^\/api\/episode\/([a-z0-9][a-z0-9-]*)\/berkas$/.exec(url);
  if (berkasTambahan && metode === "PUT" && NAMA_EPISODE.test(berkasTambahan[1])) {
    const nama = String(query.get("nama") || "");
    if (!BERKAS_TAMBAHAN.test(nama) || Object.values(BERKAS_KODE).includes(nama)) {
      return kirimJson(res, { ok: false, pesan: "nama berkas tidak sah (contoh: Bohlam3D.tsx)" }, 400);
    }
    let teks;
    try {
      teks = (await bacaBody(req, BATAS_KODE)).toString("utf8");
    } catch (e) {
      return kirimJson(res, { ok: false, pesan: e.message }, 413);
    }
    if (!teks.trim()) return kirimJson(res, { ok: false, pesan: "file kosong" }, 400);
    const dir = path.join(inboxDir, berkasTambahan[1]);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, nama), teks);
    return kirimJson(res, { ok: true, berkas: nama });
  }

  if (url === "/api/review" && metode === "POST") {
    let obj;
    try {
      obj = JSON.parse((await bacaBody(req, BATAS_KODE * 2)).toString("utf8"));
    } catch {
      return kirimJson(res, { ok: false, pesan: "isi pemeriksaan tidak valid" }, 400);
    }
    const lain = Array.isArray(obj.lain) ? obj.lain.filter((l) => l && typeof l.teks === "string") : [];
    const salahNama = lain.find((l) => !BERKAS_TAMBAHAN.test(String(l.nama || "")) || Object.values(BERKAS_KODE).includes(l.nama));
    if (salahNama) return kirimJson(res, { ok: false, pesan: `nama berkas tidak sah: ${salahNama.nama}` }, 400);
    const temuan = reviewKode(typeof obj.root === "string" ? obj.root : null, typeof obj.video === "string" ? obj.video : null, lain);
    const galat = temuan.filter((t) => t.jenis === "galat").map((t) => t.pesan);
    const peringatan = temuan.filter((t) => t.jenis === "peringatan").map((t) => t.pesan);
    return kirimJson(res, { ok: galat.length === 0, pesan: galat.join("; "), peringatan, temuan });
  }

  if (url === "/api/batal" && metode === "POST") {
    if (!batalkanRender()) return kirimJson(res, { ok: false, pesan: "tidak ada render yang berjalan" }, 409);
    return kirimJson(res, { ok: true });
  }

  if (url === "/api/preview-mati" && metode === "POST") {
    matikanPreview();
    return kirimJson(res, { ok: true });
  }

  const pv = /^\/api\/preview\/([a-z0-9][a-z0-9-]*)$/.exec(url);
  if (pv && metode === "POST" && NAMA_EPISODE.test(pv[1])) {
    if (job.status === "jalan") return kirimJson(res, { ok: false, pesan: "tunggu render selesai atau batalkan dulu" }, 409);
    if (previewSibuk) return kirimJson(res, { ok: false, pesan: "preview sedang disiapkan" }, 409);
    if (!fs.existsSync(path.join(inboxDir, pv[1], "naskah.json"))) {
      return kirimJson(res, { ok: false, pesan: "episode atau naskah tidak ditemukan" }, 404);
    }
    previewSibuk = true;
    try {
      await siapkanPreview(pv[1]);
      return kirimJson(res, { ok: true, preview });
    } catch (e) {
      return kirimJson(res, { ok: false, pesan: e.message }, 500);
    } finally {
      previewSibuk = false;
    }
  }

  const rd = /^\/api\/render\/([a-z0-9][a-z0-9-]*)$/.exec(url);
  if (rd && metode === "POST" && NAMA_EPISODE.test(rd[1])) {
    if (job.status === "jalan") return kirimJson(res, { ok: false, pesan: "sedang ada render berjalan" }, 409);
    if (previewSibuk) return kirimJson(res, { ok: false, pesan: "preview sedang disiapkan, coba lagi sebentar" }, 409);
    if (!fs.existsSync(path.join(inboxDir, rd[1], "naskah.json"))) {
      return kirimJson(res, { ok: false, pesan: "episode atau naskah tidak ditemukan" }, 404);
    }
    jalankanRender(rd[1]);
    return kirimJson(res, { ok: true, episode: rd[1] }, 202);
  }

  res.writeHead(404);
  res.end("Tidak ditemukan");
}

const server = http.createServer((req, res) => {
  tangani(req, res).catch((e) => {
    if (!res.headersSent) kirimJson(res, { ok: false, pesan: e.message }, 500);
    else res.end();
  });
});

server.on("error", (e) => {
  if (e.code === "EADDRINUSE") {
    console.log(`Port ${PORT} sudah dipakai. Mungkin kantor sudah terbuka; buka http://localhost:${PORT}`);
  } else {
    console.error(e.message);
  }
  process.exit(1);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Kantorin berjalan di http://localhost:${PORT}`);
  console.log("Tutup jendela ini untuk menghentikan kantor.");
});
