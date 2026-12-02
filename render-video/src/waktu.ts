export type Scene = {
  id: number;
  narasi: string;
  visual?: string;
  adegan?: string;
  /** Awal scene dalam detik, jika kamu punya timestamp yang pasti. */
  mulai_dtk?: number;
  estimasi_mulai_dtk?: number;
  estimasi_durasi_dtk?: number;
};

export type Naskah = {
  judul: string;
  channel?: string;
  format?: string;
  fps?: number;
  voice?: string;
  scenes: Scene[];
};

export type Durasi = {
  voice: string;
  durasi_dtk: number;
  fps: number;
  durationInFrames: number;
};

export type SceneTimeline = {
  id: number;
  adegan: string;
  mulaiDtk: number;
  durasiDtk: number;
};

export type Kata = { teks: string; mulai: number; selesai: number };
export type Potongan = { kata: Kata[]; mulai: number; selesai: number };

/** Jeda setelah suara selesai, dipakai untuk fade out. */
export const EKOR_DTK = 1.2;

const jumlahHuruf = (s: string) => s.replace(/\s+/g, "").length;
const akhirKalimat = /[.,?!;:”"’']$/;

const lengkap = (naskah: Naskah) =>
  naskah.scenes.every(
    (s) => typeof s.estimasi_mulai_dtk === "number" && typeof s.estimasi_durasi_dtk === "number"
  );

/**
 * Menyusun awal dan durasi tiap scene.
 * - Ada `mulai_dtk` di semua scene: dipakai apa adanya.
 * - Ada audio: tiap scene mendapat jatah waktu sebanding dengan panjang narasinya (perkiraan).
 * - Tanpa audio: memakai estimasi di naskah, atau perkiraan dari panjang teks.
 */
export function buatTimeline(
  naskah: Naskah,
  audioDtk: number | null
): { timeline: SceneTimeline[]; narasiDtk: number } {
  const sc = naskah.scenes;
  const bobot = sc.map((s) => jumlahHuruf(s.narasi) + 12);
  const totalBobot = bobot.reduce((a, b) => a + b, 0);

  let narasiDtk: number;
  if (audioDtk !== null) {
    narasiDtk = audioDtk;
  } else if (lengkap(naskah)) {
    const akhir = sc[sc.length - 1];
    narasiDtk = (akhir.estimasi_mulai_dtk as number) + (akhir.estimasi_durasi_dtk as number);
  } else {
    narasiDtk = totalBobot / 15;
  }

  let mulai: number[];
  if (sc.every((s) => typeof s.mulai_dtk === "number")) {
    mulai = sc.map((s) => s.mulai_dtk as number);
  } else if (audioDtk === null && lengkap(naskah)) {
    mulai = sc.map((s) => s.estimasi_mulai_dtk as number);
  } else {
    let kumulatif = 0;
    mulai = bobot.map((b) => {
      const awal = (kumulatif / totalBobot) * narasiDtk;
      kumulatif += b;
      return awal;
    });
  }
  mulai = mulai.map((m, i) => (i === 0 ? Math.max(0, m) : m));
  for (let i = 1; i < mulai.length; i++) mulai[i] = Math.max(mulai[i], mulai[i - 1] + 0.2);

  const timeline = sc.map((s, i) => {
    const akhir = i < sc.length - 1 ? mulai[i + 1] : narasiDtk + EKOR_DTK;
    return {
      id: s.id,
      adegan: s.adegan ?? "langit",
      mulaiDtk: mulai[i],
      durasiDtk: Math.max(0.2, akhir - mulai[i]),
    };
  });
  return { timeline, narasiDtk };
}

/** Memecah narasi jadi potongan caption pendek dengan perkiraan waktu tiap kata. */
export function buatPotongan(naskah: Naskah, timeline: SceneTimeline[]): Potongan[] {
  const hasil: Potongan[] = [];

  naskah.scenes.forEach((scene, i) => {
    const tl = timeline[i];
    const kataTeks = scene.narasi.split(/\s+/).filter(Boolean);
    if (kataTeks.length === 0) return;

    const adalahAkhir = i === naskah.scenes.length - 1;
    const jendela = (tl.durasiDtk - (adalahAkhir ? EKOR_DTK : 0)) * 0.94;
    const bobotKata = kataTeks.map((k) => jumlahHuruf(k) + (akhirKalimat.test(k) ? 3 : 0));
    const total = bobotKata.reduce((a, b) => a + b, 0);

    let kumulatif = 0;
    const kata: Kata[] = kataTeks.map((teks, n) => {
      const mulai = tl.mulaiDtk + (kumulatif / total) * jendela;
      kumulatif += bobotKata[n];
      return { teks, mulai, selesai: tl.mulaiDtk + (kumulatif / total) * jendela };
    });

    const kelompok: Kata[][] = [];
    let sekarang: Kata[] = [];
    for (const k of kata) {
      sekarang.push(k);
      if (sekarang.length >= 5 || (sekarang.length >= 2 && akhirKalimat.test(k.teks))) {
        kelompok.push(sekarang);
        sekarang = [];
      }
    }
    if (sekarang.length) {
      if (sekarang.length === 1 && kelompok.length) kelompok[kelompok.length - 1].push(sekarang[0]);
      else kelompok.push(sekarang);
    }

    for (const g of kelompok) {
      hasil.push({ kata: g, mulai: g[0].mulai, selesai: g[g.length - 1].selesai });
    }
  });

  return hasil;
}
