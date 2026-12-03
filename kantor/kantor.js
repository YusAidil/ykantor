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
async function ambil() {
  if (demo) return;
  try {
    const [s, e, v] = await Promise.all([
      fetch("/status.json", { cache: "no-store" }),
      fetch("/episodes.json", { cache: "no-store" }),
      fetch("/edits.json", { cache: "no-store" }),
    ]);
    if (!s.ok || !e.ok || !v.ok) throw new Error("gagal");
    terapkanStatus(await s.json());
    const daftar = await e.json();
    terapkanEpisode(daftar);
    daftarEditTerakhir = await v.json();
    isiPilihan(daftar, daftarEditTerakhir);
    tampilkanInfoEdit();
    setSambungan(true);
  } catch {
    setSambungan(false);
  }
}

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
const pilihEl = document.getElementById("pilihEpisode");
const tombolRenderEl = document.getElementById("tombolRender");
const pesanRenderEl = document.getElementById("pesanRender");
const batangEl = document.getElementById("batangIsi");
const logEl = document.getElementById("logRender");
const tombolPreviewEl = document.getElementById("tombolPreview");
const tombolBatalEl = document.getElementById("tombolBatal");
const pesanPreviewEl = document.getElementById("pesanPreview");
const formEditEl = document.getElementById("formEditVideo");
const pesanEditEl = document.getElementById("pesanEdit");
const infoEditEl = document.getElementById("infoEdit");
const tombolSalinInfoEl = document.getElementById("tombolSalinInfo");
const inputNamaEditEl = document.getElementById("inNamaEdit");
const naskahEditEl = document.getElementById("inNaskahEdit");
let daftarEditTerakhir = [];
let jobJalan = false;
let previewData = { status: "mati", episode: null, jenis: null, url: null };
let previewSibuk = false;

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

function tampilkanInfoEdit() {
  const nama = inputNamaEditEl.value.trim();
  const edit = daftarEditTerakhir.find((item) => item.nama === nama && item.adaVideo);
  infoEditEl.hidden = !edit;
  tombolSalinInfoEl.disabled = !edit;
  if (!edit) {
    infoEditEl.textContent = "";
    return;
  }
  const info = edit.info;
  const audio = Object.entries(edit.audio || {});
  const baris = [
    `Proyek: ${nama}`,
    `Durasi: ${info.durasiDtk} detik`,
    `Ukuran: ${info.lebar}x${info.tinggi}`,
    `FPS: ${info.fps}`,
    `Audio asli video: ${info.adaAudio ? "ada" : "tidak ada"}`,
    `Audio tambahan: ${audio.length ? audio.map(([f, a]) => `${f} (${a.durasiDtk.toFixed(2)} detik)`).join(", ") : "belum ada"}`,
    `Kode edit bebas: ${edit.kode && edit.kode.length ? edit.kode.join(", ") : "belum ada"}`,
  ];
  const naskah = naskahEditEl.value.trim();
  if (naskah) baris.push("", "Naskah / transkrip:", naskah);
  infoEditEl.textContent = baris.join("\n");
}

inputNamaEditEl.addEventListener("input", tampilkanInfoEdit);
naskahEditEl.addEventListener("input", tampilkanInfoEdit);

formEditEl.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const nama = inputNamaEditEl.value.trim();
  const inputVideo = document.getElementById("inVideoSumber");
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
  try {
    if (video) {
      tulisPesan(pesanEditEl, "Menyimpan dan memeriksa video MP4. File besar bisa memakan waktu...");
      await panggil(`/api/edit/${nama}/video`, { method: "PUT", body: video });
      inputVideo.value = "";
      tersimpan.push("video");
    }
    if (audioBaru.length) {
      const namaAudio = [];
      for (const f of audioBaru) {
        const berkas = namaAudioAman(f.name);
        tulisPesan(pesanEditEl, `Menyimpan audio ${berkas}...`);
        await panggil(`/api/edit/${nama}/audio?nama=${encodeURIComponent(berkas)}`, { method: "PUT", body: f });
        namaAudio.push(berkas);
      }
      inputAudio.value = "";
      tersimpan.push(`audio (${namaAudio.join(", ")})`);
    }
    if (rencana) {
      tulisPesan(pesanEditEl, "Memeriksa rencana edit AI...");
      const hasil = await panggil(`/api/edit/${nama}/rencana`, { method: "PUT", body: isiRencana });
      inputRencana.value = "";
      tersimpan.push(`rencana (${hasil.jumlahGrafis} grafis)`);
    }
    if (kodeBaru.length) {
      const urut = [...kodeBaru].sort((a, b) => (b.name === "EditSaya.tsx") - (a.name === "EditSaya.tsx"));
      for (const f of urut) {
        tulisPesan(pesanEditEl, `Menyimpan kode ${f.name}...`);
        await panggil(`/api/edit/${nama}/kode?nama=${encodeURIComponent(f.name)}`, { method: "PUT", body: await f.text() });
      }
      inputKode.value = "";
      tersimpan.push(`kode (${urut.map((f) => f.name).join(", ")})`);
    }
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
    const awal = tersimpan.length ? `${tersimpan.join(" + ")} sudah tersimpan. ` : "";
    tulisPesan(pesanEditEl, awal + e.message, false);
    await ambil();
  } finally {
    tombol.disabled = false;
  }
});

tombolSalinInfoEl.addEventListener("click", async () => {
  try {
    if (!navigator.clipboard) throw new Error("clipboard tidak tersedia");
    await navigator.clipboard.writeText(infoEditEl.textContent);
    tulisPesan(pesanEditEl, "Info video disalin. Tempel bersama prompt edit di AI.", true);
  } catch (e) {
    tulisPesan(pesanEditEl, `Tidak bisa menyalin otomatis (${e.message}). Salin teks info video di bawah secara manual.`, false);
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

function isiPilihan(daftar, daftarEdit) {
  const siap = [
    ...daftar.filter((e) => e.adaNaskah).map((e) => ({
      nilai: e.episode,
      label: `${e.episode}${e.adaVoice ? "" : " (tanpa voice)"}`,
    })),
    ...daftarEdit.filter((e) => e.siap).map((e) => ({
      nilai: `edit:${e.nama}`,
      label: `${e.nama} (edit MP4 JSON)`,
    })),
    ...daftarEdit.filter((e) => e.siapKode).map((e) => ({
      nilai: `kode:${e.nama}`,
      label: `${e.nama} (edit MP4 kode)`,
    })),
  ];
  const html = siap.length
    ? siap.map((e) => `<option value="${escapeHtml(e.nilai)}">${escapeHtml(e.label)}</option>`).join("")
    : '<option value="">belum ada episode</option>';
  if (html !== pilihEl.dataset.html) {
    const lama = pilihEl.dataset.pilih || pilihEl.value;
    pilihEl.innerHTML = html;
    pilihEl.dataset.html = html;
    if (siap.some((e) => e.nilai === lama)) pilihEl.value = lama;
  } else if (pilihEl.dataset.pilih && siap.some((e) => e.nilai === pilihEl.dataset.pilih)) {
    pilihEl.value = pilihEl.dataset.pilih;
  }
  delete pilihEl.dataset.pilih;
  aturTombol();
}

function pilihanTerpilih(nilai) {
  const m = /^(edit|kode):(.+)$/.exec(nilai);
  return m ? { nama: m[2], jenis: m[1] } : { nama: nilai, jenis: "episode" };
}

function endpointEdit(nama, jenis, aksi) {
  return `/api/edit/${nama}/${aksi}${jenis === "kode" ? "?mode=kode" : ""}`;
}

function aturTombol() {
  const adaPilihan = !!pilihEl.value;
  tombolRenderEl.disabled = jobJalan || previewSibuk || !adaPilihan;
  tombolPreviewEl.disabled = jobJalan || previewSibuk || !adaPilihan;
  tombolBatalEl.hidden = !jobJalan;
}

async function mulaiPreview(nilai) {
  const { nama, jenis } = pilihanTerpilih(nilai);
  previewSibuk = true;
  aturTombol();
  tulisPesan(pesanPreviewEl, `Menyiapkan preview ${nama}... (pertama kali bisa 1 menit)`);
  try {
    const endpoint = jenis === "episode" ? `/api/preview/${nama}` : endpointEdit(nama, jenis, "preview");
    const r = await panggil(endpoint, { method: "POST" });
    previewData = r.preview;
    tampilkanPreview();
    return true;
  } catch (e) {
    tulisPesan(pesanPreviewEl, "Preview gagal: " + e.message, false);
    return false;
  } finally {
    previewSibuk = false;
    aturTombol();
  }
}

function tampilkanPreview() {
  const p = previewData;
  pesanPreviewEl.classList.add("pesan-preview");
  if (p.status === "siap" && p.url) {
    pesanPreviewEl.classList.remove("pesan-gagal");
    pesanPreviewEl.classList.add("pesan-ok");
    pesanPreviewEl.innerHTML =
      `Preview ${escapeHtml(p.episode || "")} siap.` +
      `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener">Buka preview</a>` +
      `<a href="#" id="tutupPreview">Tutup preview</a>`;
    document.getElementById("tutupPreview").addEventListener("click", async (ev) => {
      ev.preventDefault();
      try {
        await panggil("/api/preview-mati", { method: "POST" });
      } catch {}
      cekPreview();
    });
  } else if (p.status === "menyalakan") {
    tulisPesan(pesanPreviewEl, `Menyalakan preview ${p.episode || ""}... (pertama kali bisa 1 menit)`);
  } else if (p.status === "mematikan") {
    tulisPesan(pesanPreviewEl, "Menutup preview...");
  } else if (!previewSibuk) {
    if (p.pesan) tulisPesan(pesanPreviewEl, "Preview: " + p.pesan, false);
    else tulisPesan(pesanPreviewEl, "Preview: pilih episode atau proyek edit MP4 untuk memeriksa hasil sebelum render.");
  }
}

async function cekPreview() {
  if (demo) return;
  try {
    const r = await fetch("/api/preview", { cache: "no-store" });
    if (!r.ok) return;
    const p = await r.json();
    const berubah = p.status !== previewData.status || p.url !== previewData.url || p.episode !== previewData.episode ||
      p.jenis !== previewData.jenis || p.pesan !== previewData.pesan;
    previewData = p;
    if (berubah) tampilkanPreview();
  } catch {}
}

tombolPreviewEl.addEventListener("click", () => {
  if (pilihEl.value) mulaiPreview(pilihEl.value);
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
    const endpoint = jenis === "episode" ? `/api/render/${nama}` : endpointEdit(nama, jenis, "render");
    await panggil(endpoint, { method: "POST" });
    tulisPesan(pesanRenderEl, `Render ${nama} dimulai...`);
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
    batangEl.style.width = (j.status === "selesai" ? 100 : j.persen || 0) + "%";
    logEl.hidden = !(j.log && j.log.length && (jobJalan || j.status === "gagal"));
    logEl.textContent = (j.log || []).slice(-8).join("\n");
    if (j.status === "jalan") tulisPesan(pesanRenderEl, `Render ${j.episode}: ${j.tahap} ${j.persen}%`);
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
} else {
  ambil();
}
setInterval(ambil, 2000);
cekJob();
ambilHasil();
setInterval(cekJob, 1500);
setInterval(ambilHasil, 5000);
cekPreview();
setInterval(cekPreview, 2000);
