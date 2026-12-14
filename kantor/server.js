// Server lokal Kantorin. Tanpa paket tambahan.
// - Melayani halaman dashboard di folder ini
// - Menerima naskah dan voice-over ke kantorin/inbox/<episode>
// - Menjalankan cek-inbox, siapkan-episode, dan render Remotion
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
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
const proyekV2 = require("./project-v2");
const animationStudio = require("./animation-studio");
const transkripV2 = require("./transcript-v2");
const tiketPaket = new Map();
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
  ".mjs": "text/javascript; charset=utf-8",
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
    .filter((e) => e.isDirectory() && NAMA_EPISODE.test(e.name) && !fs.existsSync(path.join(editDir,e.name,".preview")))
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
        revisi: history(rootDir,e.name).list().at(-1)?.id,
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

function siapkanEditVideo(nama, mode = "edit", session) {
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
  const folder=path.join(editDir,nama);
  const aset={};
  for(const a of v22.assets(folder)){
    if(!fs.existsSync(path.join(renderDir,"public/aset-v22",a.hash+path.extname(a.nama).toLowerCase().replace(".jpeg",".jpg"))))throw Error("Aset "+a.id+" hilang. Impor ulang tema "+a.tema);
    aset[a.id]="aset-v22/"+a.hash+path.extname(a.nama).toLowerCase().replace(".jpeg",".jpg");
  }
  const revisi=bacaJson(path.join(folder,".preview"))?.id || history(rootDir,nama).list().at(-1)?.id || "awal";
  const mix=mixer.savedMix(folder,mode,nama);
  simpanJsonAtomik(path.join(editDir,"aktif.json"),{nama,mode,revisi,aset,mix,session,tema:bacaJson(path.join(folder,"tema.json"))?.gaya});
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
  transkripV2.stopAll();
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
  let animationEntry = null;

  try {
    setStatus("animator", "kerja", `menyiapkan ${nama}`);
    let kode;
    if(prosesPreview){
      const closing=prosesPreviewSelesai;
      matikanPreview();
      await tungguPreviewTutup(closing);
    }
    const editor = ENTRY_EDIT[jenis];
    if (editor) {
      const info = siapkanEditVideo(nama, jenis);
      job.revisi=bacaJson(path.join(editDir,"aktif.json")).revisi;
      catat(`Video ${info.lebar}x${info.tinggi}, ${info.fps} fps, ${info.durasiDtk} detik.`);
    } else if (jenis === "animation") {
      animationEntry = animationStudio.prepare(rootDir, nama);
      catat(`Animation Studio ${animationEntry.project.format.width}x${animationEntry.project.format.height}, ${animationEntry.project.format.fps} fps, ${animationEntry.project.format.durationSeconds} detik.`);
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
    const berkas = namaHasil(editor ? `${editor.awalan}-${nama}` : jenis === "animation" ? `animation-${nama}` : nama);
    job.tahap = "render";
    job.output = berkas;
    setStatus("animator", "kerja", "render 0%");

    let terakhir = -1;
    const perintah = editor || animationEntry ? "npx" : "npm";
    const args = editor
      ? ["remotion", "render", editor.entry, editor.composition]
      : animationEntry
        ? ["remotion", "render", animationEntry.entry, animationEntry.composition]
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

async function siapkanPreview(nama, jenis = "episode", session) {
  if (prosesPreview && (ENTRY_EDIT[jenis] || preview.jenis !== jenis || preview.episode !== nama || preview.status === "mematikan")) {
    const selesai = prosesPreviewSelesai;
    if (preview.status !== "mematikan") matikanPreview();
    await tungguPreviewTutup(selesai);
  }
  const log = [];
  const catat = (b) => {
    log.push(b);
    if (log.length > 40) log.shift();
  };
  let previewEntry = "src/index.preview-v2.ts";
  if (ENTRY_EDIT[jenis]) {
    const info = siapkanEditVideo(nama, jenis, session);
    catat(`Video ${info.lebar}x${info.tinggi}, ${info.fps} fps, ${info.durasiDtk} detik.`);
  } else if (jenis === "animation") {
    const ready = animationStudio.prepare(rootDir, nama);
    previewEntry = ready.entry;
    catat(`Animation Studio ${ready.project.format.width}x${ready.project.format.height}, ${ready.project.format.fps} fps.`);
  } else {
    let kode = await jalankan("node", ["cek-inbox.js"], rootDir, catat);
    if (kode === 0) kode = await jalankan("node", ["siapkan-episode.js", nama], rootDir, catat);
    if (kode !== 0) throw new Error("gagal menyiapkan episode untuk preview");
    proyekV2.previewEpisode(renderDir);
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
  args.push(ENTRY_EDIT[jenis]?.entry || previewEntry);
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
    if(/^v22-[a-f0-9]{32}$/.test(nama) && fs.existsSync(path.join(editDir,nama,".preview"))){
      fs.rmSync(path.join(editDir,nama),{recursive:true,force:true});
    }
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
const mixer = require("./mixer");
const {history} = require("./versi");
const v22 = require("./rute-v22").routes(rootDir,bacaBody,kirimJson,
  name => editSibuk.has(name) || previewSibuk || job.status==="jalan" ||
    ["jalan","membatalkan"].includes(transkripV2.status("edit:"+name).status),
  async (name,mode)=>{
    previewSibuk=true;
    try { await siapkanPreview(name,mode); }
    finally { previewSibuk=false; }
  },kirimVideo);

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

function kirimVideo(req, res, file, mime=MIME[".mp4"]) {
  const st = fs.statSync(file);
  const range = req.headers.range;
  const kepala = { "Content-Type": mime, "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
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

async function simpanSetelanSafeZone(file, settings) {
  // Studio may briefly hold its static file open on Windows while reading it.
  const temp = path.join(renderDir, ".safe-zone-" + crypto.randomBytes(8).toString("hex") + ".tmp");
  try {
    await fs.promises.writeFile(temp, JSON.stringify(settings, null, 2) + "\n", { flag: "wx" });
    for (let attempt = 0; ; attempt++) {
      try { await fs.promises.rename(temp, file); return; }
      catch (error) {
        if (!["EBUSY", "EPERM", "EACCES"].includes(error.code) || attempt >= 15) throw error;
        await new Promise((resolve) => setTimeout(resolve, 50 + (attempt % 3) * 17));
      }
    }
  } finally {
    await fs.promises.rm(temp, { force: true });
  }
}

async function tanganiV2(req, res, cocok, query) {
  const [, jenis, nama, aksi] = cocok;
  const metode = req.method || "GET";
  const gagal = (pesan, kode = 400) => kirimJson(res, { ok: false, pesan }, kode);
  const proyek = proyekV2.project(rootDir, jenis, nama);
  if (!proyek) return gagal("Proyek tidak ditemukan.", 404);
  const key = jenis + ":" + nama;
  const hist=jenis==="edit"?history(rootDir,nama):null;
  if(hist && metode!=="GET" && (v22.locked(nama)||editSibuk.has(nama)))return gagal("Proyek sedang disimpan.",409);
  function saveTranscript(value){
    if(hist && (v22.locked(nama)||editSibuk.has(nama)))throw Error("Proyek sedang disimpan.");
    hist?.capture("Versi awal");
    simpanJsonAtomik(tujuan,hist?{...value,sourceHash:mixer.sourceHash(hist.dir)}:value);
    hist?.capture("Transkrip");
  }
  const tujuan = path.join(proyek.dir, "transkrip-v2.json");
  const status = () => transkripV2.status(key);
  const baca = async () => JSON.parse((await bacaBody(req, 4 * 1024 * 1024)).toString("utf8"));
  if (metode === "POST" && aksi === "prompt") {
    const data = await baca();
    if (!data || typeof data !== "object" || Array.isArray(data)) return gagal("Data perintah tidak valid.");
    if (data.request != null && (typeof data.request !== "string" || data.request.length > 12000)) return gagal("Permintaan editing terlalu panjang.");
    const creative = proyek.type === "animation" ? proyek.data?.creative : proyek.creative;
    return kirimJson(res, { ok: true, prompt: proyekV2.aiPrompt(rootDir, proyek, {
      creative, request: data.request, full: data.full === true, video: data.video === true,
      audio: data.audio === true, aset: data.aset === true,
    }) });
  }
  if (metode === "GET" && aksi === "transkrip") {
    return kirimJson(res, { ok: true, transkrip: proyek.saved, job: status(), adaAudio: Boolean(proyek.source) });
  }
  if (metode === "GET" && /^(txt|srt|json)$/.test(aksi)) {
    if (!proyek.saved) return gagal("Simpan transkrip terlebih dahulu.", 404);
    res.writeHead(200, { "Content-Type": aksi === "json" ? "application/json; charset=utf-8" : "text/plain; charset=utf-8",
      "Content-Disposition": 'attachment; filename="' + nama + '.' + aksi + '"', "Cache-Control": "no-store" });
    return res.end(transkripV2.formatTranscript(proyek.saved, aksi));
  }
  if (metode === "GET" && aksi === "paket") {
    const token = query.get("tiket");
    const tiket = tiketPaket.get(token);
    if (!tiket || tiket.key !== key || tiket.expiry < Date.now()) return gagal("Tiket ekspor sudah kedaluwarsa.", 404);
    tiketPaket.delete(token);
    if(hist && hist.list().at(-1)?.id!==tiket.options.revisi)return gagal("Versi berubah. Ekspor ulang.",409);
    if (jenis === "edit" && editSibuk.has(nama)) return gagal("Tunggu penyimpanan proyek selesai.", 409);
    if (jenis === "edit") editSibuk.add(nama);
    try { return await proyekV2.download(rootDir, res, proyek, tiket.options); }
    finally { if (jenis === "edit") editSibuk.delete(nama); }
  }
  if (metode === "POST" && aksi === "paket") {
    const data = await baca();
    if (data.manual != null && (typeof data.manual !== "string" || data.manual.length > 200000)) return gagal("Naskah manual terlalu panjang.");
    if (data.request != null && (typeof data.request !== "string" || data.request.length > 12000)) return gagal("Permintaan editing terlalu panjang.");
    for (const [token, item] of tiketPaket) if (item.expiry < Date.now()) tiketPaket.delete(token);
    if (tiketPaket.size >= 100) return gagal("Terlalu banyak ekspor menunggu, coba lagi nanti.", 429);
    const token = crypto.randomBytes(24).toString("hex");
    const creative = proyek.type === "animation" ? proyek.data?.creative : proyek.creative;
    tiketPaket.set(token, { key, expiry: Date.now() + 60000,
      options: { revisi: hist?.capture("Versi awal")?.id, creative, aset:data.aset===true, manual: data.manual, request: data.request, full: data.full === true, video: data.video === true, audio: data.audio === true } });
    return kirimJson(res, { ok: true, url: "/api/v2/" + jenis + "/" + nama + "/paket?tiket=" + token });
  }
  if (metode === "POST" && aksi === "batal") return kirimJson(res, { ok: true, job: transkripV2.stop(key) });
  if (metode === "PUT" && aksi === "transkrip") {
    if (["jalan", "membatalkan"].includes(status().status)) return gagal("Tunggu proses Whisper selesai.", 409);
    const data = transkripV2.transcript(await baca());
    saveTranscript(data);
    return kirimJson(res, { ok: true, transkrip: data });
  }
  if (metode === "POST" && aksi === "generate") {
    if (!proyek.source) return gagal(jenis === "episode" ? "Episode belum memiliki voice-over." : "Video sumber tidak memiliki trek audio.", 422);
    if (job.status === "jalan") return gagal("Tunggu render selesai sebelum memulai Whisper.", 409);
    const { model, bahasa } = await baca();
    const original = fs.statSync(proyek.source);
    const started = transkripV2.start(key, {
      source: proyek.source, model, language: bahasa,
      modelDir: process.env.YKANTOR_WHISPER_MODELS || path.join(rootDir, ".ykantor-models"),
      save: (data) => {
        const current = fs.statSync(proyek.source);
        if (current.ino !== original.ino || current.mtimeMs !== original.mtimeMs ||
            current.size !== original.size || !proyekV2.project(rootDir, jenis, nama)) {
          throw new Error("Audio sumber berubah. Jalankan transkripsi ulang.");
        }
        saveTranscript(data);
      },
    });
    return kirimJson(res, { ok: true, job: started }, 202);
  }
  return gagal("Aksi tidak ditemukan.", 404);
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

  if (url === "/api/v2/safe-zone") {
    const file = path.join(renderDir, "public", "safe-zone-v2.json");
    const defaults = { aktif: false, preset: "tiktok", margin: { atas: 10, kanan: 18, bawah: 23, kiri: 6 } };
    if (metode === "GET") return kirimJson(res, bacaJson(file) || defaults);
    if (metode === "PUT") {
      try {
        const { aktif, preset, margin } = JSON.parse((await bacaBody(req, 4096)).toString("utf8"));
        if (typeof aktif !== "boolean" || !["tiktok", "reels", "shorts", "custom"].includes(preset) ||
            !margin || !["atas", "kanan", "bawah", "kiri"].every((key) => Number.isFinite(margin[key]) && margin[key] >= 0 && margin[key] <= 45) ||
            margin.atas + margin.bawah > 80 || margin.kiri + margin.kanan > 80) {
          throw new Error("Margin harus 0–45% per sisi dan menyisakan area minimal 20%.");
        }
        const settings = { aktif, preset, margin: { atas: margin.atas, kanan: margin.kanan, bawah: margin.bawah, kiri: margin.kiri } };
        await simpanSetelanSafeZone(file, settings);
        return kirimJson(res, settings);
      } catch (e) {
        return kirimJson(res, { ok: false, pesan: e.message }, 400);
      }
    }
    return kirimJson(res, { ok: false, pesan: "Aksi tidak ditemukan." }, 404);
  }

  const sound=/^\/api\/mixer-audio\/([a-z0-9][a-z0-9-]{0,39})\/([a-z0-9_-]+\.(wav|mp3|m4a))$/.exec(url);
  if(sound && metode==="GET"){
    const file=path.join(editDir,sound[1],"audio",sound[2]);
    if(!fs.existsSync(file))return kirimJson(res,{pesan:"Audio tidak ada."},404);
    return kirimVideo(req,res,file,{wav:"audio/wav",mp3:"audio/mpeg",m4a:"audio/mp4"}[sound[3]]);
  }
  const mx=/^\/api\/mixer\/([a-z0-9][a-z0-9-]{0,39})\/(edit|kode)\/(load|listen|save|meter|close)$/.exec(url);
  if(mx && metode==="POST"){
    const [,name,mode,action]=mx;
    try{
      const body=JSON.parse((await bacaBody(req,512*1024)).toString()||"{}");
      const active=()=>bacaJson(path.join(editDir,"aktif.json"));
      if(action==="close"){
        if(body.session && preview.mixerSession===body.session && active()?.session===body.session && preview.episode===name)matikanPreview();
        return kirimJson(res,{ok:true});
      }
      const result=await mixer.handle({root:rootDir,name,mode,action,body,
        busy:()=>previewSibuk||job.status==="jalan"||editSibuk.has(name)||v22.locked(name),
        analysis:async revision=>{
          if(job.status!=="selesai"||job.episode!==name||job.jenis!==mode||job.revisi!==revision)throw Error("Render versi tersimpan ini lewat Preview & Render dahulu.");
          return mixer.measure(path.join(hasilDir,job.output));
        },
        listen:async mix=>{
          previewSibuk=true;
          try{
            if(!body.session||preview.mixerSession!==body.session||preview.episode!==name||preview.jenis!==mode||preview.status!=="siap"){
              await siapkanPreview(name,mode,crypto.randomUUID());
            }
            const session=active().session;
            preview.mixerSession=session;
            simpanJsonAtomik(path.join(renderDir,"public/mixer-preview.json"),{session,mix});
            return {session};
          }finally{previewSibuk=false;}
        }});
      return kirimJson(res,result);
    }catch(error){return kirimJson(res,{pesan:error.message},400);}
  }
  if(url==="/zip-v22.js" && metode==="GET"){
    res.writeHead(200,{"Content-Type":"text/javascript"});
    return fs.createReadStream(path.join(renderDir,"node_modules/client-zip/index.js")).pipe(res);
  }
  if(url.startsWith("/api/v22/")){
    try{return await v22.handle(req,res,url);}
    catch(e){return kirimJson(res,{ok:false,pesan:e.message},400);}
  }
  const v2 = /^\/api\/v2\/(edit|episode|animation)\/([a-z0-9][a-z0-9-]{0,39})\/(paket|prompt|transkrip|generate|batal|txt|srt|json)$/.exec(url);
  if (v2) {
    try { return await tanganiV2(req, res, v2, query); }
    catch (e) {
      if (res.headersSent) return res.destroy();
      return kirimJson(res, { ok: false, pesan: e.message }, 400);
    }
  }

  if (url === "/api/animation/catalog" && metode === "GET") {
    const themes = require("./aset-v22").library(rootDir).list().map((theme) => ({
      id: theme.id, version: String(theme.versi), name: theme.nama, category: theme.kategori || "Lainnya",
      supportedModes: Array.isArray(theme.supportedModes) ? theme.supportedModes : null,
      compatibility: Array.isArray(theme.supportedModes) ? "declared" : "unknown", archived: !!theme.arsip,
    }));
    return kirimJson(res, { ok: true, themes, assets: animationStudio.catalog(rootDir) });
  }
  if (url === "/api/animation" && metode === "GET") return kirimJson(res, { ok: true, projects: animationStudio.list(rootDir) });
  if (url === "/api/animation" && metode === "POST") {
    try {
      const data = JSON.parse((await bacaBody(req, 300 * 1024)).toString("utf8"));
      const project = animationStudio.create(rootDir, data);
      return kirimJson(res, { ok: true, project }, 201);
    } catch (error) { return kirimJson(res, { ok: false, pesan: error.message }, 400); }
  }
  if (url === "/api/animation/example" && metode === "POST") {
    try { return kirimJson(res, { ok: true, project: animationStudio.createExample(rootDir) }, 201); }
    catch (error) { return kirimJson(res, { ok: false, pesan: error.message }, 400); }
  }
  const animationRoute = /^\/api\/animation\/([a-z0-9][a-z0-9-]{0,39})(?:\/(code|audio|preview|render))?$/.exec(url);
  if (animationRoute) {
    const [, id, action] = animationRoute;
    try {
      if (metode === "GET" && !action) {
        const project = animationStudio.project(rootDir, id);
        if (!project) return kirimJson(res, { ok: false, pesan: "Proyek tidak ditemukan." }, 404);
        return kirimJson(res, { ok: true, project: project.data, transcript: project.saved });
      }
      if (metode === "PUT" && !action) {
        const data = JSON.parse((await bacaBody(req, 300 * 1024)).toString("utf8"));
        return kirimJson(res, { ok: true, project: animationStudio.save(rootDir, id, data) });
      }
      if (metode === "PUT" && action === "code") {
        const source = (await bacaBody(req, animationStudio.constants.MAX_CODE)).toString("utf8");
        return kirimJson(res, { ok: true, ...animationStudio.saveCode(rootDir, id, source) });
      }
      if (metode === "PUT" && action === "audio") {
        const kind = query.get("kind") || "sfx";
        const name = query.get("name") || "audio.wav";
        const bytes = await bacaBody(req, animationStudio.constants.MAX_AUDIO);
        const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ykantor-animation-audio-"));
        try {
          const tempFile = path.join(tempDir, "audio" + path.extname(name).toLowerCase());
          fs.writeFileSync(tempFile, bytes, { flag: "wx" });
          const info = await bacaInfoVideo(tempFile, infoAudioDariProbe, "audio");
          return kirimJson(res, { ok: true, audio: animationStudio.saveAudio(rootDir, id, kind, name, bytes, info) }, 201);
        } finally { fs.rmSync(tempDir, { recursive: true, force: true }); }
      }
      if (metode === "POST" && (action === "preview" || action === "render")) {
        if (job.status === "jalan" || previewSibuk) return kirimJson(res, { ok: false, pesan: "Tunggu pekerjaan render/preview lain selesai." }, 409);
        animationStudio.prepare(rootDir, id);
        if (action === "render") {
          jalankanRender(id, "animation");
          return kirimJson(res, { ok: true, project: id, jenis: "animation" }, 202);
        }
        previewSibuk = true;
        try {
          await siapkanPreview(id, "animation");
          return kirimJson(res, { ok: true, preview });
        } finally { previewSibuk = false; }
      }
      return kirimJson(res, { ok: false, pesan: "Aksi Animation Studio tidak ditemukan." }, 404);
    } catch (error) { return kirimJson(res, { ok: false, pesan: error.message }, 400); }
  }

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
  const creativeRoute = /^\/api\/episode\/([a-z0-9][a-z0-9-]*)\/creative$/.exec(url);
  if (creativeRoute && NAMA_EPISODE.test(creativeRoute[1])) {
    const nama = creativeRoute[1];
    const dir = path.join(inboxDir, nama);
    const file = path.join(dir, "creative.json");
    if (metode === "GET") return kirimJson(res, { ok: true, creative: bacaJson(file) || { mode: "auto", brief: "", theme: null, assets: [] } });
    if (metode !== "PUT") return kirimJson(res, { ok: false, pesan: "Gunakan GET atau PUT untuk arah visual." }, 405);
    try {
      const input = JSON.parse((await bacaBody(req, 128 * 1024)).toString("utf8"));
      if (!input || typeof input !== "object" || Array.isArray(input)) throw Error("Data arah visual tidak valid.");
      const mode = input.mode;
      if (!["auto", "theme", "custom"].includes(mode)) throw Error("Pilih Otomatis (AI), Pilih Tema, atau Custom.");
      if (typeof (input.brief ?? "") !== "string" || (input.brief || "").length > 2000) throw Error("Arahan visual maksimal 2.000 karakter.");
      const brief = String(input.brief || "").trim();
      if (mode === "custom" && !brief) throw Error("Isi arahan visual Custom terlebih dahulu.");
      let theme = null;
      if (input.theme != null) {
        if (!input.theme || typeof input.theme.id !== "string" || typeof input.theme.version !== "string" ||
            !input.theme.id || !input.theme.version || input.theme.id.length > 100 || input.theme.version.length > 100) throw Error("Pilihan tema tidak valid.");
        theme = { id: input.theme.id, version: input.theme.version };
      }
      const themes = require("./aset-v22").library(rootDir).list();
      if (mode === "theme") {
        const selected = themes.find((item) => item.id === theme?.id && String(item.versi) === theme?.version);
        if (!selected || selected.arsip) throw Error("Tema Motion Graphics tidak ditemukan atau diarsipkan; pilih tema lain.");
        if (!Array.isArray(selected.supportedModes) || !selected.supportedModes.includes("motion"))
          throw Error("Tema belum menyatakan kompatibilitas Motion Graphics. Pilih tema yang mendukung motion.");
      }
      if (!Array.isArray(input.assets || []) || (input.assets || []).length > 100) throw Error("Maksimal 100 aset terpilih.");
      const seenAssets = new Set();
      const assets = (input.assets || []).map((ref) => {
        if (!ref || typeof ref.id !== "string" || !/^[a-f0-9]{64}$/.test(ref.hash || "")) throw Error("Referensi aset harus memiliki ID dan hash SHA-256.");
        const matches = themes.flatMap((item) => (item.aset || []).map((asset) => ({ theme: item, asset })))
          .filter(({ theme: owner, asset }) => asset.id === ref.id && asset.hash === ref.hash &&
            (!ref.themeId || owner.id === ref.themeId) && (!ref.themeVersion || String(owner.versi) === String(ref.themeVersion)));
        if (matches.length !== 1) throw Error(`Aset ${ref.id} tidak ditemukan atau ID-nya ambigu.`);
        const { theme: owner, asset } = matches[0];
        const key = `${asset.id}@${asset.hash}@${owner.id}@${owner.versi}`;
        if (seenAssets.has(key)) throw Error("Aset terpilih duplikat.");
        seenAssets.add(key);
        const ext = path.extname(asset.nama || "").toLowerCase().replace(".jpeg", ".jpg");
        if (!/^\.(svg|png|webp|jpg|wav|mp3|m4a|woff2?|ttf|otf)$/.test(ext)) throw Error(`Format aset ${asset.nama} tidak didukung.`);
        const media = path.join(rootDir, "render-video", "public", "aset-v22", asset.hash + ext);
        if (!fs.existsSync(media)) throw Error(`File aset ${asset.nama} tidak tersedia; impor ulang tema/pustaka aset.`);
        return { id: asset.id, hash: asset.hash, name: asset.nama, category: asset.kategori || asset.tipe || "asset",
          themeId: owner.id, themeVersion: String(owner.versi) };
      });
      const creative = { mode, brief, theme, assets };
      fs.mkdirSync(dir, { recursive: true });
      simpanJsonAtomik(file, creative);
      return kirimJson(res, { ok: true, creative });
    } catch (error) { return kirimJson(res, { ok: false, pesan: error.message }, 400); }
  }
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

  const hapusEdit = /^\/api\/edit\/([a-z0-9][a-z0-9-]*)$/.exec(url);
  if (hapusEdit && metode === "DELETE" && NAMA_EPISODE.test(hapusEdit[1])) {
    const nama = hapusEdit[1];
    if(v22.locked(nama))return kirimJson(res,{ok:false,pesan:"Tunggu penyimpanan."},409);
    if (job.status === "jalan") return kirimJson(res, { ok: false, pesan: "tunggu render selesai atau batalkan dulu" }, 409);
    if (previewSibuk) return kirimJson(res, { ok: false, pesan: "preview sedang disiapkan, coba lagi sebentar" }, 409);
    if (preview.status !== "mati" && preview.episode === nama && ["edit", "kode"].includes(preview.jenis)) {
      return kirimJson(res, { ok: false, pesan: "tutup preview proyek ini terlebih dahulu" }, 409);
    }
    if (editSibuk.has(nama)) return kirimJson(res, { ok: false, pesan: "proyek edit ini sedang disimpan" }, 409);
    const dir = path.join(editDir, nama);
    if (!fs.existsSync(dir) || !fs.lstatSync(dir).isDirectory()) {
      return kirimJson(res, { ok: false, pesan: "proyek edit tidak ditemukan" }, 404);
    }
    try {
      history(rootDir,nama).capture("Sebelum penghapusan");
      fs.rmSync(dir, { recursive: true, force: false });
      return kirimJson(res, { ok: true, nama });
    } catch (e) {
      return kirimJson(res, { ok: false, pesan: `gagal menghapus proyek: ${e.message}` }, 500);
    }
  }

  if (url === "/api/edit/info" && metode === "POST") {
    if (job.status === "jalan") {
      req.resume();
      return kirimJson(res, { ok: false, pesan: "info video bisa diperiksa setelah render selesai" }, 409);
    }
    if (Number(req.headers["content-length"]) > BATAS_VIDEO) {
      req.resume();
      return kirimJson(res, { ok: false, pesan: "video melebihi batas 2 GB" }, 413);
    }
    const cli = path.join(renderDir, "node_modules", "@remotion", "cli", "remotion-cli.js");
    if (!fs.existsSync(cli)) {
      req.resume();
      return kirimJson(res, { ok: false, pesan: "paket render belum terpasang; jalankan PASANG_PAKET.bat atau pasang-paket.command" }, 503);
    }
    let sementaraDir;
    try {
      sementaraDir = fs.mkdtempSync(path.join(os.tmpdir(), "ykantor-info-"));
      const videoSementara = path.join(sementaraDir, "sumber.mp4");
      await simpanVideoSementara(req, videoSementara);
      const info = await bacaInfoVideo(videoSementara);
      return kirimJson(res, { ok: true, info });
    } catch (e) {
      const kode = e.message.includes("2 GB") ? 413 : 400;
      return kirimJson(res, { ok: false, pesan: e.message }, kode);
    } finally {
      if (sementaraDir) {
        try {
          fs.rmSync(sementaraDir, { recursive: true, force: true });
        } catch {}
      }
    }
  }

  const editor = /^\/api\/edit\/([a-z0-9][a-z0-9-]*)\/(video|rencana|audio|kode|preview|render)$/.exec(url);
  if (editor && NAMA_EPISODE.test(editor[1])) {
    const nama = editor[1];
    const jenis = editor[2];
    let dir = path.join(editDir, nama);

    if (["video", "rencana", "audio", "kode"].includes(jenis) && metode === "PUT") {
      if (job.status === "jalan") return kirimJson(res, { ok: false, pesan: "tunggu render selesai atau batalkan dulu" }, 409);
      if (previewSibuk) return kirimJson(res, { ok: false, pesan: "preview sedang disiapkan, coba lagi sebentar" }, 409);
      if (preview.status !== "mati" && preview.episode === nama && ["edit", "kode"].includes(preview.jenis))
        return kirimJson(res, { ok: false, pesan: "tutup preview proyek ini terlebih dahulu, lalu unggah ulang" }, 409);
      if (editSibuk.has(nama)) return kirimJson(res, { ok: false, pesan: "proyek edit ini sedang disimpan" }, 409);
      const batch=req.headers["x-ykantor-batch"];
      const token=batch||v22.begin(nama);
      dir=v22.session(nama,token).stage;
      const success=(data)=>{
        if(!batch)v22.finish(nama,token);
        return kirimJson(res,data);
      };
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
            return success({ ok: true, info, ukuranMB: +(ukuran / 1048576).toFixed(2) });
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
            return success({ ok: true, berkas, info: infoAudio });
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
          return success({ ok: true, berkas });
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
        return success({ ok: true, jumlahGrafis: rencana.grafis.length });
      } finally {
        editSibuk.delete(nama);
        if(!batch && v22.locked(nama))v22.discard(nama,token);
      }
    }

    if ((jenis === "preview" || jenis === "render") && metode === "POST") {
      if (job.status === "jalan") return kirimJson(res, { ok: false, pesan: "tunggu render selesai atau batalkan dulu" }, 409);
      if (previewSibuk) return kirimJson(res, { ok: false, pesan: "preview sedang disiapkan, coba lagi sebentar" }, 409);
      if (editSibuk.has(nama)) return kirimJson(res, { ok: false, pesan: "proyek edit ini sedang disimpan" }, 409);
      if(v22.locked(nama))return kirimJson(res,{ok:false,pesan:"Tunggu penyimpanan selesai."},409);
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
