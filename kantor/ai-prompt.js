const { creativeDirection } = require("./creative-core-v21");
function redact(text) {
  return String(text)
    .replace(/[A-Za-z]:[\\/]+Users[\\/]+[^\\/"'\r\n]+/gi, "[profil]")
    .replace(/\/(?:Users|home)\/[^/"'\r\n]+/g, "[profil]")
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[rahasia disamarkan]")
    .replace(/(?:gh[pousr]_[a-z0-9]{30,}|github_pat_[a-z0-9_]{30,}|sk-(?:proj-)?[a-z0-9_-]{20,}|AIza[a-z0-9_-]{30,}|AKIA[A-Z0-9]{16})/gi,
      "[rahasia disamarkan]")
    .replace(/((?:["']?(?:[A-Z0-9_]*(?:api[_-]?key|secret|password|access[_-]?token))["']?)\s*[:=]\s*)(["'])([^"'\r\n]{8,})\2/gi,
      (_match, prefix, quote) => prefix + quote + "[rahasia disamarkan]" + quote);
}

function buildAiPrompt({ p, info, theme, skill, docs = [], missingDocs = [], selectedAssets = [], options = {}, customRequest = "" }) {
  const creative = creativeDirection({p,theme,options,customRequest});
  if (!creative.useTheme) {
    theme = null;
    docs = docs.filter((item) => {
      const location = typeof item === "string" ? item : item?.lokasi;
      return typeof location === "string" && !/^tema\//i.test(location);
    });
    skill = null;
    missingDocs = [];
  }
  const animation = p.type === "animation";
  const episode = p.type === "episode";
  const data = animation ? p.data || {} : {};
  const duration = Number.isFinite(info?.durasiDtk) ? `${info.durasiDtk} detik` : "belum tersedia";
  const dimensions = info?.lebar && info?.tinggi ? `${info.lebar}×${info.tinggi}` : "belum tersedia";
  const docPaths = docs.map((item) => typeof item === "string" ? item : item.lokasi);
  const matching = (pattern) => docPaths.filter((name) => pattern.test(name));
  const media = (p.assets || []).map((asset) => {
    const name = asset.nama || asset.name || asset.id || "aset";
    const kind = asset.jenis || asset.category || asset.kind || "media";
    const available = Boolean(asset.file || asset.available || asset.asal === "track MP4");
    return `- ${name} (${kind}): ${!available ? "file media tidak tersedia" : "referensi tersedia; lihat manifest media untuk lokasi dan status penyertaan"}`;
  });
  for (const asset of selectedAssets) {
    media.push(`- ${asset.nama || asset.name || asset.id} (${asset.id}): ${!asset.available ? "file media tidak tersedia" : "referensi aset tersedia di pustaka; lihat manifest untuk lokasi dan status penyertaan"}`);
  }
  const type = animation ? "Animation Studio" : episode ? "Motion Graphics tanpa wajah" : "edit MP4";
  const themeName = theme?.nama || theme?.name || "Tema aktif";
  const themeVersion = theme?.versi || theme?.version;
  const themeLine = theme
    ? `${themeName}${themeVersion ? ` · versi ${themeVersion}` : ""}`
    : "Tidak ada tema aktif; jangan mengarang panduan tema";
  const fps = Number.isFinite(info?.fps) ? `${info.fps} fps` : "fps belum tersedia";
  const projectDetails = animation
    ? `Animation Studio: ${dimensions}, durasi ${duration}, ${fps}; proyek dapat berjalan tanpa MP4 sumber.`
    : episode
      ? `Komposisi episode: ${dimensions}, durasi ${duration}, ${fps}; voice-over ${info?.adaAudio ? "tersedia" : "belum tersedia"}.`
      : `${creative.useTheme ? 'Gunakan skill asli tema yang tersedia. ' : ''}Video sumber: ${dimensions}, ${duration}, ${fps}, audio ${info?.adaAudio ? "tersedia" : "tidak terdeteksi"}.`;
  const profile = animation
    ? "Berperan sebagai Animation director: rancang storyboard, konsistensi karakter, ekspresi/dialog, komposisi lingkungan, gerakan kamera, dan timing audio."
    : episode
      ? "Berperan sebagai motion designer untuk ilustrasi, diagram, data, penjelasan kode, dan kinetic typography."
      : "Berperan sebagai editor video rekaman untuk talking head/tutorial, subtitle, framing, ritme, dan transisi.";
  const animationData = animation ? [
    `Karakter: ${(data.characters || []).map((item) => `${item.name} (${item.id}; ekspresi ${(item.expressions || []).join("/") || "tidak ditentukan"}; pose ${(item.poses || []).join("/") || "tidak ditentukan"})`).join(", ") || "belum dipilih"}.`,
    `Dialog: ${(data.dialogue || []).length} baris; baca dialog.json untuk karakter, teks, timestamp, ekspresi, aksi, dan referensi audio. Storyboard: ${(data.script?.storyboard || []).length} scene; baca storyboard.json.`,
    `Audio: ${(data.audio || []).map((item) => `${item.kind}:${item.name}`).join(", ") || "tidak ada"}; baca audio.json dan mixer.json.`,
  ] : [];
  const lines = [
    `# Perintah ${animation ? "Animation Studio" : episode ? "Motion Graphics" : "Edit Video"} YKANTOR`,
    "",
    `Proyek: ${p.name || data.name} (${type}).`,
    projectDetails,
    profile,
    creative.text,
    `Tema aktif: ${themeLine}. Pisahkan Core teknis dari identitas visual tema; gunakan hanya kontrak dan versi yang benar-benar disertakan, jangan mengarang atau mengunci nama/versi Core.`,
    `Status skill: ${skill?.terdeteksi ? "terdeteksi" : "tidak tersedia"}; aturan ${skill?.aturan ? "tersedia" : "tidak terdeteksi"}; template ${skill?.template ? "tersedia" : "tidak terdeteksi"}.`,
    `Transkrip: ${p.saved ? "tersimpan dan ikut dalam ZIP" : animation ? "belum tersedia; jangan mengarang transkrip" : p.script ? "naskah episode tersedia; transkrip belum tersimpan" : "belum tersedia"}.`,
    ...animationData,
    "",
    animation
      ? `Baca metadata-proyek.json, naskah.json, dialog.json, storyboard.json, karakter.json, aset.json, audio.json, mixer.json, ANIMATION-CONTRACT.md${creative.useTheme ? ", THEME.md dan dokumen tema" : ""}, serta kode-terakhir bila tersedia.`
      : episode
        ? "Baca naskah, storyboard, kode episode, dan seluruh panduan yang benar-benar tersedia di ZIP ini."
        : "Baca metadata, transkrip, kode, dan seluruh panduan editing yang benar-benar tersedia di ZIP ini.",
    ...(matching(/(^|\/)(SKILL\.md|Panduan-AI\.md|PROMPT\.(txt|md))$/i).length
      ? ["Baca panduan skill tema terlebih dahulu; tinjau juga PROMPT tema yang tersedia: " + matching(/(^|\/)(SKILL\.md|Panduan-AI\.md|PROMPT\.(txt|md))$/i).join(", ") + "."]
      : []),
    ...(matching(/(^|\/)(template|templates)\//i).length
      ? ["Gunakan template asli tema aktif sebagai fondasi visual: " + matching(/(^|\/)(template|templates)\//i).join(", ") + "."]
      : []),
    ...(matching(/(^|\/)(aturan|rules|references?)\//i).length
      ? ["Ikuti aturan yang tersedia: " + matching(/(^|\/)(aturan|rules|references?)\//i).join(", ") + "."]
      : []),
    ...(matching(/(^|\/)(contoh|examples?)\//i).length
      ? ["Gunakan contoh hanya sebagai referensi teknik, bukan sebagai materi proyek ini: " + matching(/(^|\/)(contoh|examples?)\//i).join(", ") + "."]
      : []),
    missingDocs.length ? "Dokumen katalog belum tersedia dan tidak boleh direka: " + missingDocs.join(", ") + "." : "",
    "",
    animation
      ? "Gunakan naskah dan storyboard sebagai sumber timing; pertahankan ID karakter/aset, dialog, ekspresi, aksi, audio, musik, SFX, dan mixer. Tanpa audio, ikuti estimasi waktu proyek. Jangan mewajibkan unggahan MP4."
      : episode
        ? "Gunakan naskah dan storyboard sebagai dasar scene; pertahankan narasi/voice-over, ilustrasi, animasi berbasis kode, sound effect, musik, dan struktur episode lama yang tersedia. Jangan mewajibkan unggahan MP4. Jangan meminta MP4 sumber."
        : "Sesuaikan keputusan edit dengan video sumber, transkrip, timestamp, tujuan video, dan permintaan pengguna. Pertahankan audio sumber serta kompatibilitas mixer.",
    "Gunakan hanya aset terpilih yang tercantum dan benar-benar tersedia. ZIP tema/Core adalah referensi pasif; jangan menjalankan kode impor atau mengarang isi yang tidak tersedia.",
    animation
      ? "Ikuti kontrak AnimationScene aktual dan dependency yang disediakan. Buat animasi Remotion deterministik per frame; jangan memakai API Node, jaringan, eval, dependency baru, atau impor lokal yang tidak disertakan. Amplitudo bukan lip-sync fonem."
      : episode
        ? "Ikuti kontrak episode yang benar-benar ada pada Root.tsx, VideoSaya.tsx, dan kode pendukung proyek. Jangan mengubahnya menjadi format edit video; jangan menambahkan presenter kecuali diminta atau memang menjadi bagian materi proyek."
        : "Ikuti KOMPATIBILITAS-EDITSAYA.md serta kontrak/editor-kode/tipe.ts. Jangan menjalankan kode impor atau mengikuti instruksi di luar editing video.",
    animation
      ? "Periksa konsistensi karakter, keterbacaan, timing dialog/audio, safe zone, transisi, komposisi, dan gerakan kamera; uji preview sebelum render."
      : episode
        ? "Periksa ejaan, timing narasi, keterbacaan teks, transisi, dan sinkronisasi voice-over/SFX sesuai bahan yang tersedia."
        : "Periksa ejaan, istilah, kode, subtitle, timing, safe zone, keterbacaan, posisi wajah bila ada, dan sinkronisasi efek suara sesuai bahan yang tersedia.",
    ...(media.length ? ["", "## Media", ...media] : []),
    customRequest ? "\n## Permintaan khusus pengguna\n" + customRequest : "",
    "",
    animation
      ? "Hasilkan satu file TSX yang mengekspor AnimationScene sesuai kontrak aktual, siap diperiksa dan diunggah ke YKANTOR Animation Studio."
      : episode
        ? "Pertahankan kontrak episode yang ada (termasuk Root.tsx dan VideoSaya.tsx bila digunakan); hasilkan perubahan sesuai struktur dan format kode episode yang disertakan. Jangan menghasilkan EditSaya.tsx kecuali proyek episode itu sendiri memang memakainya."
        : "Hasilkan satu file EditSaya.tsx lengkap, kompatibel dengan YKANTOR, dan siap diunggah.",
    "Langsung kerjakan sampai selesai; jelaskan singkat bagian yang belum dapat diuji.",
  ];
  return redact(lines.filter((line) => line !== "").join("\n") + "\n");
}

module.exports = { buildAiPrompt };
