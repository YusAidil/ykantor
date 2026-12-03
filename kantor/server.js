// Server lokal Kantorin. Tanpa paket tambahan.
// - Melayani halaman dashboard di folder ini
// - Menerima naskah dan voice-over ke kantorin/inbox/<episode>
// - Menjalankan cek-inbox, siapkan-episode, dan render Remotion
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn, execFile } = require("child_process");
const {
  validasiRencana,
  infoVideoDariProbe,
  infoAudioDariProbe,
  validasiKodeEdit,
  NAMA_AUDIO,
  KODE_UTAMA,
} = require("./validasi-edit-video");

const PORT = Number(process.env.KANTOR_PORT) || 4310;
const kantorDir = __dirname;
const rootDir = path.join(__dirname, "..");
const inboxDir = path.join(rootDir, "inbox");
const statusPath = path.join(rootDir, "status.json");
const renderDir = path.join(rootDir, "render-video");
const hasilDir = path.join(renderDir, "hasil");
const editDir = path.join(renderDir, "public", "video-edit");
const editorEntry = path.join("src", "editor-video", "index.ts");
const kodeEntry = path.join("src", "editor-kode", "index.ts");
const kodeAktifDir = path.join(renderDir, "src", "editor-kode", "aktif");
const ENTRY_EDIT = {
  edit: { entry: editorEntry, composition: "EditVideo", awalan: "edit" },
  kode: { entry: kodeEntry, composition: "EditKode", awalan: "editkode" },
};

const NAMA_EPISODE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const EKSTENSI_VOICE = ["wav", "mp3", "m4a"];
const BATAS_KODE = 512 * 1024;
const BERKAS_KODE = { root: "Root.tsx", video: "VideoSaya.tsx" };
const BERKAS_TAMBAHAN = /^[A-Za-z][A-Za-z0-9_-]{0,39}\.tsx?$/;
const ADEGAN_DIKENAL = ["langit", "desa", "teras", "penutup"];
const BATAS_NASKAH = 1024 * 1024;
const BATAS_VOICE = 300 * 1024 * 1024;
const BATAS_VIDEO = 2 * 1024 * 1024 * 1024;
const BATAS_RENCANA = 256 * 1024;
const BATAS_AUDIO = 200 * 1024 * 1024;
const MAKS_AUDIO = 20;
const MAKS_KODE_EDIT = 20;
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

function daftarEditVideo() {
  if (!fs.existsSync(editDir)) return [];
  return fs.readdirSync(editDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && NAMA_EPISODE.test(e.name))
    .map((e) => {
      const dir = path.join(editDir, e.name);
      const info = bacaJson(path.join(dir, "info.json"));
      const rencana = bacaJson(path.join(dir, "rencana.json"));
      const audio = bacaAudioProyek(dir);
      const kode = daftarKodeProyek(dir);
      const adaVideo = !!info && fs.existsSync(path.join(dir, "sumber.mp4"));
      const adaRencana = !!info && !!rencana && !validasiRencana(rencana, info.durasiDtk, audio);
      const adaKode = kode.includes(KODE_UTAMA);
      return {
        nama: e.name,
        info,
        audio,
        kode,
        adaVideo,
        adaRencana,
        adaKode,
        siap: adaVideo && adaRencana,
        siapKode: adaVideo && adaKode,
      };
    })
    .sort((a, b) => a.nama.localeCompare(b.nama));
}

function bacaAudioProyek(dir) {
  const data = bacaJson(path.join(dir, "audio.json"));
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  const hasil = {};
  for (const [nama, item] of Object.entries(data)) {
    if (NAMA_AUDIO.test(nama) && item && Number.isFinite(item.durasiDtk) && fs.existsSync(path.join(dir, "audio", nama))) {
      hasil[nama] = { durasiDtk: item.durasiDtk };
    }
  }
  return hasil;
}

function daftarKodeProyek(dir) {
  const kodeDir = path.join(dir, "kode");
  if (!fs.existsSync(kodeDir)) return [];
  return fs.readdirSync(kodeDir).filter((n) => /\.tsx?$/.test(n)).sort();
}

function periksaEditVideo(nama, mode = "edit") {
  const dir = path.join(editDir, nama);
  const info = bacaJson(path.join(dir, "info.json"));
  if (!info || !fs.existsSync(path.join(dir, "sumber.mp4"))) throw new Error("video MP4 belum tersimpan atau metadata tidak valid");
  if (!Number.isFinite(info.durasiDtk) || info.durasiDtk <= 0 ||
      !Number.isFinite(info.fps) || info.fps <= 0 ||
      !Number.isInteger(info.lebar) || info.lebar < 2 ||
      !Number.isInteger(info.tinggi) || info.tinggi < 2) {
    throw new Error("metadata video tidak valid");
  }
  if (mode === "kode") {
    const kode = daftarKodeProyek(dir);
    if (!kode.includes(KODE_UTAMA)) throw new Error("kode edit belum ada; unggah EditSaya.tsx dari AI");
    for (const berkas of kode) {
      const salah = validasiKodeEdit(berkas, fs.readFileSync(path.join(dir, "kode", berkas), "utf8"));
      if (salah) throw new Error(`kode edit tidak valid: ${salah}`);
    }
    return info;
  }
  const rencana = bacaJson(path.join(dir, "rencana.json"));
  if (!rencana) throw new Error("rencana edit belum ada atau bukan JSON yang valid");
  const salah = validasiRencana(rencana, info.durasiDtk, bacaAudioProyek(dir));
  if (salah) throw new Error(`rencana edit tidak valid: ${salah}`);
  return info;
}

function simpanJsonAtomik(file, data) {
  const sementara = `${file}.${crypto.randomBytes(8).toString("hex")}.tmp`;
  try {
    fs.writeFileSync(sementara, JSON.stringify(data, null, 2) + "\n", { flag: "wx" });
    fs.renameSync(sementara, file);
  } finally {
    fs.rmSync(sementara, { force: true });
  }
}

function siapkanEditVideo(nama, mode = "edit") {
  const info = periksaEditVideo(nama, mode);
  if (mode === "kode") {
    // Folder aktif hanya salinan kode proyek; isinya diabaikan Git dan selalu diganti utuh.
    fs.rmSync(kodeAktifDir, { recursive: true, force: true });
    fs.mkdirSync(kodeAktifDir, { recursive: true });
    const kodeDir = path.join(editDir, nama, "kode");
    for (const berkas of daftarKodeProyek(path.join(editDir, nama))) {
      fs.copyFileSync(path.join(kodeDir, berkas), path.join(kodeAktifDir, berkas));
    }
  }
  simpanJsonAtomik(path.join(editDir, "aktif.json"), { nama, mode, revisi: crypto.randomBytes(8).toString("hex") });
  return info;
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

function namaHasil(nama) {
  const dasar = `${nama}-${stempelWaktu()}`;
  let berkas = `${dasar}.mp4`;
  let nomor = 1;
  while (fs.existsSync(path.join(hasilDir, berkas))) berkas = `${dasar}-${nomor++}.mp4`;
  return berkas;
}

let job = { status: "diam", episode: null, persen: 0, tahap: "", output: null, log: [], pesan: "" };
let prosesRender = null;
let renderDibatalkan = false;

async function jalankanRender(nama, jenis = "episode") {
  job = { status: "jalan", episode: nama, jenis, persen: 0, tahap: "menyiapkan", output: null, log: [], pesan: "" };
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
    let kode;
    const editor = ENTRY_EDIT[jenis];
    if (editor) {
      const info = siapkanEditVideo(nama, jenis);
      catat(`Video ${info.lebar}x${info.tinggi}, ${info.fps} fps, ${info.durasiDtk} detik.`);
    } else {
      kode = await langkah("node", ["cek-inbox.js"], rootDir, catat);
      if (renderDibatalkan) return batal();
      if (kode !== 0) return gagal("cek-inbox gagal");
      kode = await langkah("node", ["siapkan-episode.js", nama], rootDir, catat);
      if (renderDibatalkan) return batal();
      if (kode !== 0) return gagal("siapkan-episode gagal");
    }
    if (preview.status !== "mati" && preview.jenis === jenis) preview.episode = nama;

    fs.mkdirSync(hasilDir, { recursive: true });
    const berkas = namaHasil(editor ? `${editor.awalan}-${nama}` : nama);
    job.tahap = "render";
    job.output = berkas;
    setStatus("animator", "kerja", "render 0%");

    let terakhir = -1;
    const perintah = editor ? "npx" : "npm";
    const args = editor
      ? ["remotion", "render", editor.entry, editor.composition]
      : ["run", "render", "--"];
    kode = await langkah(
      perintah,
      [...args, "--output", path.join("hasil", berkas), "--overwrite=false", "--concurrency=1"],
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
let preview = { status: "mati", episode: null, jenis: null, url: null, log: [], pesan: "" };
let prosesPreview = null;
let prosesPreviewSelesai = null;
let previewSibuk = false;

async function tungguPreviewTutup(selesai) {
  let timer;
  try {
    await Promise.race([
      selesai,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("preview sebelumnya tidak berhasil ditutup")), 10000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function siapkanPreview(nama, jenis = "episode") {
  if (prosesPreview && (preview.jenis !== jenis || preview.status === "mematikan")) {
    const selesai = prosesPreviewSelesai;
    if (preview.status !== "mematikan") matikanPreview();
    await tungguPreviewTutup(selesai);
  }
  const log = [];
  const catat = (b) => {
    log.push(b);
    if (log.length > 40) log.shift();
  };
  if (ENTRY_EDIT[jenis]) {
    const info = siapkanEditVideo(nama, jenis);
    catat(`Video ${info.lebar}x${info.tinggi}, ${info.fps} fps, ${info.durasiDtk} detik.`);
  } else {
    let kode = await jalankan("node", ["cek-inbox.js"], rootDir, catat);
    if (kode === 0) kode = await jalankan("node", ["siapkan-episode.js", nama], rootDir, catat);
    if (kode !== 0) throw new Error("gagal menyiapkan episode untuk preview");
  }
  preview.log = log;
  preview.episode = nama;
  preview.jenis = jenis;
  preview.pesan = "";

  if (prosesPreview) return;
  preview.status = "menyalakan";
  preview.url = null;
  const preload = path.join(kantorDir, "preview-lokal.js").replace(/\\/g, "/");
  const env = { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS || ""} --require "${preload}"`.trim() };
  const args = ["remotion", "studio"];
  if (ENTRY_EDIT[jenis]) args.push(ENTRY_EDIT[jenis].entry);
  args.push("--port", String(PREVIEW_PORT), "--no-open");
  const { proses, selesai } = mulaiProses(
    "npx",
    args,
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
  prosesPreviewSelesai = selesai;
  selesai.then((kodeKeluar) => {
    if (prosesPreview !== proses) return;
    prosesPreview = null;
    prosesPreviewSelesai = null;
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

function simpanVideoSementara(req, tujuan, batas = BATAS_VIDEO, pesanBatas = "video melebihi batas 2 GB") {
  return new Promise((resolve, reject) => {
    const out = fs.createWriteStream(tujuan, { flags: "wx" });
    let ukuran = 0;
    let selesai = false;
    let masalah = null;
    const gagal = (e) => {
      if (masalah) return;
      masalah = e;
      req.unpipe(out);
      req.resume();
      out.destroy();
    };
    req.on("data", (c) => {
      ukuran += c.length;
      if (ukuran > batas) gagal(new Error(pesanBatas));
    });
    req.on("aborted", () => gagal(new Error("unggahan terputus")));
    req.on("error", gagal);
    out.on("error", gagal);
    out.on("finish", () => { selesai = true; });
    out.on("close", () => {
      if (masalah) return reject(masalah);
      if (!selesai || ukuran === 0) return reject(new Error("file kosong atau unggahan terputus"));
      resolve(ukuran);
    });
    req.pipe(out);
  });
}

function bacaRencanaTerbatas(req) {
  return new Promise((resolve, reject) => {
    const bagian = [];
    let ukuran = 0;
    req.on("data", (c) => {
      ukuran += c.length;
      if (ukuran <= BATAS_RENCANA) bagian.push(c);
    });
    req.on("end", () => {
      if (ukuran > BATAS_RENCANA) return reject(new Error("rencana edit melebihi 256 KB"));
      resolve(Buffer.concat(bagian).toString("utf8"));
    });
    req.on("aborted", () => reject(new Error("unggahan rencana edit terputus")));
    req.on("error", reject);
  });
}

function bacaInfoVideo(file, parser = infoVideoDariProbe, jenisMedia = "video MP4") {
  return new Promise((resolve, reject) => {
    const cli = path.join(renderDir, "node_modules", "@remotion", "cli", "remotion-cli.js");
    if (!fs.existsSync(cli)) return reject(new Error("paket render belum terpasang; jalankan PASANG_PAKET.bat atau pasang-paket.command"));
    const args = [
      cli, "ffprobe", "-v", "error", "-show_entries",
      "format=duration,format_name:stream=codec_type,width,height,avg_frame_rate,r_frame_rate:stream_tags=rotate:stream_side_data=rotation",
      "-of", "json", file,
    ];
    execFile(process.execPath, args, { cwd: renderDir, timeout: 120000, maxBuffer: 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => {
      if (err) {
        const detail = (stderr.trim().split(/\r?\n/).filter(Boolean).slice(-1)[0] || err.message).split(file).join("berkas");
        return reject(new Error(`${jenisMedia} tidak dapat diperiksa: ${detail}`));
      }
      let probe;
      try {
        probe = JSON.parse(stdout);
      } catch {
        return reject(new Error(`hasil pemeriksaan metadata ${jenisMedia} bukan JSON yang valid`));
      }
      try {
        resolve(parser(probe));
      } catch (e) {
        reject(e);
      }
    });
  });
}

async function pasangVideoBaru(sementara, tujuan) {
  try {
    await fs.promises.link(sementara, tujuan);
  } catch (e) {
    if (!["EPERM", "ENOSYS", "ENOTSUP", "EOPNOTSUPP", "EXDEV"].includes(e.code)) throw e;
    await fs.promises.copyFile(sementara, tujuan, fs.constants.COPYFILE_EXCL);
  }
  try {
    await fs.promises.unlink(sementara);
  } catch (e) {
    await fs.promises.unlink(tujuan);
    throw e;
  }
}

const editSibuk = new Set();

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
    if (url === "/edits.json") return kirimJson(res, daftarEditVideo());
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

  const editor = /^\/api\/edit\/([a-z0-9][a-z0-9-]*)\/(video|rencana|audio|kode|preview|render)$/.exec(url);
  if (editor && NAMA_EPISODE.test(editor[1])) {
    const nama = editor[1];
    const jenis = editor[2];
    const dir = path.join(editDir, nama);

    if (["video", "rencana", "audio", "kode"].includes(jenis) && metode === "PUT") {
      if (job.status === "jalan") return kirimJson(res, { ok: false, pesan: "tunggu render selesai atau batalkan dulu" }, 409);
      if (previewSibuk) return kirimJson(res, { ok: false, pesan: "preview sedang disiapkan, coba lagi sebentar" }, 409);
      if (editSibuk.has(nama)) return kirimJson(res, { ok: false, pesan: "proyek edit ini sedang disimpan" }, 409);
      editSibuk.add(nama);
      try {
        if (jenis === "video") {
          if (Number(req.headers["content-length"]) > BATAS_VIDEO) {
            req.resume();
            return kirimJson(res, { ok: false, pesan: "video melebihi batas 2 GB" }, 413);
          }
          const tujuan = path.join(dir, "sumber.mp4");
          if (fs.existsSync(tujuan) || fs.existsSync(path.join(dir, "info.json"))) {
            req.resume();
            return kirimJson(res, { ok: false, pesan: "proyek ini sudah memiliki video; gunakan nama proyek baru agar video tersimpan tidak tertimpa" }, 409);
          }
          if (!fs.existsSync(path.join(renderDir, "node_modules", "@remotion", "cli", "remotion-cli.js"))) {
            req.resume();
            return kirimJson(res, { ok: false, pesan: "paket render belum terpasang; jalankan PASANG_PAKET.bat atau pasang-paket.command" }, 503);
          }
          fs.mkdirSync(dir, { recursive: true });
          const sementara = path.join(dir, `unggah-${crypto.randomBytes(8).toString("hex")}.tmp`);
          let tahap = "unggah";
          let terpasang = false;
          try {
            const ukuran = await simpanVideoSementara(req, sementara);
            tahap = "periksa";
            const info = await bacaInfoVideo(sementara);
            tahap = "simpan";
            await pasangVideoBaru(sementara, tujuan);
            terpasang = true;
            simpanJsonAtomik(path.join(dir, "info.json"), info);
            return kirimJson(res, { ok: true, info, ukuranMB: +(ukuran / 1048576).toFixed(2) });
          } catch (e) {
            if (terpasang) fs.rmSync(tujuan, { force: true });
            const kode = e.code === "EEXIST" ? 409 : e.message.includes("2 GB") ? 413 : tahap === "periksa" ? 400 : 500;
            return kirimJson(res, { ok: false, pesan: e.message }, kode);
          } finally {
            fs.rmSync(sementara, { force: true });
          }
        }

        const info = bacaJson(path.join(dir, "info.json"));
        if (!info || !fs.existsSync(path.join(dir, "sumber.mp4"))) {
          req.resume();
          return kirimJson(res, { ok: false, pesan: "unggah video MP4 terlebih dahulu" }, 409);
        }

        if (jenis === "audio") {
          const berkas = String(query.get("nama") || "").toLowerCase();
          if (!NAMA_AUDIO.test(berkas)) {
            req.resume();
            return kirimJson(res, { ok: false, pesan: "nama audio harus huruf kecil/angka/-/_ dengan ekstensi .mp3, .wav, atau .m4a (contoh: musik.mp3)" }, 400);
          }
          const audio = bacaAudioProyek(dir);
          if (!audio[berkas] && Object.keys(audio).length >= MAKS_AUDIO) {
            req.resume();
            return kirimJson(res, { ok: false, pesan: `maksimal ${MAKS_AUDIO} audio per proyek` }, 409);
          }
          if (Number(req.headers["content-length"]) > BATAS_AUDIO) {
            req.resume();
            return kirimJson(res, { ok: false, pesan: "audio melebihi batas 200 MB" }, 413);
          }
          const audioDir = path.join(dir, "audio");
          fs.mkdirSync(audioDir, { recursive: true });
          const sementara = path.join(audioDir, `unggah-${crypto.randomBytes(8).toString("hex")}.tmp`);
          try {
            await simpanVideoSementara(req, sementara, BATAS_AUDIO, "audio melebihi batas 200 MB");
            const infoAudio = await bacaInfoVideo(sementara, infoAudioDariProbe, "audio");
            fs.renameSync(sementara, path.join(audioDir, berkas));
            simpanJsonAtomik(path.join(dir, "audio.json"), { ...audio, [berkas]: infoAudio });
            return kirimJson(res, { ok: true, berkas, info: infoAudio });
          } catch (e) {
            return kirimJson(res, { ok: false, pesan: e.message }, e.message.includes("200 MB") ? 413 : 400);
          } finally {
            fs.rmSync(sementara, { force: true });
          }
        }

        if (jenis === "kode") {
          const berkas = String(query.get("nama") || "");
          let teks;
          try {
            teks = (await bacaBody(req, BATAS_KODE)).toString("utf8");
          } catch (e) {
            return kirimJson(res, { ok: false, pesan: e.message }, 413);
          }
          const salah = validasiKodeEdit(berkas, teks);
          if (salah) return kirimJson(res, { ok: false, pesan: salah }, 400);
          const kodeDir = path.join(dir, "kode");
          // EditSaya.tsx memulai set kode baru agar berkas pendukung lama tidak ikut terbawa.
          if (berkas === KODE_UTAMA) fs.rmSync(kodeDir, { recursive: true, force: true });
          else if (!fs.existsSync(path.join(kodeDir, KODE_UTAMA))) {
            return kirimJson(res, { ok: false, pesan: "unggah EditSaya.tsx lebih dulu, lalu berkas pendukungnya" }, 409);
          }
          if (!fs.existsSync(path.join(kodeDir, berkas)) && daftarKodeProyek(dir).length >= MAKS_KODE_EDIT) {
            return kirimJson(res, { ok: false, pesan: `maksimal ${MAKS_KODE_EDIT} berkas kode per proyek` }, 409);
          }
          fs.mkdirSync(kodeDir, { recursive: true });
          fs.writeFileSync(path.join(kodeDir, berkas), teks);
          return kirimJson(res, { ok: true, berkas });
        }

        if (Number(req.headers["content-length"]) > BATAS_RENCANA) {
          req.resume();
          return kirimJson(res, { ok: false, pesan: "rencana edit melebihi 256 KB" }, 413);
        }
        let teks;
        try {
          teks = await bacaRencanaTerbatas(req);
        } catch (e) {
          return kirimJson(res, { ok: false, pesan: e.message }, 413);
        }
        let rencana;
        try {
          rencana = JSON.parse(teks);
        } catch {
          return kirimJson(res, { ok: false, pesan: "rencana edit bukan JSON yang valid" }, 400);
        }
        const salah = validasiRencana(rencana, info.durasiDtk, bacaAudioProyek(dir));
        if (salah) return kirimJson(res, { ok: false, pesan: salah }, 400);
        simpanJsonAtomik(path.join(dir, "rencana.json"), rencana);
        return kirimJson(res, { ok: true, jumlahGrafis: rencana.grafis.length });
      } finally {
        editSibuk.delete(nama);
      }
    }

    if ((jenis === "preview" || jenis === "render") && metode === "POST") {
      if (job.status === "jalan") return kirimJson(res, { ok: false, pesan: "tunggu render selesai atau batalkan dulu" }, 409);
      if (previewSibuk) return kirimJson(res, { ok: false, pesan: "preview sedang disiapkan, coba lagi sebentar" }, 409);
      if (editSibuk.has(nama)) return kirimJson(res, { ok: false, pesan: "proyek edit ini sedang disimpan" }, 409);
      const mode = query.get("mode") === "kode" ? "kode" : "edit";
      try {
        periksaEditVideo(nama, mode);
      } catch (e) {
        return kirimJson(res, { ok: false, pesan: e.message }, 400);
      }
      if (jenis === "render") {
        jalankanRender(nama, mode);
        return kirimJson(res, { ok: true, episode: nama, jenis: mode }, 202);
      }
      previewSibuk = true;
      try {
        await siapkanPreview(nama, mode);
        return kirimJson(res, { ok: true, preview });
      } catch (e) {
        return kirimJson(res, { ok: false, pesan: e.message }, 500);
      } finally {
        previewSibuk = false;
      }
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
