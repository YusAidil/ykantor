const JENIS_GRAFIS = ["judul", "kartu", "angka"];
const POSISI = ["atas", "tengah", "bawah"];
const ANIMASI = ["geser", "muncul", "zoom"];

function objek(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function kunciAsing(value, diizinkan) {
  return Object.keys(value).find((key) => !diizinkan.includes(key));
}

function waktuSalah(item, durasi) {
  return !Number.isFinite(item.mulai) || !Number.isFinite(item.selesai) ||
    item.mulai < 0 || item.selesai <= item.mulai || item.selesai > durasi;
}

const NAMA_AUDIO = /^[a-z0-9][a-z0-9_-]{0,39}\.(mp3|wav|m4a)$/;
const NAMA_KODE = /^[A-Za-z][A-Za-z0-9_-]{0,39}\.tsx?$/;
const KODE_UTAMA = "EditSaya.tsx";

function angkaAntara(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max;
}

function validasiAudio(daftar, durasi, audioTersedia) {
  if (!Array.isArray(daftar)) return "audio harus berupa daftar";
  if (daftar.length > 50) return "audio maksimal 50 bagian";
  for (const [i, a] of daftar.entries()) {
    const label = `audio ${i + 1}`;
    if (!objek(a)) return `${label} harus berupa objek`;
    const asing = kunciAsing(a, ["file", "mulai", "selesai", "potongAwal", "volume", "fadeMasuk", "fadeKeluar", "ulang"]);
    if (asing) return `${label}: field tidak dikenal: ${asing}`;
    if (typeof a.file !== "string" || !NAMA_AUDIO.test(a.file)) return `${label}: file harus nama audio seperti musik.mp3`;
    const sumber = audioTersedia[a.file];
    if (!sumber) return `${label}: file ${a.file} belum diunggah ke proyek ini`;
    if (!angkaAntara(a.mulai, 0, durasi) || a.mulai >= durasi) return `${label}: mulai harus antara 0 dan di bawah ${durasi} detik`;
    if (a.selesai !== undefined && (!Number.isFinite(a.selesai) || a.selesai <= a.mulai || a.selesai > durasi)) {
      return `${label}: selesai harus lebih besar dari mulai dan <= ${durasi} detik`;
    }
    if (a.potongAwal !== undefined && (!Number.isFinite(a.potongAwal) || a.potongAwal < 0 || a.potongAwal >= sumber.durasiDtk)) {
      return `${label}: potongAwal harus antara 0 dan di bawah durasi audio (${sumber.durasiDtk} detik)`;
    }
    if (a.volume !== undefined && !angkaAntara(a.volume, 0, 1)) return `${label}: volume harus antara 0 dan 1`;
    for (const k of ["fadeMasuk", "fadeKeluar"]) {
      if (a[k] !== undefined && !angkaAntara(a[k], 0, 10)) return `${label}: ${k} harus antara 0 dan 10 detik`;
    }
    if (a.ulang !== undefined && typeof a.ulang !== "boolean") return `${label}: ulang harus true atau false`;
  }
  return null;
}

function validasiRencana(rencana, durasi, audioTersedia = {}) {
  if (!Number.isFinite(durasi) || durasi <= 0) return "durasi video tidak valid";
  if (!objek(rencana)) return "rencana edit harus berupa objek JSON";
  const kunciRencana = kunciAsing(rencana, ["versi", "grafis", "zoom", "audio", "volumeSumber"]);
  if (kunciRencana) return `field rencana tidak dikenal: ${kunciRencana}`;
  if (rencana.versi !== 1) return "versi rencana harus 1";
  if (!Array.isArray(rencana.grafis) || rencana.grafis.length > 100) {
    return "grafis harus berupa daftar maksimal 100 elemen (boleh kosong)";
  }
  if (rencana.volumeSumber !== undefined && !angkaAntara(rencana.volumeSumber, 0, 1)) {
    return "volumeSumber harus antara 0 dan 1";
  }
  if (rencana.audio !== undefined) {
    const salahAudio = validasiAudio(rencana.audio, durasi, audioTersedia || {});
    if (salahAudio) return salahAudio;
  }
  const isi = rencana.grafis.length + (Array.isArray(rencana.zoom) ? rencana.zoom.length : 0) +
    (rencana.audio ? rencana.audio.length : 0) + (rencana.volumeSumber !== undefined ? 1 : 0);
  if (!isi) return "rencana kosong: isi grafis, zoom, audio, atau volumeSumber";
  for (const [i, g] of rencana.grafis.entries()) {
    const label = `grafis ${i + 1}`;
    if (!objek(g)) return `${label} harus berupa objek`;
    const asing = kunciAsing(g, ["mulai", "selesai", "jenis", "teks", "subteks", "posisi", "warna", "animasi", "nilai", "satuan"]);
    if (asing) return `${label}: field tidak dikenal: ${asing}`;
    if (waktuSalah(g, durasi)) return `${label}: waktu harus mulai >= 0, selesai > mulai, dan selesai <= ${durasi} detik`;
    if (!JENIS_GRAFIS.includes(g.jenis)) return `${label}: jenis harus judul, kartu, atau angka`;
    if (typeof g.teks !== "string" || !g.teks.trim() || g.teks.length > 120) {
      return `${label}: teks wajib diisi, maksimal 120 karakter`;
    }
    if (g.subteks !== undefined && (typeof g.subteks !== "string" || g.subteks.length > 160)) {
      return `${label}: subteks harus berupa teks maksimal 160 karakter`;
    }
    if (!POSISI.includes(g.posisi)) return `${label}: posisi harus atas, tengah, atau bawah`;
    if (typeof g.warna !== "string" || !/^#[0-9a-f]{6}$/i.test(g.warna)) return `${label}: warna harus seperti #a78bfa`;
    if (!ANIMASI.includes(g.animasi)) return `${label}: animasi harus geser, muncul, atau zoom`;
    if (g.jenis === "angka") {
      if (!Number.isInteger(g.nilai) || Math.abs(g.nilai) > 1000000) return `${label}: nilai harus bilangan bulat antara -1000000 dan 1000000`;
      if (g.satuan !== undefined && (typeof g.satuan !== "string" || g.satuan.length > 16)) {
        return `${label}: satuan harus berupa teks maksimal 16 karakter`;
      }
    } else if (g.nilai !== undefined || g.satuan !== undefined) {
      return `${label}: nilai dan satuan hanya untuk jenis angka`;
    }
    for (let j = 0; j < i; j++) {
      const lain = rencana.grafis[j];
      if (g.posisi === lain.posisi && g.mulai < lain.selesai && lain.mulai < g.selesai) {
        return `${label}: waktunya bertumpuk dengan grafis ${j + 1} di posisi ${g.posisi}`;
      }
    }
  }
  if (rencana.zoom !== undefined && !Array.isArray(rencana.zoom)) return "zoom harus berupa daftar";
  const zoom = rencana.zoom || [];
  if (zoom.length > 100) return "zoom maksimal 100 bagian";
  for (const [i, z] of zoom.entries()) {
    const label = `zoom ${i + 1}`;
    if (!objek(z)) return `${label} harus berupa objek`;
    const asing = kunciAsing(z, ["mulai", "selesai", "awal", "akhir"]);
    if (asing) return `${label}: field tidak dikenal: ${asing}`;
    if (waktuSalah(z, durasi)) return `${label}: waktu harus di dalam durasi video`;
    if (![z.awal, z.akhir].every((v) => Number.isFinite(v) && v >= 1 && v <= 1.5)) {
      return `${label}: awal dan akhir harus antara 1 dan 1.5`;
    }
    if (i > 0 && z.mulai < zoom[i - 1].selesai) return `${label}: urutkan waktu zoom dan jangan ditumpuk`;
  }
  return null;
}

function angkaRasio(value) {
  if (typeof value !== "string") return NaN;
  const bagian = value.split("/");
  if (bagian.length !== 2) return NaN;
  const pembilang = Number(bagian[0]);
  const penyebut = Number(bagian[1]);
  return penyebut > 0 ? pembilang / penyebut : NaN;
}

function infoVideoDariProbe(probe) {
  if (!objek(probe) || !objek(probe.format) || !Array.isArray(probe.streams)) {
    throw new Error("metadata video tidak dapat dibaca");
  }
  if (typeof probe.format.format_name !== "string" || !probe.format.format_name.split(",").includes("mp4")) {
    throw new Error("file harus berupa video MP4");
  }
  const video = probe.streams.find((s) => s && s.codec_type === "video");
  if (!video) throw new Error("file MP4 tidak memiliki video");
  const durasiDtk = Number(probe.format.duration);
  if (!Number.isFinite(durasiDtk) || durasiDtk <= 0) throw new Error("durasi video tidak dapat dibaca");
  const fpsRata = angkaRasio(video.avg_frame_rate);
  const fps = Number.isFinite(fpsRata) && fpsRata > 0 ? fpsRata : angkaRasio(video.r_frame_rate);
  if (!Number.isFinite(fps) || fps <= 0) throw new Error("frame rate video tidak dapat dibaca");
  let lebar = Number(video.width);
  let tinggi = Number(video.height);
  if (!Number.isInteger(lebar) || !Number.isInteger(tinggi) || lebar < 2 || tinggi < 2) {
    throw new Error("ukuran video tidak dapat dibaca");
  }
  const rotasiSideData = Array.isArray(video.side_data_list)
    ? video.side_data_list.find((s) => s && s.rotation !== undefined)
    : null;
  const rotasi = Number(rotasiSideData ? rotasiSideData.rotation : video.tags && video.tags.rotate);
  if (Number.isFinite(rotasi) && Math.abs(rotasi) % 180 === 90) [lebar, tinggi] = [tinggi, lebar];
  return {
    durasiDtk,
    lebar: lebar - (lebar % 2),
    tinggi: tinggi - (tinggi % 2),
    fps,
    adaAudio: probe.streams.some((s) => s && s.codec_type === "audio"),
  };
}

function infoAudioDariProbe(probe) {
  if (!objek(probe) || !objek(probe.format) || !Array.isArray(probe.streams)) {
    throw new Error("metadata audio tidak dapat dibaca");
  }
  if (!probe.streams.some((s) => s && s.codec_type === "audio")) throw new Error("file tidak memiliki audio");
  const durasiDtk = Number(probe.format.duration);
  if (!Number.isFinite(durasiDtk) || durasiDtk <= 0) throw new Error("durasi audio tidak dapat dibaca");
  if (durasiDtk > 3600) throw new Error("audio maksimal 1 jam");
  return { durasiDtk };
}

function validasiKodeEdit(nama, teks) {
  if (!NAMA_KODE.test(nama)) return `nama berkas tidak sah: ${nama} (contoh: EditSaya.tsx, Efek.tsx)`;
  if (typeof teks !== "string" || !teks.trim()) return `${nama} kosong`;
  if (nama === KODE_UTAMA && !/export\s+(const|function)\s+EditSaya\b/.test(teks)) {
    return "EditSaya.tsx harus mengekspor komponen EditSaya";
  }
  if (/from\s+["'](?:\.\.\/){2,}/.test(teks) || /from\s+["'](?:fs|child_process|path|os|net|http|https)["']/.test(teks)) {
    return `${nama}: impor hanya boleh dari paket video, ../tipe, atau ./BerkasPendukung`;
  }
  return null;
}

module.exports = {
  validasiRencana,
  infoVideoDariProbe,
  infoAudioDariProbe,
  validasiKodeEdit,
  NAMA_AUDIO,
  NAMA_KODE,
  KODE_UTAMA,
};
