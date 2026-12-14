const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const { Readable } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const transkrip = require("./transcript-v2");

const codeName = /^[a-z][a-z0-9_-]{0,39}\.tsx?$/i;
const audioName = /^[a-z0-9][a-z0-9_-]*\.(mp3|wav|m4a)$/i;
const json = (value) => JSON.stringify(value, null, 2) + "\n";

function redact(text) {
  return text
    .replace(/[A-Za-z]:[\\\\/]+Users[\\\\/]+[^\\/"\x27\r\n]+/gi,"[profil]")
    .replace(/\/(?:Users|home)\/[^/"\x27\r\n]+/g,"[profil]")
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[rahasia disamarkan]")
    .replace(/(?:gh[pousr]_[a-z0-9]{30,}|github_pat_[a-z0-9_]{30,}|sk-(?:proj-)?[a-z0-9_-]{20,}|AIza[a-z0-9_-]{30,}|AKIA[A-Z0-9]{16})/gi,
      "[rahasia disamarkan]")
    .replace(/((?:["']?(?:[A-Z0-9_]*(?:api[_-]?key|secret|password|access[_-]?token))["']?)\s*[:=]\s*)(["'])([^"'\r\n]{8,})\2/gi,
      (_match, prefix, quote) => prefix + quote + "[rahasia disamarkan]" + quote);
}

function regular(root, relative) {
  const file = path.resolve(root, relative);
  try {
    const actual = fs.realpathSync(file);
    const inside = path.relative(root, actual);
    if (inside.startsWith("..") || path.isAbsolute(inside) || inside !== path.relative(root, file)) return null;
    return fs.statSync(actual).isFile() ? actual : null;
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
    throw error;
  }
}

function read(root, file) {
  const source = regular(root, file);
  return source ? JSON.parse(fs.readFileSync(source, "utf8")) : null;
}

function project(root, type, name) {
  if (type === "animation") return require("./animation-studio").project(root, name);
  const base = type === "episode" ? "inbox" : "render-video/public/video-edit";
  const dir = path.join(root, base, name);
  if (!fs.existsSync(dir) || fs.realpathSync(dir) !== dir || !fs.statSync(dir).isDirectory()) return null;
  const episode = type === "episode";
  const script = episode ? read(dir, "naskah.json") : null;
  const info = episode ? null : read(dir, "info.json");
  const video = episode ? null : regular(dir, "sumber.mp4");
  if (episode ? !script : !info || !video) return null;
  const duration = episode ? read(dir, "durasi.json") : null;
  const creative = episode ? read(dir, "creative.json") || { mode: "auto", brief: "", theme: null, assets: [] } : null;
  const voice = episode ? ["wav", "mp3", "m4a"].map((ext) => regular(dir, "voice." + ext)).find(Boolean) : null;
  const assets = [];
  if (video) assets.push({ nama: "sumber.mp4", jenis: "video", file: video, durasiDtk: info.durasiDtk });
  if (info?.adaAudio) assets.push({ nama: "audio-sumber.mka", jenis: "audio", file: null, durasiDtk: info.durasiDtk, asal: "track MP4" });
  if (voice) assets.push({ nama: path.basename(voice), jenis: "audio", file: voice, durasiDtk: duration?.durasi_dtk ?? null });
  if (!episode) {
    for (const [name, details] of Object.entries(read(dir, "audio.json") || {}).sort(([a], [b]) => a.localeCompare(b))) {
      const file = audioName.test(name) && regular(dir, "audio/" + name);
      if (file) assets.push({ nama: name, jenis: "audio", file, durasiDtk: details?.durasiDtk ?? null });
    }
  }
  return { dir, type, name, script, info, duration, assets, creative,
    selectedAssets: episode ? creative.assets || [] : read(dir, "aset-v22.json") || [],
    source: voice || (info?.adaAudio ? video : null), saved: read(dir, "transkrip-v2.json") };
}

function estimateScript(p) {
  if (!Array.isArray(p.script?.scenes) || !p.script.scenes.length) return [];
  const scenes = p.script.scenes;
  const weights = scenes.map((item) => (item.narasi || "").replace(/\s+/g, "").length + 12);
  const total = weights.reduce((a, b) => a + b, 0);
  const last = scenes.at(-1);
  const estimated = scenes.every((s) => Number.isFinite(s.estimasi_mulai_dtk) && Number.isFinite(s.estimasi_durasi_dtk));
  const explicit = scenes.every((s) => Number.isFinite(s.mulai_dtk));
  const audio = p.duration?.durasi_dtk;
  const duration = audio ?? (estimated ? last.estimasi_mulai_dtk + last.estimasi_durasi_dtk : total / 15);
  let sum = 0;
  const starts = scenes.map((s, i) => {
    const value = explicit ? s.mulai_dtk : audio == null && estimated ? s.estimasi_mulai_dtk : sum * duration / total;
    sum += weights[i];
    return i === 0 ? Math.max(0, value) : value;
  });
  for (let i = 1; i < starts.length; i++) starts[i] = Math.max(starts[i], starts[i - 1] + 0.2);
  return scenes.map((s, i) => ({ mulai: starts[i], selesai: Math.max(starts[i] + 0.2, starts[i + 1] ?? duration),
    teks: s.narasi || "", perkiraan: !explicit }));
}

function safeArchiveName(name) {
  return typeof name === "string" && !!name && !name.startsWith("/") && !name.includes("\\") &&
    !/[\0-\x1f]/.test(name) && name.split("/").every((part) => part && part !== "." && part !== "..");
}

function sensitiveName(name) {
  const parts = String(name).toLowerCase().split("/");
  const base = parts.at(-1) || "";
  return parts.some((part) => [".git", ".svn", "node_modules", "__pycache__", ".venv", "venv", ".ssh", "credentials", "secrets"].includes(part) || part.startsWith(".env")) ||
    /\.(pem|p12|pfx|key|keystore)$/i.test(base) || ["id_rsa", "id_ed25519"].includes(base);
}

function skillState(theme) {
  const docs = theme?.dokumen || [];
  const files = docs.map((item) => String(item.lokasi || "").toLowerCase().split("/"));
  const has = (test) => files.some(test);
  const detected = has((parts) => ["skill.md", "panduan-ai.md"].includes(parts.at(-1)));
  return {
    terdeteksi: detected,
    aturan: has((parts) => parts.slice(0, -1).some((part) => ["aturan", "rules", "references", "reference"].includes(part))),
    contoh: has((parts) => parts.slice(0, -1).some((part) => ["contoh", "examples", "example"].includes(part))),
    template: has((parts) => parts.slice(0, -1).some((part) => ["template", "templates"].includes(part)) || parts.at(-1) === "editsaya.tsx"),
    jumlahDokumen: docs.length,
  };
}

const compatibility = [
  "# EditSaya.tsx di ykantor",
  "",
  "Unggah EditSaya.tsx terlebih dahulu, lalu file .ts/.tsx pendukung. Unggahan EditSaya.tsx memulai satu set kode baru.",
  "Ekspor komponen bernama EditSaya dan impor EditProps dari ../tipe. Properti: video (URL), info, audio, nama.",
  "Setiap audio[namaFile] memiliki src dan durasiDtk. Gunakan nama aset persis seperti yang tercantum.",
  "Ekspor pengaturan secara opsional untuk lebar, tinggi, fps, atau durasiDtk.",
  "Gunakan React dan Remotion lokal. Pertahankan kontrak proyek, sinkronisasi audio, dan waktu sumber dalam detik.",
  "Baca manifest dan periksa apakah timestamp berasal dari sumber atau perkiraan naskah sebelum menggunakannya.",
].join("\n");

const { buildAiPrompt } = require("./ai-prompt");

function selectedAssetsForPrompt(root, selected, options = {}) {
  return (selected || []).map((item) => {
    const name = item.nama || item.name || item.id;
    const ext = path.extname(name || "").toLowerCase().replace(".jpeg", ".jpg");
    const available = /^[a-f0-9]{64}$/.test(item.hash || "") && !!regular(root, "render-video/public/aset-v22/" + item.hash + ext);
    return { id: item.id, nama: name, available, included: available && (options.aset === true || options.full === true) };
  });
}

function aiPrompt(root, p, options = {}) {
  if (p.type === "animation") {
    const data = p.data || {};
    const creative = options.creative || data.creative || { mode: data.theme ? "theme" : "auto", brief: "", theme: data.theme };
    const themes = read(root, ".ykantor-v22/tema.json") || [];
    const selection = creative.mode === "theme" ? (creative.theme || data.theme) : null;
    const activeTheme = selection && themes.find((item) => item.id === selection.id && String(item.versi) === String(selection.version));
    const theme = activeTheme || (creative.mode === "theme" && data.theme?.supportedModes ? data.theme : null);
    const skill = skillState(theme);
    const docs = ["ANIMATION-CONTRACT.md", "kontrak/contract.ts"];
    const missingDocs = [];
    for (const item of theme?.dokumen || []) {
      if (!item || !safeArchiveName(item.lokasi) || sensitiveName(item.lokasi) || item.lokasi.startsWith("preview/")) continue;
      const source = /^[a-f0-9]{64}$/.test(item.hash || "") ? regular(root, ".ykantor-v22/dokumen/" + item.hash) : null;
      if (!source) { missingDocs.push(item.lokasi); continue; }
      if (item.binary !== true || options.aset === true || options.full === true) docs.push("tema/" + item.lokasi);
    }
    const selectedAssets = (data.assets || []).map((item) => ({
      id: item.id, nama: item.name, available: Boolean(regular(root, `render-video/public/${item.url}`)),
      included: options.full === true || options.aset === true,
    }));
    const animationProject = { ...p, name: data.name || p.name, type: "animation", data: { ...data, creative } };
    return buildAiPrompt({ p: animationProject, info: p.info, theme, skill, docs, missingDocs, selectedAssets,
      options: { ...options, creative }, customRequest: String(options.request ?? data.request ?? "").trim() });
  }
  const episode = p.type === "episode";
  const creative = episode ? (options.creative || p.creative || { mode: "auto", brief: "", theme: null, assets: [] }) : null;
  const tema = episode ? null : read(p.dir, "tema.json");
  const catalog = read(root, ".ykantor-v22/tema.json") || [];
  const selection = episode && creative.mode === "theme" ? creative.theme : tema;
  const catalogTheme = selection && catalog.find((item) => item.id === selection.id && String(item.versi) === String(selection.version ?? selection.versi));
  const theme = catalogTheme || (!episode ? tema : null);
  const skill = skillState(theme);
  const missingDocs = [];
  const docs = [];
  for (const item of (creative?.mode === "theme" || !episode ? theme?.dokumen : []) || []) {
    if (!item || !safeArchiveName(item.lokasi) || sensitiveName(item.lokasi) || item.lokasi.startsWith("preview/")) continue;
    const source = /^[a-f0-9]{64}$/.test(item.hash || "") ? regular(root, ".ykantor-v22/dokumen/" + item.hash) : null;
    if (!source) { missingDocs.push(item.lokasi); continue; }
    if (item.binary !== true || options.aset === true || options.full === true) docs.push("tema/" + item.lokasi);
  }
  const script = estimateScript(p);
  const info = p.info || {
    durasiDtk: script.length ? script.at(-1).selesai + 1.2 : null,
    lebar: 1080, tinggi: 1920, fps: 60, adaAudio: Boolean(p.source),
    catatan: "Perkiraan untuk komposisi episode bawaan. Kode khusus dapat menetapkan metadata lain.",
  };
  const selectedAssets = selectedAssetsForPrompt(root, episode ? p.selectedAssets || creative.assets : read(p.dir, "aset-v22.json"), options);
  return buildAiPrompt({ p: { ...p, ...(episode ? { creative } : {}) }, info, theme, skill, docs, missingDocs, selectedAssets,
    options: episode ? { ...options, creative } : options, customRequest: String(options.request || "").trim() });
}

function packageEntries(root, p, options) {
  if (p.type === "animation") return require("./animation-studio").packageEntries(root, p, options);
  const entries = [];
  let redacted = 0;
  const add = (name, input) => {
    const clean = redact(input);
    if (clean !== input) redacted++;
    entries.push({ name, input: clean });
  };
  const file = (source, name, binary = false) => {
    if (!source || !safeArchiveName(name) || sensitiveName(name)) return;
    if (binary || name.startsWith("media/")) entries.push({ name, file: source, size: fs.statSync(source).size });
    else add(name, fs.readFileSync(source, "utf8"));
  };
  const media = p.assets.map(({ file: source, ...asset }) => {
    const included = asset.jenis === "video" ? options.video : options.audio;
    const entry = included ? "media/" + asset.nama : null;
    if (entry && source) file(source, entry);
    return { ...asset, bytes: source ? fs.statSync(source).size : null, paket: entry && source ? entry : null };
  });
  const episode = p.type === "episode";
  const tema = !episode && read(p.dir, "tema.json");
  const creative = episode
    ? (options.creative || p.creative || { mode: "auto", brief: "", theme: null, assets: [] })
    : (options.creative || { mode: tema ? "theme" : "source", brief: "" });
  const catalog = read(root, ".ykantor-v22/tema.json") || [];
  const selection = episode ? (creative.mode === "theme" ? creative.theme : null) : tema;
  const activeTheme = selection && catalog.find((item) => item.id === selection.id && String(item.versi) === String(selection.version ?? selection.versi));
  const themeData = episode ? activeTheme : activeTheme || tema;
  const activeSkill = skillState(themeData);
  const customRequest = String(options.request || "").trim();
  const script = estimateScript(p);
  const info = p.info || {
    durasiDtk: script.length ? script.at(-1).selesai + 1.2 : null,
    lebar: 1080, tinggi: 1920, fps: 60, adaAudio: Boolean(p.source),
    catatan: "Perkiraan untuk komposisi episode bawaan. Kode khusus dapat menetapkan metadata lain.",
  };
  add("metadata.json", json(info));
  add("creative.json", json({ mode: creative.mode, brief: creative.brief || "",
    theme: creative.mode === "theme" ? (episode ? creative.theme : tema && { id: tema.id, version: String(tema.versi) }) : null }));
  add("aset.json", json(media));
  if (p.script) add("naskah.json", json({ naskah: p.script, timestamp: script }));
  if (p.saved) {
    for (const format of ["txt", "srt", "json"]) add("transkrip." + format, transkrip.formatTranscript(p.saved, format));
  } else {
    add("transkrip.txt", "Belum ada transkrip tersimpan.\n");
    add("transkrip.srt", "");
    add("transkrip.json", json({ status: "belum tersedia", segmen: [] }));
  }
  if (options.manual?.trim()) add("naskah-manual.txt", options.manual.trim() + "\n");
  if (customRequest) add("permintaan-editing.txt", customRequest + "\n");
  if (!p.script && !p.saved && !options.manual?.trim()) {
    add("naskah.json", json({ timestamp: [], catatan: "Belum ada naskah atau transkrip untuk proyek ini." }));
  }
  if (episode) {
    for (const name of fs.readdirSync(p.dir).filter((name) => codeName.test(name) && name !== "index.ts")) {
      file(regular(p.dir, name), "kode-terakhir/" + name);
    }
  } else {
    const kode = path.join(p.dir, "kode");
    if (fs.existsSync(kode)) {
      for (const name of fs.readdirSync(kode).filter((name) => codeName.test(name))) {
        file(regular(p.dir, "kode/" + name), "kode-terakhir/" + name);
      }
    }
    file(regular(p.dir, "rencana.json"), "rencana-edit-video.json");
  }
  const selected = episode ? p.selectedAssets || creative.assets || [] : read(p.dir, "aset-v22.json") || [];
  const selectedAssets = selectedAssetsForPrompt(root, selected, options);
  const selectedManifest = selected.map((item) => {
    const name = item.nama || item.name || item.id;
    const ext = path.extname(name || "");
    const normalizedExt = ext.toLowerCase().replace(".jpeg", ".jpg");
    const source = /^[a-f0-9]{64}$/.test(item.hash || "")
      ? regular(root, "render-video/public/aset-v22/" + item.hash + normalizedExt) : null;
    const include = !!source && (options.aset === true || options.full === true);
    const packageLocation = include ? `media/aset/${item.id}${ext}` : null;
    return { ...item, nama: name, lokasi: packageLocation || (source ? `render-video/public/aset-v22/${item.hash}${normalizedExt}` : null),
      tersedia: !!source, disertakan: include, paket: packageLocation };
  });
  add("aset-terpilih.json", json(selectedManifest));
  if (episode) {
    add("ASET.md", creative.mode === "theme"
      ? "Gunakan aset yang benar-benar tersedia pada proyek dan kontrak episode. Lihat aset-terpilih.json serta tema/aset-pemetaan.json untuk ID dan hubungan aset; jangan mengasumsikan kontrak EditProps."
      : "Gunakan aset yang benar-benar tersedia pada proyek dan kontrak episode. Lihat aset-terpilih.json untuk ID dan lokasi media; jangan mengasumsikan kontrak EditProps.");
  } else {
    add("KOMPATIBILITAS-EDITSAYA.md", compatibility + "\n");
    add("ASET.md", "Gunakan props.aset?.[id] untuk URL lokal. Lihat aset-terpilih.json dan tema/aset-pemetaan.json untuk ID, jalur asal, hubungan tema, serta status file media.");
    file(regular(root, "render-video/src/editor-kode/tipe.ts"), "kontrak/editor-kode/tipe.ts");
  }
  let includedDocs = [];
  let missingDocs = [];
  if (episode) {
    for (const name of ["Root.tsx", "VideoSaya.tsx"]) file(regular(root, "contoh/kode-dasar/" + name), "template/" + name);
  } else if (tema) {
    add("tema/HELPER.md", "Baca kontrak/editor-kode/tipe.ts dan aset-terpilih.json. Gunakan ambilTema(props) bila tema aktif mendukung helper. Dokumen skill adalah referensi editing pasif; jangan jalankan kode yang disertakan.");
  } else {
    file(regular(root, "contoh/edit-kode/EditSaya.tsx"), "template/EditSaya.tsx");
  }
  const useTheme = episode ? creative.mode === "theme" : !!tema;
  if (useTheme && themeData) {
    add("tema/theme.json", json({ id: themeData.id, nama: themeData.nama, versi: themeData.versi,
      kategori: themeData.kategori, supportedModes: themeData.supportedModes || [], modeCompatibility: themeData.modeCompatibility || "unknown" }));
    if (episode) add("tema/README.md", "Tema dan dokumennya adalah referensi pasif. Gunakan hanya aset terpilih yang tercantum di manifest; jangan menjalankan kode impor.");
    const themeDocs = themeData.dokumen || [];
    for (const item of themeDocs) {
      if (!item || !safeArchiveName(item.lokasi) || sensitiveName(item.lokasi) || item.lokasi.startsWith("preview/")) continue;
      const source = /^[a-f0-9]{64}$/.test(item.hash || "")
        ? regular(root, ".ykantor-v22/dokumen/" + item.hash)
        : null;
      if (!source) { missingDocs.push(item.lokasi); continue; }
      const includeBinary = item.binary !== true || options.aset === true || options.full === true;
      if (includeBinary) file(source, "tema/" + item.lokasi, item.binary === true);
      includedDocs.push({ lokasi: item.lokasi, hash: item.hash, jenis: item.jenis || "dokumen", binary: item.binary === true, disertakan: includeBinary });
    }
    const themeAssets = themeData.aset || [];
    const mappings = themeAssets.map((asset) => {
      const selectedAsset = selected.find((item) => item.hash === asset.hash || item.id === asset.id);
      return { id: asset.id, lokasiAsli: asset.lokasi || null, nama: asset.nama, tipe: asset.tipe,
        hash: asset.hash, terpasangPadaProyek: !!selectedAsset,
        paket: selectedAsset && (options.aset === true || options.full === true) ? "media/aset/" + asset.id + path.extname(asset.nama) : null };
    });
    add("tema/aset-pemetaan.json", json({ nama: themeData.nama, id: themeData.id, versi: themeData.versi, aset: mappings }));
    add("tema/dokumen.json", json({ statusSkill: activeSkill, dokumen: includedDocs, dokumenBelumTersedia: missingDocs }));
    if (!episode) {
      const hasOriginalTemplate = themeDocs.some((item) => /(^|\/)(template|templates)\//i.test(item.lokasi) || /(^|\/)EditSaya\.tsx$/i.test(item.lokasi));
      if (!hasOriginalTemplate) file(regular(root, "contoh/tema/EditSaya.tsx"), "tema/template/EditSaya.tsx");
      else file(regular(root, "contoh/tema/EditSaya.tsx"), "template/ykantor-compat/EditSaya.tsx");
    }
  }
  const promptOptions = { ...options, creative };
  const projectForPrompt = episode ? { ...p, creative } : p;
  const sharedPrompt = buildAiPrompt({
    p: projectForPrompt, info, theme: useTheme ? themeData : null, skill: activeSkill,
    docs: includedDocs.filter((item) => item.disertakan).map((item) => "tema/" + item.lokasi), missingDocs, selectedAssets,
    options: promptOptions, customRequest,
  });
  add("00-BACA-SAYA-DULU.md", sharedPrompt);
  add("PROMPT-AI.md", sharedPrompt);
  if (!episode) file(regular(root,"contoh/aset/EditSaya.tsx"),"contoh-aset/EditSaya.tsx");
  if(options.aset || options.full)for(const item of selected){
    const name = item.nama || item.name;
    const ext = path.extname(name || "");
    const source=regular(root,"render-video/public/aset-v22/"+item.hash+ext.toLowerCase().replace(".jpeg",".jpg"));
    if(!source)throw Error("Impor ulang aset "+item.id);
    file(source,"media/aset/"+item.id+ext);
  }
  if(!episode){
    const mixer=require("./mixer");
    add("mixer.json",json(read(p.dir,"mixer.json")||{versi:1}));
    add("dukungan-mixer.json",json({kode:mixer.contract(p.dir),json:!!regular(p.dir,"rencana.json")}));
    add("MIXER.md","Gunakan EditProps.mixer?.gain(kanal, volumeAsli, muted) sekali per trek pada waktu output. Kanal sumber, musik, sfx. Deklarasikan mixerV1 linear hanya jika waktu sama, atau output untuk cut/speed. Daftarkan sumber yang diputar kode di mixerTracks. Jangan gandakan klip mixer.");
    file(regular(root,"contoh/mixer/EditSaya.tsx"),"contoh-mixer/EditSaya.tsx");
    file(regular(root,"render-video/src/mixer.ts"),"kontrak/mixer.ts");
  }
  add("manifest.json", json({
    revisi:options.revisi, asetDisertakan:!!options.aset,
    versi: 2, proyek: p.name, jenis: p.type, diekspor: new Date().toISOString(),
    skill: { aktif: !!activeSkill.terdeteksi, nama: activeTheme?.nama || null, status: activeSkill },
    paket: options.full === true ? "lengkap" : "ringan",
    creative: { mode: creative.mode, brief: creative.brief || "",
      theme: creative.mode === "theme" ? (episode ? creative.theme : tema && { id: tema.id, version: String(tema.versi) }) : null },
    media: { video: options.video === true, audio: options.audio === true },
    berkasDisamarkan: redacted,
    daftar: [...entries.map((entry) => entry.name), "manifest.json"].sort(),
  }));
  return entries;
}

async function download(root, response, p, options) {
  const { makeZip, predictLength } = await import("../render-video/node_modules/client-zip/index.js");
  let temp;
  const abort = new AbortController();
  const stop = () => abort.abort();
  response.once("close", stop);
  try {
    if (options.audio && p.type === "edit" && p.source) {
      temp = await fs.promises.mkdtemp(path.join(os.tmpdir(), "ykantor-paket-"));
      const audio = path.join(temp, "audio-sumber.mka");
      try {
        await promisify(execFile)(process.env.YKANTOR_FFMPEG || "ffmpeg",
          ["-nostdin", "-v", "error", "-i", p.source, "-map", "0:a:0", "-c:a", "copy", audio],
          { windowsHide: true, timeout: 120000, signal: abort.signal });
      } catch (error) {
        if (abort.signal.aborted) return;
        throw new Error(error.code === "ENOENT" ?
          "FFmpeg dibutuhkan untuk menyertakan trek audio MP4. Lihat YKANTOR-V2.md." :
          "Trek audio asli tidak dapat disalin dari MP4.");
      }
      p = { ...p, assets: p.assets.map((item) => item.asal === "track MP4" ? { ...item, file: audio } : item) };
    }
    const entries = packageEntries(root, p, options);
    async function* inputs() {
      for (const { file, ...entry } of entries) {
        if (!file) {
          yield entry;
          continue;
        }
        const stream = fs.createReadStream(file);
        try { yield { ...entry, input: stream }; } finally { stream.destroy(); }
      }
    }
    const size = predictLength(entries);
    response.writeHead(200, { "Content-Type": "application/zip", "Content-Length": String(size),
      "Content-Disposition": 'attachment; filename="' + p.name + '-paket-ai.zip"', "Cache-Control": "no-store" });
    await pipeline(Readable.fromWeb(makeZip(inputs())), response);
  } finally {
    response.off("close", stop);
    if (temp) await fs.promises.rm(temp, { recursive: true, force: true });
  }
}

function previewEpisode(renderDir) {
  const ts = require("../render-video/node_modules/typescript");
  const file = path.join(renderDir, "src", "Root.tsx");
  const original = fs.readFileSync(file, "utf8");
  const tree = ts.createSourceFile(file, original, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let preview = original;
  for (const node of [...tree.statements].reverse()) {
    if (!ts.isImportDeclaration(node) || node.moduleSpecifier.text !== "remotion") continue;
    preview = preview.slice(0, node.moduleSpecifier.getStart(tree)) + '"./studio-remotion.v2"' +
      preview.slice(node.moduleSpecifier.getEnd());
  }
  fs.writeFileSync(path.join(renderDir, "src", "Root.preview-v2.tsx"), preview);
  fs.writeFileSync(path.join(renderDir, "src", "index.preview-v2.ts"),
    'import { registerRoot } from "remotion";\nimport { Root } from "./Root.preview-v2";\nregisterRoot(Root);\n');
}

module.exports = { project, packageEntries, estimateScript, download, previewEpisode, aiPrompt, buildAiPrompt };
