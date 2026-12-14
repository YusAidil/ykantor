/* Dashboard Kantorin: membaca /status.json dan /episodes.json lalu menggerakkan ruangan. */

const AGEN = [
  { id: "riset", nama: "Riset", tugas: "nyari topik", warna: "#4ade80", baju: "#2f8f5b", rambut: "#2a1d1a", kulit: "#e0ac80", layar: layarRiset, hiasan: hiasanRiset },
  { id: "naskah", nama: "Naskah", tugas: "nulis", warna: "#7aa2f7", baju: "#4a6bc4", rambut: "#1c1424", kulit: "#d9a574", layar: layarNaskah, hiasan: hiasanNaskah, kacamata: true },
  { id: "animator", nama: "Animator", tugas: "render", warna: "#a78bfa", baju: "#7a5ad8", rambut: "#3b2417", kulit: "#c89468", layar: layarAnimator, hiasan: hiasanAnimator },
  { id: "admin", nama: "Admin", tugas: "posting", warna: "#fbbf24", baju: "#c8901a", rambut: "#2a1d1a", kulit: "#e6b896", layar: layarAdmin, hiasan: hiasanAdmin, cepol: true, lebar: true },
  { id: "pandu", nama: "Pandu", tugas: "asisten", warna: "#2dd4bf", baju: "#1f9c8c", rambut: "#222a3a", kulit: "#dcae86", layar: layarPandu, hiasan: hiasanPandu, lebar: true },
];

const LABEL = { nunggu: "MENUNGGU", antre: "ANTRE", siap: "SIAP", kerja: "BEKERJA", selesai: "SELESAI", error: "GAGAL" };
const STATUS_VALID = Object.keys(LABEL);
const LEBAR_PROGRES = 72;

/* ---------- Layar monitor per agent ---------- */
function layarRiset(c) {
  return `<rect x="204" y="96" width="40" height="4" rx="2" fill="${c}" opacity=".85"/>
    <rect x="204" y="104" width="26" height="3" rx="1.5" fill="#3a4075"/>
    <polyline points="204,136 218,128 230,131 244,118 258,122 276,104" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="276" cy="104" r="3.5" fill="#fff"/>`;
}
function layarNaskah(c) {
  return `<g>
    <rect class="bar" x="204" y="96" width="70" height="5" rx="2.5" fill="${c}" opacity=".9"/>
    <rect class="bar" x="204" y="106" width="56" height="5" rx="2.5" fill="${c}" opacity=".9"/>
    <rect class="bar" x="204" y="116" width="66" height="5" rx="2.5" fill="${c}" opacity=".9"/>
    <rect class="bar" x="204" y="126" width="40" height="5" rx="2.5" fill="${c}" opacity=".9"/>
  </g>`;
}
function layarAnimator(c) {
  return `<polygon points="232,96 232,118 250,107" fill="${c}"/>
    <rect x="204" y="128" width="${LEBAR_PROGRES}" height="6" rx="3" fill="#232a5c"/>
    <rect id="progres-animator" class="progres" x="204" y="128" width="0" height="6" rx="3" fill="${c}"/>`;
}
function layarAdmin(c) {
  let kotak = "";
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6; i++) {
      const aktif = i === 3 && j === 1;
      kotak += `<rect x="${204 + i * 12.5}" y="${96 + j * 13}" width="10" height="9" rx="2" fill="${aktif ? c : "#232a5c"}"/>`;
    }
  return `${kotak}<path d="M244,138 l0,-13 m-6,6 l6,-6 l6,6" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function layarPandu(c) {
  return `<rect x="204" y="96" width="50" height="14" rx="7" fill="#232a5c"/>
    <rect x="228" y="116" width="52" height="14" rx="7" fill="${c}" opacity=".85"/>
    <circle cx="214" cy="103" r="2" fill="#8a93b8"/><circle cx="221" cy="103" r="2" fill="#8a93b8"/><circle cx="228" cy="103" r="2" fill="#8a93b8"/>`;
}

/* ---------- Hiasan dinding per agent ---------- */
function hiasanRiset() {
  return `<rect x="30" y="22" width="110" height="68" rx="5" fill="#5b4630" stroke="#3a2c1e" stroke-width="3"/>
    <rect x="42" y="34" width="26" height="22" fill="#fde68a"/><rect x="76" y="32" width="26" height="22" fill="#86efac" transform="rotate(4 89 43)"/>
    <rect x="108" y="36" width="22" height="22" fill="#fda4af"/><rect x="52" y="62" width="30" height="18" fill="#93c5fd" transform="rotate(-3 67 71)"/>
    <path d="M70,56 L90,62 L112,60" stroke="#c0392b" stroke-width="1.5" fill="none"/>`;
}
function hiasanNaskah() {
  const buku = ["#c0392b", "#f4b942", "#3b82f6", "#10b981", "#a78bfa", "#f97316"];
  let b = "";
  buku.forEach((w, i) => (b += `<rect x="${36 + i * 13}" y="${32 + (i % 2) * 3}" width="10" height="${24 - (i % 2) * 3}" fill="${w}"/>`));
  buku.forEach((w, i) => (b += `<rect x="${36 + i * 13}" y="${66 + (i % 3) * 2}" width="10" height="${20 - (i % 3) * 2}" fill="${buku[(i + 2) % 6]}"/>`));
  return `<rect x="26" y="22" width="100" height="72" rx="4" fill="#2a2144" stroke="#3c3260" stroke-width="3"/>
    <rect x="30" y="58" width="92" height="4" fill="#3c3260"/>${b}`;
}
function hiasanAnimator() {
  return `<rect x="34" y="40" width="82" height="52" rx="4" fill="#1a1a2e" stroke="#4a4a70" stroke-width="3"/>
    <rect x="30" y="24" width="90" height="18" rx="3" fill="#25254a"/>
    <polygon points="38,24 52,24 44,42 30,42" fill="#e8ecff"/><polygon points="62,24 76,24 68,42 54,42" fill="#e8ecff"/><polygon points="86,24 100,24 92,42 78,42" fill="#e8ecff"/>
    <text x="75" y="76" text-anchor="middle" font-size="16" font-weight="800" fill="#a78bfa" font-family="Segoe UI, Arial">RENDER</text>`;
}
function hiasanAdmin() {
  return `<circle cx="78" cy="56" r="32" fill="#f4f1e8" stroke="#3a3560" stroke-width="5"/>
    <line x1="78" y1="56" x2="78" y2="34" stroke="#1a1a2e" stroke-width="3" stroke-linecap="round"/>
    <line x1="78" y1="56" x2="94" y2="62" stroke="#1a1a2e" stroke-width="3" stroke-linecap="round"/><circle cx="78" cy="56" r="3" fill="#1a1a2e"/>`;
}
function hiasanPandu() {
  return `<circle cx="78" cy="56" r="30" fill="#16a34a"/>
    <path d="M62,52 q16,-22 32,0 q-4,14 -16,16 q-12,-2 -16,-16z" fill="#bbf7d0"/>
    <circle cx="71" cy="54" r="2.5" fill="#06351a"/><circle cx="85" cy="54" r="2.5" fill="#06351a"/><path d="M73,61 q5,4 10,0" stroke="#06351a" stroke-width="2" fill="none"/>`;
}

/* ---------- Ruangan ---------- */
function ruangSvg(a) {
  const lantai = [175, 200, 225].map((y) => `<line x1="0" x2="320" y1="${y}" y2="${y}" stroke="rgba(0,0,0,.25)"/>`).join("");
  const kacamata = a.kacamata
    ? `<circle cx="-4" cy="80" r="7.5" fill="none" stroke="#e8ecff" stroke-width="1.6"/><circle cx="12" cy="80" r="7.5" fill="none" stroke="#e8ecff" stroke-width="1.6"/><line x1="3.5" y1="80" x2="4.5" y2="80" stroke="#e8ecff" stroke-width="1.6"/>`
    : "";
  const cepol = a.cepol ? `<circle cx="-14" cy="52" r="10" fill="${a.rambut}"/>` : "";
  return `<svg viewBox="0 0 320 240" role="img" aria-label="Ruang ${a.nama}">
    <rect width="320" height="150" fill="#1a2250"/>
    <rect y="150" width="320" height="90" fill="#2b2340"/>${lantai}
    <rect y="146" width="320" height="6" fill="#12163a"/>
    ${a.hiasan()}
    <rect x="214" y="14" width="72" height="54" rx="6" fill="#0b1236" stroke="#2a3170" stroke-width="3"/>
    <circle cx="262" cy="34" r="10" fill="#ffe9a8"/><circle cx="238" cy="30" r="1.5" fill="#fff"/><circle cx="250" cy="52" r="1.5" fill="#fff"/>
    <rect x="68" y="94" width="84" height="70" rx="16" fill="#2a2f5c"/>
    <g transform="translate(110,0)">
      <g class="badan">
        ${cepol}
        <rect x="-26" y="100" width="52" height="64" rx="18" fill="${a.baju}"/>
        <circle cx="0" cy="78" r="24" fill="${a.kulit}"/>
        <path d="M-26,76 C-28,48 26,44 26,70 C16,60 -10,58 -26,76Z" fill="${a.rambut}"/>
        <ellipse class="mata" cx="-4" cy="80" rx="2.8" ry="3.6" fill="#1a1220"/><ellipse class="mata" cx="12" cy="80" rx="2.8" ry="3.6" fill="#1a1220"/>
        ${kacamata}
        <path d="M0,91 q6,5 12,0" stroke="#7a4a3a" stroke-width="2" fill="none" stroke-linecap="round"/>
      </g>
      <g transform="rotate(30 16 116)"><g class="lengan a"><rect x="16" y="110" width="44" height="12" rx="6" fill="${a.baju}"/><circle cx="60" cy="116" r="7" fill="${a.kulit}"/></g></g>
      <g transform="rotate(26 12 124)"><g class="lengan b"><rect x="12" y="118" width="44" height="12" rx="6" fill="${a.baju}"/><circle cx="56" cy="124" r="7" fill="${a.kulit}"/></g></g>
    </g>
    <rect x="20" y="150" width="250" height="14" rx="4" fill="#9a6a46"/>
    <rect x="28" y="164" width="234" height="62" fill="#6b4430"/>
    <rect x="130" y="146" width="52" height="6" rx="2" fill="#cfd5ee"/>
    <rect x="233" y="146" width="14" height="6" fill="#3a4075"/>
    <rect x="190" y="82" width="100" height="66" rx="6" fill="#0a0d20" stroke="#3a4075" stroke-width="3"/>
    <rect x="196" y="88" width="88" height="54" fill="#0e1330"/>
    ${a.layar(a.warna)}
    <rect class="layar-mati" x="196" y="88" width="88" height="54"/>
    <text class="z" x="136" y="62" font-size="16">z</text><text class="z dua" x="148" y="46" font-size="22">Z</text>
    <text class="tanda seru" x="150" y="62" font-size="34" font-weight="800" fill="#4ade80" font-family="Segoe UI, Arial">!</text>
    <g class="tanda centang"><circle cx="154" cy="48" r="13" fill="#22c55e"/><path d="M147,48 l5,6 l10,-12" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>
    <g class="tanda silang"><circle cx="154" cy="48" r="13" fill="#ef4444"/><path d="M148,42 l12,12 m0,-12 l-12,12" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></g>
    <g class="tanda jam"><circle cx="154" cy="48" r="13" fill="none" stroke="#fbbf24" stroke-width="3"/><path d="M154,40 v8 l6,4" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/></g>
  </svg>`;
}

const kantorEl = document.getElementById("kantor");
const elemen = {};

for (const a of AGEN) {
  const sec = document.createElement("article");
  sec.className = "ruang s-nunggu" + (a.lebar ? " lebar" : "");
  sec.style.setProperty("--warna", a.warna);
  sec.innerHTML = `
    <div class="label"><span class="titik"></span><div><b>${a.nama}</b><small data-pesan>${a.tugas}</small></div></div>
    <div class="kartu">${ruangSvg(a)}</div>
    <span class="lencana" data-lencana>MENUNGGU</span>`;
  kantorEl.appendChild(sec);
  elemen[a.id] = { sec, pesan: sec.querySelector("[data-pesan]"), lencana: sec.querySelector("[data-lencana]") };
}

function pesanBawaan(a, status) {
  if (status === "kerja") return a.tugas + "...";
  if (status === "nunggu") return "menunggu tugas";
  if (status === "antre") return "ada antrean";
  if (status === "siap") return "siap dikerjakan";
  if (status === "selesai") return "selesai";
  return "ada masalah";
}

function terapkanStatus(data) {
  const agents = (data && data.agents) || {};
  document.getElementById("channel").textContent = "channel: " + (data.channel || "-");
  for (const a of AGEN) {
    const info = agents[a.id] || { status: "nunggu", pesan: "" };
    const status = STATUS_VALID.includes(info.status) ? info.status : "nunggu";
    const el = elemen[a.id];
    el.sec.className = "ruang s-" + status + (a.lebar ? " lebar" : "");
    el.pesan.textContent = info.pesan || pesanBawaan(a, status);
    el.lencana.textContent = LABEL[status];

    if (a.id === "animator") {
      const bar = document.getElementById("progres-animator");
      const m = /(\d{1,3})\s*%/.exec(info.pesan || "");
      let persen = status === "selesai" ? 100 : m ? Math.min(100, +m[1]) : status === "kerja" ? 12 : 0;
      bar.setAttribute("width", ((LEBAR_PROGRES * persen) / 100).toFixed(1));
    }
  }
  const stempel = data.diperbarui ? new Date(data.diperbarui) : null;
  document.getElementById("diperbarui").textContent =
    stempel && !isNaN(stempel) ? "Status terakhir diperbarui: " + stempel.toLocaleString("id-ID") : "";
  window.ykantorOfficeSync?.();
}

function terapkanEpisode(daftar) {
  const el = document.getElementById("episode");
  if (!daftar.length) {
    el.innerHTML = '<p class="kosong">Belum ada episode di folder inbox.</p>';
    return;
  }
  const lencana = (ya, teks) => `<em class="${ya ? "ya" : ""}">${ya ? "✓" : "✗"} ${teks}</em>`;
  el.innerHTML = daftar
    .map(
      (e) => `<div class="ep"><div><b>${escapeHtml(e.judul || e.episode)}</b><span>${escapeHtml(e.episode)} · ${e.scene} scene</span></div>
      <div class="cek">${lencana(e.adaNaskah, "naskah")}${lencana(e.adaVoice, "voice")}${lencana(e.durasiDtk !== null, e.durasiDtk !== null ? e.durasiDtk + " dtk" : "durasi")}${e.adaKode ? lencana(true, "kode") : ""}</div></div>`
    )
    .join("");
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/* ---------- Penyambung ---------- */
const sambunganEl = document.getElementById("sambungan");
function setSambungan(ok) {
  sambunganEl.className = "sambungan " + (ok ? "nyambung" : "putus");
  sambunganEl.querySelector("b").textContent = ok ? "terhubung" : "terputus (jalankan BUKA_KANTOR.bat / buka-kantor.command)";
}

let demo = false;
let nomorAmbil = 0;
let daftarAnimationTerakhir = [];
let statusAnimation = "memuat";
let statusKatalog = "memuat";
let pilihanManual = false;
const LAST_PROJECT_KEY = "ykantor.project.v28";
function bacaProyekTerakhir() {
  try {
    const value = JSON.parse(localStorage.getItem(LAST_PROJECT_KEY) || "null");
    return value && ["video", "motion", "animation"].includes(value.kind) && typeof value.id === "string" ? value : null;
  } catch { return null; }
}
function ingatProyek(kind, id, step = "project", selection = "") {
  if (!["video", "motion", "animation"].includes(kind) || !id) return;
  try { localStorage.setItem(LAST_PROJECT_KEY, JSON.stringify({ kind, id: String(id), step: String(step), selection })); } catch {}
}
window.ykantorRememberProject = ingatProyek;
window.ykantorLastProject = bacaProyekTerakhir;
function kirimSnapshotKatalog() {
  const snapshot = { status: statusKatalog, animationStatus: statusAnimation, episodes: window.ykantorEpisodes || [], edits: window.ykantorEdits || [], animations: daftarAnimationTerakhir };
  window.ykantorCatalogSnapshot = snapshot;
  window.dispatchEvent(new CustomEvent("ykantor:catalog", { detail: snapshot }));
}
async function ambil() {
  if (demo) return false;
  const nomor = ++nomorAmbil;
  try {
    const [s, e, v, animation] = await Promise.all([
      fetch("/status.json", { cache: "no-store" }),
      fetch("/episodes.json", { cache: "no-store" }),
      fetch("/edits.json", { cache: "no-store" }),
      panggil("/api/animation").catch(() => null),
    ]);
    if (!s.ok || !e.ok || !v.ok) throw new Error("gagal");
    const [status, daftar, daftarEdit] = await Promise.all([s.json(), e.json(), v.json()]);
    if (nomor !== nomorAmbil) return false;
    terapkanStatus(status);
    terapkanEpisode(daftar);
    daftarEditTerakhir = daftarEdit;
    window.ykantorEpisodes = daftar;
    window.ykantorEdits = daftarEdit;
    if (Array.isArray(animation?.projects)) {
      daftarAnimationTerakhir = animation.projects;
      statusAnimation = "siap";
    } else statusAnimation = "gagal";
    statusKatalog = "siap";
    isiPilihan(daftar, daftarEditTerakhir, daftarAnimationTerakhir);
    tampilkanInfoEdit();
    setSambungan(true);
    return true;
  } catch {
    if (nomor === nomorAmbil) {
      statusKatalog = "gagal";
      kirimSnapshotKatalog();
      setSambungan(false);
    }
    return false;
  }
}
window.ykantorRefreshProjects = ambil;

/* ---------- Mode demo: hanya tampilan, tidak mengubah status.json ---------- */
const URUTAN_DEMO = [
  { riset: ["kerja", "nyari topik..."], naskah: ["nunggu"], animator: ["nunggu"], admin: ["nunggu"], pandu: ["siap", "siap membantu"] },
  { riset: ["selesai", "5 topik siap"], naskah: ["kerja", "nulis naskah..."], animator: ["nunggu"], admin: ["nunggu"], pandu: ["nunggu"] },
  { riset: ["selesai"], naskah: ["selesai", "4 scene"], animator: ["kerja", "render 35%"], admin: ["antre", "nunggu video"], pandu: ["nunggu"] },
  { riset: ["selesai"], naskah: ["selesai"], animator: ["kerja", "render 80%"], admin: ["antre", "nunggu video"], pandu: ["nunggu"] },
  { riset: ["selesai"], naskah: ["selesai"], animator: ["selesai", "MP4 jadi"], admin: ["kerja", "jadwalkan posting"], pandu: ["nunggu"] },
  { riset: ["selesai"], naskah: ["selesai"], animator: ["selesai"], admin: ["selesai", "terjadwal"], pandu: ["error", "contoh gagal"] },
];
let langkahDemo = 0;
let timerDemo = null;

function jalankanDemo() {
  const langkah = URUTAN_DEMO[langkahDemo % URUTAN_DEMO.length];
  const agents = {};
  for (const [id, [status, pesan]] of Object.entries(langkah)) agents[id] = { status, pesan: pesan || "" };
  terapkanStatus({ channel: "demo", agents });
  langkahDemo++;
}

document.getElementById("tombolDemo").addEventListener("click", (ev) => {
  demo = !demo;
  ev.currentTarget.classList.toggle("aktif", demo);
  ev.currentTarget.textContent = demo ? "Matikan demo" : "Mode demo";
  clearInterval(timerDemo);
  if (demo) {
    langkahDemo = 0;
    jalankanDemo();
    timerDemo = setInterval(jalankanDemo, 3200);
  } else {
    ambil();
  }
});

/* ---------- Kirim bahan dan render ---------- */
const HEADER_UBAH = { "X-Kantorin": "1" };
const NAMA_SAH = /^[a-z0-9][a-z0-9-]{0,39}$/;
const formEl = document.getElementById("formBahan");
const pesanFormEl = document.getElementById("pesanForm");
const motionModeEl = document.getElementById("inMotionMode");
const motionThemeEl = document.getElementById("inMotionTheme");
const motionBriefEl = document.getElementById("inMotionBrief");
const motionAssetsEl = document.getElementById("inMotionAssets");
let motionCatalog = { themes: [], assets: [] };
const pilihEl = document.getElementById("pilihEpisode");
const tombolRenderEl = document.getElementById("tombolRender");
const pesanRenderEl = document.getElementById("pesanRender");
const batangEl = document.getElementById("batangIsi");
const logEl = document.getElementById("logRender");
const tombolPreviewEl = document.getElementById("tombolPreview");
const tombolHapusEditEl = document.getElementById("tombolHapusEdit");
const tombolBatalEl = document.getElementById("tombolBatal");
const pesanPreviewEl = document.getElementById("pesanPreview");
const formEditEl = document.getElementById("formEditVideo");
const pesanEditEl = document.getElementById("pesanEdit");
const infoEditEl = document.getElementById("infoEdit");
const tombolSalinInfoEl = document.getElementById("tombolSalinInfo");
const inputNamaEditEl = document.getElementById("inNamaEdit");
const inputVideoSumberEl = document.getElementById("inVideoSumber");
const naskahEditEl = document.getElementById("inNaskahEdit");
let daftarEditTerakhir = [];
let jobJalan = false;
let jobSnapshot = { known: false, status: "unknown", episode: null, jenis: null, persen: null };
let previewData = { status: "mati", episode: null, jenis: null, url: null };
let previewSibuk = false;
window.ykantorStatusSnapshot = () => {
  const message = elemen.animator.pesan.textContent;
  const status = [...elemen.animator.sec.classList].find((name) => name.startsWith("s-"))?.slice(2) || "nunggu";
  return {
    demo,
    connected: sambunganEl.classList.contains("nyambung"),
    animator: { status, message },
    job: { ...jobSnapshot },
    preview: { status: previewData.status, episode: previewData.episode, jenis: previewData.jenis },
    transcription: !demo && /transkrip|whisper/i.test(message) ? message : null,
  };
};
let tabPreview = null;

function tulisPesan(el, teks, ok) {
  el.textContent = teks;
  el.classList.toggle("pesan-ok", ok === true);
  el.classList.toggle("pesan-gagal", ok === false);
}

async function panggil(url, opsi) {
  const r = await fetch(url, { ...opsi, headers: { ...HEADER_UBAH, ...((opsi && opsi.headers) || {}) } });
  let data = null;
  try {
    data = await r.json();
  } catch {}
  if (!r.ok || (data && data.ok === false)) throw new Error((data && data.pesan) || "permintaan gagal (" + r.status + ")");
  return data;
}


/* Satu paragraf = satu scene. Awalan [desa] memilih adegan; teks narasi dipakai apa adanya. */
function teksKeNaskah(teks, judul, nama) {
  const paragraf = teks
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const scenes = paragraf.map((p, i) => {
    const m = /^\[([a-z]+)\]\s*/i.exec(p);
    const narasi = (m ? p.slice(m[0].length) : p).replace(/\s*\n\s*/g, " ").trim();
    let adegan = m ? m[1].toLowerCase() : null;
    if (!adegan) {
      if (i === 0) adegan = "langit";
      else if (i === paragraf.length - 1) adegan = "penutup";
      else adegan = i % 2 === 1 ? "desa" : "teras";
    }
    return { narasi, adegan };
  });
  return JSON.stringify({ judul: judul || nama, scenes });
}

async function ambilKode(kodeRoot, kodeVideo, lain) {
  return {
    root: kodeRoot ? await kodeRoot.text() : null,
    video: kodeVideo ? await kodeVideo.text() : null,
    lain: await Promise.all(lain.map(async (f) => ({ nama: f.name, teks: await f.text() }))),
  };
}

function renderMotionMode() {
  const mode = motionModeEl.value;
  document.getElementById("inMotionThemeField").hidden = mode !== "theme";
  document.getElementById("inMotionBriefField").hidden = mode !== "custom";
}

function renderMotionCatalog() {
  const priorTheme = motionThemeEl.value;
  const priorAssets = new Set([...motionAssetsEl.selectedOptions].map((option) => option.value));
  motionThemeEl.replaceChildren(new Option("Pilih tema kompatibel", ""));
  for (const theme of motionCatalog.themes || []) {
    const compatible = Array.isArray(theme.supportedModes) && theme.supportedModes.includes("motion");
    const option = new Option(`${theme.name} · ${theme.category}${theme.archived ? " · diarsipkan" : compatible ? "" : " · kompatibilitas belum diketahui"}`, `${theme.id}@${theme.version}`);
    option.disabled = theme.archived || !compatible;
    motionThemeEl.add(option);
  }
  if (priorTheme && ![...motionThemeEl.options].some((option) => option.value === priorTheme)) {
    const option = new Option(`${priorTheme} · tidak tersedia/kompatibel`, priorTheme);
    option.disabled = true;
    motionThemeEl.add(option);
  }
  motionThemeEl.value = priorTheme;
  motionAssetsEl.replaceChildren(...(motionCatalog.assets || []).filter((asset) => !asset.archived).map((asset) => {
    const option = new Option(`${asset.name} · ${asset.category} · ${asset.theme}`, asset.key);
    option.selected = priorAssets.has(asset.key);
    return option;
  }));
}

function motionCreativePayload() {
  const value = motionThemeEl.value;
  const [themeId, themeVersion] = value ? value.split("@") : [];
  return {
    mode: motionModeEl.value,
    brief: motionBriefEl.value,
    theme: themeId ? { id: themeId, version: themeVersion } : null,
    assets: [...motionAssetsEl.selectedOptions].map((option) => {
      const asset = motionCatalog.assets.find((item) => item.key === option.value);
      return asset ? { id: asset.id, hash: asset.hash, themeId: asset.themeId, themeVersion: asset.themeVersion } : null;
    }).filter(Boolean),
  };
}

function setMotionCreative(value = {}) {
  const creative = value || {};
  motionModeEl.value = ["auto", "theme", "custom"].includes(creative.mode) ? creative.mode : "auto";
  motionBriefEl.value = creative.brief || "";
  const theme = creative.theme;
  const themeValue = theme?.id && theme?.version ? `${theme.id}@${theme.version}` : "";
  if (themeValue && ![...motionThemeEl.options].some((option) => option.value === themeValue)) {
    const option = new Option(`${theme.id} · kompatibilitas tidak diketahui`, themeValue);
    option.disabled = true;
    motionThemeEl.add(option);
  }
  motionThemeEl.value = themeValue;
  const selected = new Set((creative.assets || []).map((asset) => `${asset.id}@${asset.hash}@${asset.themeId}@${asset.themeVersion}`));
  for (const option of motionAssetsEl.options) option.selected = selected.has(option.value);
  renderMotionMode();
}

async function loadMotionCreative(name) {
  if (!NAMA_SAH.test(name || "")) return;
  try {
    const result = await panggil(`/api/episode/${name}/creative`, { method: "GET" });
    setMotionCreative(result.creative);
  } catch (error) {
    if (!/Proyek episode tidak ditemukan/.test(error.message)) tulisPesan(pesanFormEl, error.message, false);
  }
}

async function simpanArahMotion(name = document.getElementById("inEpisode").value.trim()) {
  if (!NAMA_SAH.test(name || "")) throw Error("Nama episode: huruf kecil, angka, dan tanda minus saja.");
  const creative = motionCreativePayload();
  const result = await panggil(`/api/episode/${name}/creative`, { method: "PUT", body: JSON.stringify(creative) });
  setMotionCreative(result.creative);
  tulisPesan(pesanFormEl, "Arah visual Motion Graphics tersimpan untuk episode ini.", true);
  return result.creative;
}

formEl.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const nama = document.getElementById("inEpisode").value.trim();
  const naskah = document.getElementById("inNaskah").files[0];
  const teks = document.getElementById("inTeks").value.trim();
  const judul = document.getElementById("inJudul").value.trim();
  const voice = document.getElementById("inVoice").files[0];
  const kodeRoot = document.getElementById("inRoot").files[0];
  const kodeVideo = document.getElementById("inVideo").files[0];
  const lain = [...document.getElementById("inLain").files];
  if (!!kodeRoot !== !!kodeVideo) return tulisPesan(pesanFormEl, "Kirim Root.tsx dan VideoSaya.tsx bersamaan, atau jangan kirim keduanya.", false);
  if (!NAMA_SAH.test(nama)) return tulisPesan(pesanFormEl, "Nama episode: huruf kecil, angka, dan tanda minus saja.", false);
  if (!naskah && !teks && !voice && !kodeRoot && !lain.length) return tulisPesan(pesanFormEl, "Isi naskah (tempel teks atau pilih file) dan/atau pilih voice.", false);
  const tombol = document.getElementById("tombolKirim");
  tombol.disabled = true;
  try {
    await simpanArahMotion(nama);
    const hasil = [];
    const peringatan = [];
    const kode = await ambilKode(kodeRoot, kodeVideo, lain);
    if (kode.root !== null || kode.video !== null || kode.lain.length) {
      const r = await panggil("/api/review", { method: "POST", body: JSON.stringify(kode) });
      peringatan.push(...r.peringatan);
    }
    if (naskah || teks) {
      const isi = naskah ? await naskah.text() : teksKeNaskah(teks, judul, nama);
      const r = await panggil(`/api/episode/${nama}/naskah`, { method: "PUT", body: isi });
      hasil.push(`naskah (${r.scene} scene)`);
      peringatan.push(...(r.peringatan || []));
    }
    if (voice) {
      const ext = (voice.name.split(".").pop() || "").toLowerCase();
      tulisPesan(pesanFormEl, "Mengunggah voice...");
      const r = await panggil(`/api/episode/${nama}/voice?ext=${encodeURIComponent(ext)}`, { method: "PUT", body: voice });
      hasil.push(`voice (${r.ukuranMB} MB)`);
    }
    if (kodeRoot && kodeVideo) {
      await panggil(`/api/episode/${nama}/video`, { method: "PUT", body: await kodeVideo.text() });
      await panggil(`/api/episode/${nama}/root`, { method: "PUT", body: await kodeRoot.text() });
      hasil.push("kode Root + VideoSaya");
    }
    for (const f of lain) {
      await panggil(`/api/episode/${nama}/berkas?nama=${encodeURIComponent(f.name)}`, { method: "PUT", body: f });
      hasil.push(`berkas ${f.name}`);
    }
    const cek = await panggil(`/api/episode/${nama}/proses`, { method: "POST" });
    const e = cek.episode;
    const durasi = e && e.durasiDtk !== null ? `, durasi ${e.durasiDtk} dtk` : "";
    const sisa = [];
    if (e && !e.adaVoice) sisa.push("belum ada voice (video akan bisu)");
    tulisPesan(pesanFormEl, `Tersimpan: ${hasil.join(" + ")}${durasi}.${[...peringatan, ...sisa].map((p) => " ⚠ " + p + ".").join("")}`, true);
    pilihEl.dataset.pilih = nama;
    ambil();
    if (previewData.status !== "mati" && previewData.jenis === "episode" && previewData.episode === nama) {
      if (await mulaiPreview(nama)) pesanFormEl.textContent += " Preview diperbarui (refresh halaman preview jika belum berubah).";
    }
  } catch (e) {
    tulisPesan(pesanFormEl, e.message, false);
  } finally {
    tombol.disabled = false;
  }
});

function namaAudioAman(nama) {
  const m = /^(.*)\.(mp3|wav|m4a)$/i.exec(nama);
  if (!m) return null;
  const dasar = m[1].toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^[^a-z0-9]+/, "").slice(0, 40);
  return dasar ? `${dasar}.${m[2].toLowerCase()}` : null;
}

function teksInfoEdit(nama, info, edit, namaVideo = "") {
  const audio = Object.entries((edit && edit.audio) || {});
  const baris = [
    `Proyek: ${nama || "belum diberi nama"}`,
    ...(namaVideo ? [`Video: ${namaVideo}`] : []),
    `Durasi: ${info.durasiDtk} detik`,
    `Ukuran: ${info.lebar}x${info.tinggi}`,
    `FPS: ${info.fps}`,
    `Audio asli video: ${info.adaAudio ? "ada" : "tidak ada"}`,
    `Audio tambahan: ${audio.length ? audio.map(([f, a]) => `${f} (${a.durasiDtk.toFixed(2)} detik)`).join(", ") : "belum ada"}`,
    `Kode edit bebas: ${edit && edit.kode && edit.kode.length ? edit.kode.join(", ") : "belum ada"}`,
  ];
  const naskah = naskahEditEl.value.trim();
  if (naskah) baris.push("", "Naskah / transkrip:", naskah);
  return baris.join("\n");
}

function tampilkanInfoEdit() {
  const nama = inputNamaEditEl.value.trim();
  const video = inputVideoSumberEl.files[0];
  const edit = daftarEditTerakhir.find((item) => item.nama === nama && item.adaVideo);
  if (video) {
    infoEditEl.hidden = false;
    infoEditEl.textContent = `Video dipilih: ${video.name} (${(video.size / 1048576).toFixed(1)} MB). Klik “Salin info untuk AI” untuk memeriksa metadata tanpa menyimpan proyek.`;
    tombolSalinInfoEl.disabled = false;
    return;
  }
  infoEditEl.hidden = !edit;
  tombolSalinInfoEl.disabled = !edit;
  if (!edit) {
    infoEditEl.textContent = "";
    return;
  }
  infoEditEl.textContent = teksInfoEdit(nama, edit.info, edit);
}

inputNamaEditEl.addEventListener("input", tampilkanInfoEdit);
inputNamaEditEl.addEventListener("change",()=>{
  const name=inputNamaEditEl.value.trim();
  if(NAMA_SAH.test(name)){
    window.proyekStudio="edit/"+name;
    window.ykantorOfficeSync?.();
  }
});
inputVideoSumberEl.addEventListener("change", tampilkanInfoEdit);
naskahEditEl.addEventListener("input", tampilkanInfoEdit);

formEditEl.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const nama = inputNamaEditEl.value.trim();
  const inputVideo = inputVideoSumberEl;
  const inputRencana = document.getElementById("inRencanaEdit");
  const inputAudio = document.getElementById("inAudioEdit");
  const inputKode = document.getElementById("inKodeEdit");
  const video = inputVideo.files[0];
  const rencana = inputRencana.files[0];
  const audioBaru = [...inputAudio.files];
  const kodeBaru = [...inputKode.files];
  if (!NAMA_SAH.test(nama)) return tulisPesan(pesanEditEl, "Nama proyek: huruf kecil, angka, dan tanda minus saja.", false);
  if (!video && !rencana && !audioBaru.length && !kodeBaru.length) {
    return tulisPesan(pesanEditEl, "Pilih video MP4, audio, rencana JSON, dan/atau kode edit.", false);
  }
  if (video && !/\.mp4$/i.test(video.name)) return tulisPesan(pesanEditEl, "Video sumber harus berupa file .mp4.", false);
  if (video && video.size > 2 * 1024 * 1024 * 1024) return tulisPesan(pesanEditEl, "Video melebihi batas 2 GB.", false);
  if (rencana && rencana.size > 256 * 1024) return tulisPesan(pesanEditEl, "Rencana edit melebihi 256 KB.", false);
  const salahAudio = audioBaru.find((f) => !namaAudioAman(f.name) || f.size > 200 * 1024 * 1024);
  if (salahAudio) return tulisPesan(pesanEditEl, `Audio ${salahAudio.name}: harus .mp3/.wav/.m4a, maksimal 200 MB.`, false);
  const salahKode = kodeBaru.find((f) => !/^[A-Za-z][A-Za-z0-9_-]{0,39}\.tsx?$/.test(f.name) || f.size > 512 * 1024);
  if (salahKode) return tulisPesan(pesanEditEl, `Kode ${salahKode.name}: nama harus huruf/angka (mis. Efek.tsx), maksimal 512 KB.`, false);
  if (kodeBaru.length && !kodeBaru.some((f) => f.name === "EditSaya.tsx")) {
    const proyek = daftarEditTerakhir.find((item) => item.nama === nama);
    if (!proyek || !proyek.adaKode) return tulisPesan(pesanEditEl, "Sertakan EditSaya.tsx bersama berkas pendukungnya.", false);
  }
  let isiRencana;
  if (rencana) {
    try {
      isiRencana = await rencana.text();
      JSON.parse(isiRencana);
    } catch {
      return tulisPesan(pesanEditEl, "Rencana edit bukan JSON yang valid.", false);
    }
  }
  const tombol = document.getElementById("tombolSimpanEdit");
  const tersimpan = [];
  tombol.disabled = true;
  let batch;
  try {
    batch = await panggil('/api/v22/begin/'+nama,{method:"POST"});
    const headers={"x-ykantor-batch":batch.token};
    if (video) {
      tulisPesan(pesanEditEl, "Menyimpan dan memeriksa video MP4. File besar bisa memakan waktu...");
      await panggil(`/api/edit/${nama}/video`, { method: "PUT", headers, body: video });
      tersimpan.push("video");
    }
    if (audioBaru.length) {
      const namaAudio = [];
      for (const f of audioBaru) {
        const berkas = namaAudioAman(f.name);
        tulisPesan(pesanEditEl, `Menyimpan audio ${berkas}...`);
        await panggil(`/api/edit/${nama}/audio?nama=${encodeURIComponent(berkas)}`, { method: "PUT", headers, body: f });
        namaAudio.push(berkas);
      }
      tersimpan.push(`audio (${namaAudio.join(", ")})`);
    }
    if (rencana) {
      tulisPesan(pesanEditEl, "Memeriksa rencana edit AI...");
      const hasil = await panggil(`/api/edit/${nama}/rencana`, { method: "PUT", headers, body: isiRencana });
      tersimpan.push(`rencana (${hasil.jumlahGrafis} grafis)`);
    }
    if (kodeBaru.length) {
      const urut = [...kodeBaru].sort((a, b) => (b.name === "EditSaya.tsx") - (a.name === "EditSaya.tsx"));
      for (const f of urut) {
        tulisPesan(pesanEditEl, `Menyimpan kode ${f.name}...`);
        await panggil(`/api/edit/${nama}/kode?nama=${encodeURIComponent(f.name)}`, { method: "PUT", headers, body: await f.text() });
      }
      tersimpan.push(`kode (${urut.map((f) => f.name).join(", ")})`);
    }
    await panggil('/api/v22/finish/'+nama,{method:"POST",body:JSON.stringify(batch)});
    batch=null;
    for(const field of [inputVideo,inputAudio,inputRencana,inputKode])field.value="";
    window.proyekStudio="edit/"+nama;
    const langkah = kodeBaru.length || rencana
      ? "Pilih proyek di menu Render untuk preview."
      : "Minta rencana JSON atau kode EditSaya.tsx kepada AI, lalu simpan sebelum preview.";
    tulisPesan(pesanEditEl, `Tersimpan: ${tersimpan.join(" + ")}. ${langkah}`, true);
    if (kodeBaru.length) pilihEl.dataset.pilih = `kode:${nama}`;
    else if (rencana) pilihEl.dataset.pilih = `edit:${nama}`;
    await ambil();
    const jenisAktif = previewData.jenis;
    if (previewData.status !== "mati" && (jenisAktif === "edit" || jenisAktif === "kode") && previewData.episode === nama) {
      if (await mulaiPreview(`${jenisAktif}:${nama}`)) pesanEditEl.textContent += " Refresh halaman preview jika hasil belum berubah.";
    }
  } catch (e) {
    if(batch)await panggil('/api/v22/abort/'+nama,{method:"POST",body:JSON.stringify(batch)}).catch(()=>{});
    tulisPesan(pesanEditEl, e.message, false);
    await ambil();
  } finally {
    tombol.disabled = false;
  }
});

tombolSalinInfoEl.addEventListener("click", async () => {
  const video = inputVideoSumberEl.files[0];
  let teks = infoEditEl.textContent;
  tombolSalinInfoEl.disabled = true;
  try {
    if (video) {
      if (!/\.mp4$/i.test(video.name)) throw new Error("video sumber harus berupa file .mp4");
      if (video.size > 2 * 1024 * 1024 * 1024) throw new Error("video melebihi batas 2 GB");
      tulisPesan(pesanEditEl, "Memeriksa info video sementara di server lokal; file tidak disimpan...");
      const hasil = await panggil("/api/edit/info", { method: "POST", body: video });
      const nama = inputNamaEditEl.value.trim();
      const edit = daftarEditTerakhir.find((item) => item.nama === nama);
      teks = teksInfoEdit(nama, hasil.info, edit, video.name);
      infoEditEl.textContent = teks;
      infoEditEl.hidden = false;
    }
    if (!teks.trim()) throw new Error("pilih video MP4 atau masukkan nama proyek yang sudah punya video tersimpan");
    if (!navigator.clipboard) throw new Error("clipboard tidak tersedia");
    await navigator.clipboard.writeText(teks);
    tulisPesan(pesanEditEl, "Info video disalin. Video yang dipilih hanya diperiksa sementara, tidak disimpan sebagai bahan edit.", true);
  } catch (e) {
    const manual = infoEditEl.textContent.trim();
    tulisPesan(pesanEditEl, `Tidak bisa menyalin info: ${e.message}.${manual ? " Jika info sudah tampil, salin teksnya secara manual dari kotak di atas." : ""}`, false);
  } finally {
    tombolSalinInfoEl.disabled = !inputVideoSumberEl.files[0] && !daftarEditTerakhir.some((item) => item.nama === inputNamaEditEl.value.trim() && item.adaVideo);
  }
});

document.getElementById("tombolPeriksa").addEventListener("click", async () => {
  const kodeRoot = document.getElementById("inRoot").files[0];
  const kodeVideo = document.getElementById("inVideo").files[0];
  const lain = [...document.getElementById("inLain").files];
  if (!kodeRoot && !kodeVideo && !lain.length) return tulisPesan(pesanFormEl, "Pilih file kode dulu.", false);
  try {
    const r = await panggil("/api/review", {
      method: "POST",
      body: JSON.stringify(await ambilKode(kodeRoot, kodeVideo, lain)),
    });
    tulisPesan(pesanFormEl, r.peringatan.length ? "Lolos, dengan catatan: " + r.peringatan.join("; ") : "Kode lolos pemeriksaan.", true);
  } catch (e) {
    tulisPesan(pesanFormEl, "Ada masalah: " + e.message, false);
  }
});

function isiPilihan(daftar, daftarEdit, daftarAnimation = daftarAnimationTerakhir) {
  const episodes = daftar.filter((e) => e.adaNaskah).map((e) => ({
    nilai: e.episode,
    id: e.episode,
    kind: "motion",
    label: `${e.judul ? `${e.judul} · ` : ""}${e.episode} · ${e.scene || 0} scene · ${e.durasiDtk ?? "durasi perkiraan"} dtk · ${e.adaVoice ? "voice tersedia" : "tanpa voice"}${e.adaKode ? " · kode tersedia" : ""}`,
  }));
  const edits = [
    ...daftarEdit.filter((e) => e.siap).map((e) => ({
      nilai: `edit:${e.nama}`, id: e.nama, kind: "video", label: `${e.nama} · MP4 + rencana edit`,
    })),
    ...daftarEdit.filter((e) => e.siapKode).map((e) => ({
      nilai: `kode:${e.nama}`, id: e.nama, kind: "video", label: `${e.nama} · MP4 + kode edit`,
    })),
  ];
  const animations = daftarAnimation.map((item) => ({
    nilai: `animation:${item.id}`, id: item.id, kind: "animation",
    label: `${item.title || item.name || item.id} · ${item.id} · ${item.durationSeconds ?? "durasi"} dtk · ${item.width || "?"}×${item.height || "?"} · ${item.fps || "?"} fps · ${item.codeReady ? "kode siap" : "belum ada kode"}`,
  }));
  const group = (label, items) => items.length
    ? `<optgroup label="${escapeHtml(label)}">${items.map((item) => `<option value="${escapeHtml(item.nilai)}">${escapeHtml(item.label)}</option>`).join("")}</optgroup>`
    : "";
  let html = '<option value="">Pilih jenis dan proyek…</option>' +
    group("Edit Video", edits) + group("Motion Graphics", episodes);
  if (animations.length) html += group(statusAnimation === "gagal" ? "Animation Studio · data terakhir (gagal diperbarui)" : "Animation Studio", animations);
  else if (statusAnimation !== "siap") html += `<optgroup label="Animation Studio"><option value="" disabled>${statusAnimation === "memuat" ? "Memuat daftar…" : "Daftar gagal dimuat; coba lagi"}</option></optgroup>`;
  else html += '<optgroup label="Animation Studio"><option value="" disabled>Belum ada proyek Animation Studio</option></optgroup>';

  const records = [...episodes, ...edits, ...(statusAnimation === "siap" ? animations : [])];
  const prior = pilihEl.dataset.pilih || pilihEl.value;
  const priorIsValid = records.some((item) => item.nilai === prior);
  const resolveMemory = (saved) => {
    if (!saved) return "";
    const candidates = records.filter((item) => item.kind === saved.kind && item.id === saved.id);
    if (saved.kind === "video" && candidates.some((item) => item.nilai === saved.selection)) return saved.selection;
    return candidates[0]?.nilai || "";
  };
  const resolvePreview = (p) => {
    if (!p?.episode || !["siap", "menyalakan"].includes(p.status)) return "";
    const type = ({ episode: "motion", animation: "animation", edit: "video", kode: "video" })[p.jenis];
    const candidates = records.filter((item) => item.id === p.episode && (!type || item.kind === type) &&
      (p.jenis !== "edit" || item.nilai.startsWith("edit:")) && (p.jenis !== "kode" || item.nilai.startsWith("kode:")));
    return candidates.length === 1 ? candidates[0].nilai : "";
  };
  pilihEl.innerHTML = html;
  if (priorIsValid) pilihEl.value = prior;
  else if (!pilihanManual && statusKatalog === "siap") {
    pilihEl.value = resolveMemory(bacaProyekTerakhir()) || resolvePreview(previewData);
  } else pilihEl.value = "";
  delete pilihEl.dataset.pilih;
  aturTombol();
  window.ykantorSetProject?.(pilihEl.value);
  kirimSnapshotKatalog();
}

function pilihanTerpilih(nilai) {
  if (nilai.startsWith("animation:")) return { nama: nilai.slice("animation:".length), jenis: "animation" };
  const m = /^(edit|kode):(.+)$/.exec(nilai);
  return m ? { nama: m[2], jenis: m[1] } : { nama: nilai, jenis: "episode" };
}

function endpointEdit(nama, jenis, aksi) {
  return `/api/edit/${nama}/${aksi}${jenis === "kode" ? "?mode=kode" : ""}`;
}

function aturTombol() {
  const adaPilihan = !!pilihEl.value;
  const selected = adaPilihan ? pilihanTerpilih(pilihEl.value) : null;
  const animation = selected?.jenis === "animation"
    ? daftarAnimationTerakhir.find((item) => item.id === selected.nama)
    : null;
  const kodeSiap = selected?.jenis !== "animation" || animation?.codeReady === true;
  tombolRenderEl.disabled = jobJalan || previewSibuk || !adaPilihan || !kodeSiap;
  tombolPreviewEl.disabled = jobJalan || previewSibuk || !adaPilihan || !kodeSiap;
  tombolRenderEl.title = selected?.jenis === "animation" && !kodeSiap ? "Simpan kode AnimationScene yang kompatibel sebelum render." : "";
  tombolPreviewEl.title = selected?.jenis === "animation" && !kodeSiap ? "Simpan kode AnimationScene yang kompatibel sebelum preview." : "";
  tombolHapusEditEl.disabled = jobJalan || previewSibuk || !["edit", "kode"].includes(selected?.jenis);
  tombolBatalEl.hidden = !jobJalan;
}

async function mulaiPreview(nilai) {
  const { nama, jenis } = pilihanTerpilih(nilai);
  previewSibuk = true;
  window.ykantorOfficeSync?.();
  aturTombol();
  tulisPesan(pesanPreviewEl, `Menyiapkan preview ${nama}... (pertama kali bisa 1 menit)`);
  try {
    const endpoint = jenis === "animation"
      ? `/api/animation/${encodeURIComponent(nama)}/preview`
      : jenis === "episode" ? `/api/preview/${encodeURIComponent(nama)}` : endpointEdit(encodeURIComponent(nama), jenis, "preview");
    tulisPesan(pesanPreviewEl, `Menyiapkan preview ${namaJenisPreview(jenis)} · ${nama}… (pertama kali bisa 1 menit)`);
    const r = await panggil(endpoint, { method: "POST" });
    previewData = r.preview;
    window.ykantorOfficeSync?.();
    tampilkanPreview();
    return true;
  } catch (e) {
    tulisPesan(pesanPreviewEl, "Preview gagal: " + e.message, false);
    return false;
  } finally {
    previewSibuk = false;
    window.ykantorOfficeSync?.();
    aturTombol();
  }
}

function namaJenisPreview(jenis) {
  return ({ animation: "Animation Studio", episode: "Motion Graphics", edit: "Edit Video", kode: "Edit Video · kode" })[jenis] || "Proyek";
}

function tampilkanPreview() {
  const p = previewData;
  pesanPreviewEl.classList.add("pesan-preview");
  if (p.status === "siap" && p.url) {
    pesanPreviewEl.classList.remove("pesan-gagal");
    pesanPreviewEl.classList.add("pesan-ok");
    pesanPreviewEl.innerHTML =
      `Preview ${escapeHtml(namaJenisPreview(p.jenis))} · ${escapeHtml(p.episode || "")} siap. ` +
      `<a href="${escapeHtml(p.url)}" target="ykantor-preview" id="bukaPreview">Buka preview</a>` +
      `<a href="#" id="tutupPreview">Tutup preview</a>`;
    document.getElementById("bukaPreview").addEventListener("click", (ev) => {
      const tab = window.open(p.url, "ykantor-preview");
      if (tab) {
        ev.preventDefault();
        tabPreview = tab;
        window.ykantorPreviewTab = tab;
      }
    });
    document.getElementById("tutupPreview").addEventListener("click", async (ev) => {
      ev.preventDefault();
      try {
        await panggil("/api/preview-mati", { method: "POST" });
      } catch (error) {
        tulisPesan(pesanPreviewEl, "Preview gagal ditutup: " + error.message, false);
        return;
      }
      const tab = window.ykantorPreviewTab || tabPreview;
      if (tab && !tab.closed) tab.close();
      window.ykantorPreviewTab = null;
      tabPreview = null;
      cekPreview();
    });
  } else if (p.status === "menyalakan") {
    tulisPesan(pesanPreviewEl, `Menyalakan preview ${namaJenisPreview(p.jenis)} · ${p.episode || ""}… (pertama kali bisa 1 menit)`);
  } else if (p.status === "mematikan") {
    tulisPesan(pesanPreviewEl, "Menutup preview...");
  } else if (!previewSibuk) {
    const failed = p.status === "gagal" || (p.status === "mati" && !!p.pesan);
    const message = failed ? `Preview gagal: ${p.pesan || "proses preview berhenti."}` :
      p.pesan ? "Preview: " + p.pesan : "Preview: pilih proyek dari Edit Video, Motion Graphics, atau Animation Studio.";
    tulisPesan(pesanPreviewEl, message, !failed);
    if (failed && pilihEl.value) {
      const retry = document.createElement("button");
      retry.type = "button"; retry.textContent = "Coba lagi"; retry.className = "preview-retry";
      retry.onclick = () => mulaiPreview(pilihEl.value);
      pesanPreviewEl.append(" ", retry);
    }
  }
  if (p.episode && (["siap", "menyalakan", "gagal"].includes(p.status) || (p.status === "mati" && p.pesan)) && !pilihEl.value) {
    const choose = document.createElement("button");
    choose.type = "button"; choose.textContent = "Pilih proyek preview"; choose.className = "preview-choose";
    choose.onclick = () => { window.ykantorOpenPanel?.("render"); setTimeout(() => pilihEl.focus(), 0); };
    pesanPreviewEl.append(" ", choose);
  }
}

function previewOption(p) {
  if (!p?.episode) return "";
  const expected = ({ episode: "episode", animation: "animation", edit: "edit", kode: "kode" })[p.jenis];
  const candidates = [...pilihEl.options].filter((option) => {
    if (!option.value) return false;
    const selected = pilihanTerpilih(option.value);
    return selected.nama === p.episode && (!expected || selected.jenis === expected);
  });
  return candidates.length === 1 ? candidates[0].value : "";
}

async function cekPreview() {
  if (demo) return;
  try {
    const r = await fetch("/api/preview", { cache: "no-store" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const p = await r.json();
    const berubah = p.status !== previewData.status || p.url !== previewData.url || p.episode !== previewData.episode ||
      p.jenis !== previewData.jenis || p.pesan !== previewData.pesan;
    previewData = p;
    let restored = false;
    if (!pilihEl.value && !pilihanManual && ["siap", "menyalakan"].includes(p.status)) {
      const value = previewOption(p);
      if (value) {
        pilihEl.value = value;
        window.ykantorSetProject?.(value);
        const selected = pilihanTerpilih(value);
        ingatProyek(selected.jenis === "animation" ? "animation" : selected.jenis === "episode" ? "motion" : "video", selected.nama, "project", value);
        aturTombol();
        restored = true;
      }
    }
    window.ykantorOfficeSync?.();
    if (berubah || restored) tampilkanPreview();
  } catch {
    if (!previewSibuk) {
      tulisPesan(pesanPreviewEl, "Status preview tidak dapat diperiksa. Periksa koneksi lokal lalu coba lagi.", false);
      const retry = document.createElement("button");retry.type="button";retry.textContent="Coba lagi";
      retry.onclick=()=>cekPreview();pesanPreviewEl.append(" ",retry);
    }
  }
}

pilihEl.addEventListener("change", () => {
  pilihanManual = true;
  if (!pilihEl.value) return;
  const selected = pilihanTerpilih(pilihEl.value);
  ingatProyek(selected.jenis === "animation" ? "animation" : selected.jenis === "episode" ? "motion" : "video", selected.nama, "project", pilihEl.value);
});
pilihEl.addEventListener("change", aturTombol);
pilihEl.addEventListener("change", () => {
  const selected = pilihanTerpilih(pilihEl.value);
  if (selected.jenis === "episode") {
    document.getElementById("inEpisode").value = selected.nama;
    loadMotionCreative(selected.nama);
  }
});
document.getElementById("inEpisode").addEventListener("change", () => loadMotionCreative(document.getElementById("inEpisode").value.trim()));
motionModeEl.addEventListener("change", renderMotionMode);
document.getElementById("tombolSimpanArahMotion").addEventListener("click", () => {
  simpanArahMotion().catch((error) => tulisPesan(pesanFormEl, error.message, false));
});

async function loadMotionCatalog() {
  try {
    const result = await panggil("/api/animation/catalog", { method: "GET" });
    motionCatalog = result;
    renderMotionCatalog();
    await loadMotionCreative(document.getElementById("inEpisode").value.trim());
  } catch (error) {
    tulisPesan(pesanFormEl, "Katalog tema/aset belum tersedia: " + error.message, false);
  }
}
loadMotionCatalog();

 tombolPreviewEl.addEventListener("click", () => {
  if (pilihEl.value) mulaiPreview(pilihEl.value);
});

tombolHapusEditEl.addEventListener("click", async () => {
  if (!pilihEl.value) return;
  const { nama, jenis } = pilihanTerpilih(pilihEl.value);
  if (jenis !== "edit" && jenis !== "kode") return;
  if (!confirm(`Hapus proyek edit MP4 "${nama}" beserta video sumber, rencana, audio, dan kodenya? MP4 hasil render tidak akan dihapus.`)) return;
  tombolHapusEditEl.disabled = true;
  try {
    await panggil(`/api/edit/${encodeURIComponent(nama)}`, { method: "DELETE" });
    delete pilihEl.dataset.pilih;
    const daftarDiperbarui = await ambil();
    if (daftarDiperbarui) {
      tulisPesan(pesanPreviewEl, `Proyek edit "${nama}" dihapus. MP4 hasil render tetap tersimpan.`, true);
    } else {
      tulisPesan(pesanPreviewEl, `Proyek edit "${nama}" sudah dihapus, tetapi daftar belum bisa diperbarui. Muat ulang halaman.`, false);
    }
  } catch (e) {
    tulisPesan(pesanPreviewEl, `Proyek tidak dihapus: ${e.message}`, false);
  } finally {
    aturTombol();
  }
});

tombolBatalEl.addEventListener("click", async () => {
  if (!confirm("Batalkan render yang sedang berjalan? File MP4 yang belum jadi akan dihapus.")) return;
  tombolBatalEl.disabled = true;
  try {
    await panggil("/api/batal", { method: "POST" });
    tulisPesan(pesanRenderEl, "Membatalkan render...");
  } catch (e) {
    tulisPesan(pesanRenderEl, e.message, false);
  } finally {
    tombolBatalEl.disabled = false;
    cekJob();
  }
});

tombolRenderEl.addEventListener("click", async () => {
  if (!pilihEl.value) return;
  const { nama, jenis } = pilihanTerpilih(pilihEl.value);
  const adaVoice = pilihEl.selectedOptions[0] && !/tanpa voice/.test(pilihEl.selectedOptions[0].textContent);
  if (jenis === "episode" && !adaVoice && !confirm("Episode ini belum punya voice. Tetap render?")) return;
  tombolRenderEl.disabled = true;
  try {
    const endpoint = jenis === "animation"
      ? `/api/animation/${encodeURIComponent(nama)}/render`
      : jenis === "episode" ? `/api/render/${encodeURIComponent(nama)}` : endpointEdit(encodeURIComponent(nama), jenis, "render");
    await panggil(endpoint, { method: "POST" });
    tulisPesan(pesanRenderEl, `Render ${namaJenisPreview(jenis)} · ${nama} dimulai…`);
    cekJob();
  } catch (e) {
    tulisPesan(pesanRenderEl, e.message, false);
    tombolRenderEl.disabled = false;
  }
});

async function cekJob() {
  if (demo) return;
  try {
    const r = await fetch("/api/job", { cache: "no-store" });
    if (!r.ok) return;
    const j = await r.json();
    jobJalan = j.status === "jalan";
    jobSnapshot = { known: true, status: j.status, episode: j.episode || null, jenis: j.jenis || null, persen: Number.isFinite(j.persen) ? j.persen : null };
    window.ykantorOfficeSync?.();
    batangEl.style.width = (j.status === "selesai" ? 100 : j.persen || 0) + "%";
    logEl.hidden = !(j.log && j.log.length && (jobJalan || j.status === "gagal"));
    logEl.textContent = (j.log || []).slice(-8).join("\n");
    if (j.status === "jalan") tulisPesan(pesanRenderEl, `Render ${namaJenisPreview(j.jenis)} · ${j.episode}: ${j.tahap} ${j.persen}%`);
    else if (j.status === "selesai") tulisPesan(pesanRenderEl, `Selesai: ${j.pesan}`, true);
    else if (j.status === "gagal") tulisPesan(pesanRenderEl, `Gagal: ${j.pesan}`, false);
    else if (j.status === "dibatalkan") tulisPesan(pesanRenderEl, `Render ${j.episode} dibatalkan.`, false);
    if (j.status === "dibatalkan") batangEl.style.width = "0%";
    aturTombol();
  } catch {}
}

async function ambilHasil() {
  if (demo) return;
  try {
    const r = await fetch("/hasil.json", { cache: "no-store" });
    if (!r.ok) return;
    const daftar = await r.json();
    const el = document.getElementById("hasil");
    el.innerHTML = daftar.length
      ? daftar
          .map((h) => `<a href="/hasil/${encodeURIComponent(h.nama)}" target="_blank" rel="noopener"><span>${escapeHtml(h.nama)}</span><small>${h.ukuranMB} MB</small></a>`)
          .join("")
      : '<p class="kosong">Belum ada MP4.</p>';
  } catch {}
}

// ?langkah=N menampilkan satu keadaan demo secara statis (untuk tes tampilan).
const langkahUrl = new URLSearchParams(location.search).get("langkah");
if (langkahUrl !== null && !isNaN(+langkahUrl)) {
  demo = true;
  langkahDemo = +langkahUrl;
  jalankanDemo();
  setSambungan(true);
}
function pantauTerlihat(fn, jeda) {
  let timer = null;
  let berjalan = false;
  const jadwalkan = () => {
    clearTimeout(timer);
    timer = setTimeout(jalankan, document.hidden ? 15000 : jeda);
  };
  const jalankan = async () => {
    if (berjalan) return;
    if (document.hidden) return jadwalkan();
    berjalan = true;
    try { await fn(); } catch {}
    finally { berjalan = false; jadwalkan(); }
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { clearTimeout(timer); void jalankan(); }
  });
  void jalankan();
}
pantauTerlihat(ambil, 3000);
pantauTerlihat(cekJob, 2500);
pantauTerlihat(ambilHasil, 10000);
pantauTerlihat(cekPreview, 4000);
