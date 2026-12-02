import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { EKOR_DTK, Naskah, Potongan, buatPotongan, buatTimeline } from "./waktu";

export type VideoSayaProps = {
  naskah: Naskah;
  audioDtk: number | null;
  suara: string | null;
};

/* ------------------------------------------------------------------ */
/* Desain: editor kode gelap, 1080x1920, area aman atas/bawah dikosongkan */
/* ------------------------------------------------------------------ */

const C = {
  bg: "#0b0f17",
  panel: "#0d1117",
  panel2: "#161b22",
  garis: "#30363d",
  teks: "#e6edf3",
  redup: "#8b949e",
  biru: "#58a6ff",
  ungu: "#d2a8ff",
  hijau: "#3fb950",
  merah: "#ff7b72",
  kuning: "#e3b341",
  oranye: "#ffa657",
  cyan: "#79c0ff",
  string: "#a5d6ff",
};
const UI = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const KODE = 'Consolas, "Cascadia Code", "SF Mono", Menlo, "Courier New", monospace';

// Tata letak (piksel). Atas ±250 dan bawah ±440 dibiarkan kosong untuk kontrol platform.
const KEPALA_TOP = 250;
const BAR_TOP = 314;
const STAGE_LEFT = 60;
const STAGE_TOP = 340;
const STAGE_W = 960;
const STAGE_H = 880;
const CAP_TOP = 1240;
const CAP_H = 240;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------------------------- konteks waktu ---------------------------- */

type Ctx = {
  frame: number;
  fps: number;
  t: number; // detik
  S: number[]; // awal tiap scene (detik)
  E: number[]; // akhir tiap scene (detik)
  /** Waktu (detik) kata pertama di scene i yang cocok dengan pola; cadangan: awal scene + frac * durasi. */
  kata: (i: number, re: RegExp, frac?: number) => number;
  /** Progres 0..1 (ease out) mulai detik t0 selama dur detik. */
  rv: (t0: number, dur?: number) => number;
  /** Opacity 0..1 dengan fade masuk dan keluar pada rentang detik. */
  vis: (dari: number, sampai: number, fade?: number) => number;
};

/* ------------------------------ pewarna kode ------------------------------ */

const TOKEN =
  /("(?:[^"\\]|\\.)*"|f"(?:[^"\\]|\\.)*"|#.*$|\bValueError\b|\b(?:def|return|if|else|for|in|raise|not|class|and|or|is)\b|\b\d+\b|[A-Za-z_][A-Za-z0-9_]*(?=\())/g;

const warnaToken = (t: string): string => {
  if (t.startsWith('"') || t.startsWith('f"')) return C.string;
  if (t.startsWith("#")) return C.redup;
  if (t === "ValueError") return C.oranye;
  if (/^\d+$/.test(t)) return C.cyan;
  if (/^(def|return|if|else|for|in|raise|not|class|and|or|is)$/.test(t)) return C.merah;
  return C.ungu;
};

const Kode: React.FC<{ baris: string }> = ({ baris }) => {
  const out: React.ReactNode[] = [];
  const re = new RegExp(TOKEN.source, "g");
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(baris)) !== null) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    if (m.index > last) out.push(baris.slice(last, m.index));
    out.push(
      <span key={m.index} style={{ color: warnaToken(m[0]) }}>
        {m[0]}
      </span>
    );
    last = m.index + m[0].length;
  }
  if (last < baris.length) out.push(baris.slice(last));
  return <>{out}</>;
};

/* ------------------------------ komponen dasar ------------------------------ */

const Jendela: React.FC<{
  judul: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ judul, style, children }) => (
  <div
    style={{
      background: C.panel,
      border: `2px solid ${C.garis}`,
      borderRadius: 28,
      overflow: "hidden",
      boxShadow: "0 30px 80px rgba(0,0,0,.55)",
      ...style,
    }}
  >
    <div
      style={{
        height: 72,
        background: C.panel2,
        display: "flex",
        alignItems: "center",
        padding: "0 26px",
        gap: 12,
        borderBottom: `2px solid ${C.garis}`,
      }}
    >
      {["#ff5f56", "#ffbd2e", "#27c93f"].map((w) => (
        <div key={w} style={{ width: 20, height: 20, borderRadius: 10, background: w }} />
      ))}
      <div style={{ marginLeft: 24, fontFamily: KODE, fontSize: 26, color: C.redup }}>{judul}</div>
    </div>
    {children}
  </div>
);

const Pil: React.FC<{ warna: string; children: React.ReactNode; besar?: boolean }> = ({
  warna,
  children,
  besar,
}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 12,
      padding: besar ? "16px 34px" : "10px 24px",
      borderRadius: 999,
      border: `2px solid ${warna}`,
      background: "rgba(255,255,255,.04)",
      color: warna,
      fontFamily: UI,
      fontWeight: 700,
      fontSize: besar ? 40 : 28,
      letterSpacing: 1,
    }}
  >
    {children}
  </div>
);

const masuk = (r: number, jarak = 40): React.CSSProperties => ({
  opacity: r,
  transform: `translateY(${(1 - r) * jarak}px)`,
});

/** Pembungkus satu tampilan (satu atau beberapa scene) dengan fade, geser masuk, dan zoom pelan. */
const Tampil: React.FC<{
  c: Ctx;
  dari: number;
  sampai: number;
  children: React.ReactNode;
}> = ({ c, dari, sampai, children }) => {
  const o = c.vis(dari, sampai, 0.35);
  if (o <= 0) return null;
  const p = interpolate(c.frame, [dari * c.fps, sampai * c.fps], [0, 1], clamp);
  const m = interpolate(c.frame, [dari * c.fps, (dari + 0.5) * c.fps], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });
  return (
    <div
      style={{
        position: "absolute",
        left: STAGE_LEFT,
        top: STAGE_TOP,
        width: STAGE_W,
        height: STAGE_H,
        opacity: o,
        transform: `translateY(${(1 - m) * 30}px) scale(${1 + 0.025 * p})`,
        transformOrigin: "50% 40%",
      }}
    >
      <div style={{ position: "relative", width: STAGE_W, height: STAGE_H }}>{children}</div>
    </div>
  );
};

/* --------------------------------- latar --------------------------------- */

const Latar: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const s = frame / fps;
  const geser = (s * 14) % 80;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(1300px 1000px at 18% 12%, #12203a 0%, ${C.bg} 62%)`,
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(88,166,255,.07) 2px, transparent 2px), linear-gradient(90deg, rgba(88,166,255,.07) 2px, transparent 2px)",
          backgroundSize: "80px 80px",
          backgroundPosition: `${geser}px ${geser}px`,
          WebkitMaskImage: "radial-gradient(ellipse at 50% 45%, black 15%, transparent 75%)",
          maskImage: "radial-gradient(ellipse at 50% 45%, black 15%, transparent 75%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 620 + Math.sin(s * 0.5) * 60,
          top: 1180 + Math.cos(s * 0.4) * 40,
          width: 700,
          height: 700,
          borderRadius: 350,
          background: "radial-gradient(circle, rgba(210,168,255,.14), transparent 65%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -260 + Math.cos(s * 0.45) * 50,
          top: 260 + Math.sin(s * 0.35) * 50,
          width: 760,
          height: 760,
          borderRadius: 380,
          background: "radial-gradient(circle, rgba(88,166,255,.16), transparent 65%)",
        }}
      />
    </AbsoluteFill>
  );
};

/* --------------------------- kepala dan takarir --------------------------- */

const NAMA_BAB = ["PEMBUKA", "SUBSET CONSTRUCTION", "EQUIVALENT"];
const HURUF_BAB = ["A", "B", "C"];
const BAB_DARI_ADEGAN = [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2];
const BAB_MULAI_ADEGAN = [0, 3, 15];

const Kepala: React.FC<{ c: Ctx; adegan: number }> = ({ c, adegan }) => {
  const ci = BAB_DARI_ADEGAN[Math.min(adegan, BAB_DARI_ADEGAN.length - 1)];
  const r = c.rv(ci === 0 ? 0 : c.S[BAB_MULAI_ADEGAN[ci]] ?? 0, 0.45);
  const total = c.E[c.E.length - 1] - EKOR_DTK;
  const prog = Math.min(1, Math.max(0, c.t / Math.max(1, total)));
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: STAGE_LEFT,
          top: KEPALA_TOP,
          width: STAGE_W,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ ...masuk(r, 14), display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              background: C.biru,
              color: C.bg,
              fontFamily: UI,
              fontWeight: 800,
              fontSize: 30,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {HURUF_BAB[ci]}
          </div>
          <div style={{ fontFamily: UI, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: C.teks }}>
            {NAMA_BAB[ci]}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {HURUF_BAB.map((h, k) => (
            <div
              key={h}
              style={{
                width: k === ci ? 44 : 14,
                height: 14,
                borderRadius: 7,
                background: k <= ci ? C.biru : C.garis,
                opacity: k === ci ? 1 : 0.7,
              }}
            />
          ))}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: STAGE_LEFT,
          top: BAR_TOP,
          width: STAGE_W,
          height: 6,
          borderRadius: 3,
          background: C.garis,
          overflow: "hidden",
        }}
      >
        <div style={{ width: `${prog * 100}%`, height: 6, background: `linear-gradient(90deg, ${C.biru}, ${C.ungu})` }} />
      </div>
    </>
  );
};

const Takarir: React.FC<{ c: Ctx; potongan: Potongan[] }> = ({ c, potongan }) => {
  let idx = -1;
  for (let i = 0; i < potongan.length; i++) if (potongan[i].mulai <= c.t) idx = i;
  if (idx < 0) return null;
  const p = potongan[idx];
  const berikut = potongan[idx + 1];
  const tahan = berikut ? Math.min(berikut.mulai, p.selesai + 1.2) : p.selesai + 1.2;
  if (c.t > tahan) return null;
  const m = interpolate(c.frame, [p.mulai * c.fps, p.mulai * c.fps + 6], [0, 1], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: STAGE_LEFT,
        top: CAP_TOP,
        width: STAGE_W,
        height: CAP_H,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          opacity: m,
          transform: `translateY(${(1 - m) * 18}px) scale(${0.96 + 0.04 * m})`,
          background: "rgba(13,17,23,.84)",
          border: `2px solid ${C.garis}`,
          borderRadius: 32,
          padding: "24px 36px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "4px 18px",
          maxWidth: 940,
          boxShadow: "0 20px 60px rgba(0,0,0,.5)",
        }}
      >
        {p.kata.map((k, n) => {
          const sudah = c.t >= k.mulai;
          const kini = sudah && c.t < k.selesai;
          return (
            <span
              key={n}
              style={{
                fontFamily: UI,
                fontWeight: 700,
                fontSize: 52,
                lineHeight: 1.28,
                color: kini ? C.kuning : sudah ? C.teks : "#6e7681",
              }}
            >
              {k.teks}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ===================================================================== */
/* Komponen kode bersama                                                  */
/* ===================================================================== */

type LB = { no?: number; t: string };

const Baris: React.FC<{
  no?: number;
  t: string;
  aktif: number;
  rgb?: string;
  ukuran?: number;
  tinggi?: number;
}> = ({ no, t, aktif, rgb = "88,166,255", ukuran = 26, tinggi = 44 }) => (
  <div
    style={{
      display: "flex",
      height: t === "" ? 20 : tinggi,
      alignItems: "center",
      fontFamily: KODE,
      fontSize: ukuran,
      whiteSpace: "pre",
      opacity: 0.32 + 0.68 * aktif,
      background: `rgba(${rgb},${0.14 * aktif})`,
      borderLeft: `5px solid rgba(${rgb},${aktif})`,
      color: C.teks,
    }}
  >
    <div style={{ width: 66, textAlign: "right", color: "#6e7681", marginRight: 22, flex: "none" }}>
      {no === undefined ? "" : no}
    </div>
    <div>
      <Kode baris={t} />
    </div>
  </div>
);

const KodeJendela: React.FC<{
  judul: string;
  baris: LB[];
  aktif: number[];
  rgb?: (string | undefined)[];
  tinggi: number;
  tinggiBaris?: number;
  ukuran?: number;
}> = ({ judul, baris, aktif, rgb, tinggi, tinggiBaris, ukuran }) => (
  <Jendela judul={judul} style={{ height: tinggi }}>
    <div style={{ padding: "22px 28px 0 20px" }}>
      {baris.map((b, k) => (
        <Baris key={k} no={b.no} t={b.t} aktif={aktif[k] ?? 0} rgb={rgb ? rgb[k] : undefined} tinggi={tinggiBaris} ukuran={ukuran} />
      ))}
    </div>
  </Jendela>
);

const Hasil: React.FC<{ warna?: string; children: React.ReactNode; ukuran?: number }> = ({
  warna = C.hijau,
  children,
  ukuran = 36,
}) => (
  <div
    style={{
      display: "inline-block",
      fontFamily: KODE,
      fontWeight: 700,
      fontSize: ukuran,
      padding: "6px 24px",
      borderRadius: 14,
      color: warna,
      background: "rgba(255,255,255,.04)",
      border: `2px solid ${warna}`,
    }}
  >
    {children}
  </div>
);

const Panel: React.FC<{ top: number; height: number; label: string; r: number; children: React.ReactNode }> = ({
  top,
  height,
  label,
  r,
  children,
}) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top,
      width: STAGE_W,
      height,
      boxSizing: "border-box",
      background: C.panel,
      border: `2px solid ${C.garis}`,
      borderRadius: 24,
      padding: "18px 30px",
      ...masuk(r, 24),
    }}
  >
    <div style={{ fontFamily: UI, fontWeight: 700, fontSize: 22, letterSpacing: 5, color: C.redup, marginBottom: 6 }}>
      {label}
    </div>
    {children}
  </div>
);

const Jejak: React.FC<{ r: number; children: React.ReactNode; warna?: string }> = ({ r, children, warna = C.teks }) => (
  <div
    style={{
      ...masuk(r, 12),
      fontFamily: KODE,
      fontSize: 26,
      color: warna,
      height: 46,
      display: "flex",
      alignItems: "center",
      gap: 16,
      whiteSpace: "pre",
    }}
  >
    {children}
  </div>
);

const Lingkaran: React.FC<{ nama: string; aktif?: boolean; ukuran?: number; r?: number; pulsa?: number }> = ({
  nama,
  aktif = true,
  ukuran = 120,
  r = 1,
  pulsa = 0,
}) => (
  <div
    style={{
      width: ukuran,
      height: ukuran,
      borderRadius: ukuran / 2,
      boxSizing: "border-box",
      border: `4px solid ${aktif ? C.kuning : C.garis}`,
      background: aktif ? "rgba(227,179,65,.22)" : C.panel2,
      color: aktif ? C.kuning : C.redup,
      fontFamily: KODE,
      fontWeight: 700,
      fontSize: 40,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      opacity: r,
      transform: `scale(${0.6 + 0.4 * r})`,
      boxShadow: aktif ? `0 0 ${50 * pulsa}px rgba(227,179,65,${0.5 * pulsa})` : undefined,
    }}
  >
    {nama}
  </div>
);

/** Menyala dari detik a, padam pada detik b (bila ada). */
const sorot = (c: Ctx, a: number, b?: number): number =>
  Math.max(0, c.rv(a, 0.35) - (b === undefined ? 0 : c.rv(b, 0.35)));

const MERAH = "255,123,114";
const HIJAU = "63,185,80";

/* ===================================================================== */
/* BAB A: PEMBUKA  (scene 1 sampai 3, tampil sejak detik 0)             */
/* ===================================================================== */

const AGENDA = [
  { nama: "to_dfa", baris: "baris 149", warna: C.biru, scene: 0, re: /^to_dfa$/ },
  { nama: "equivalent", baris: "baris 174", warna: C.hijau, scene: 1, re: /^equivalent$/ },
];

const AdeganJudul: React.FC<{ c: Ctx }> = ({ c }) => {
  const r1 = c.rv(0.1, 0.7);
  const r2 = c.rv(0.3, 0.7);
  const r3 = c.rv(0.5, 0.7);
  const rNama = c.rv(0.6, 0.7);
  const rLan = c.rv(0.9, 0.6);
  const rKonv = c.rv(c.kata(2, /^konversi$/, 0.6), 0.6);
  return (
    <div style={{ display: "flex", flexDirection: "column", height: STAGE_H, justifyContent: "center", gap: 14 }}>
      <div
        style={{
          ...masuk(r1, 24),
          fontFamily: UI,
          fontWeight: 700,
          fontSize: 30,
          letterSpacing: 8,
          color: C.biru,
        }}
      >
        TEORI BAHASA DAN AUTOMATA
      </div>
      <div style={{ ...masuk(r1), fontFamily: UI, fontWeight: 800, fontSize: 150, lineHeight: 1.0, color: C.teks }}>
        Part 3
      </div>
      <div
        style={{
          ...masuk(r2),
          fontFamily: UI,
          fontWeight: 800,
          fontSize: 92,
          lineHeight: 1.05,
          background: `linear-gradient(90deg, ${C.biru}, ${C.ungu})`,
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          width: "fit-content",
        }}
      >
        NFA → DFA
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 6, ...masuk(r3, 24) }}>
        <Pil warna={C.cyan}>{"</>  Penjelasan Source Code"}</Pil>
        <div style={masuk(rLan, 24)}>
          <Pil warna={C.kuning}>LANJUTAN DARI PART 2</Pil>
        </div>
      </div>
      <div
        style={{
          ...masuk(rNama, 40),
          marginTop: 8,
          display: "flex",
          alignItems: "center",
          gap: 26,
          padding: "20px 30px",
          background: C.panel2,
          border: `2px solid ${C.garis}`,
          borderRadius: 28,
          width: "fit-content",
          boxShadow: "0 24px 60px rgba(0,0,0,.45)",
        }}
      >
        <div
          style={{
            width: 88,
            height: 88,
            borderRadius: 44,
            background: `linear-gradient(135deg, ${C.biru}, ${C.ungu})`,
            color: C.bg,
            fontFamily: UI,
            fontWeight: 800,
            fontSize: 50,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          S
        </div>
        <div>
          <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 52, color: C.teks }}>Sofiang</div>
          <div style={{ fontFamily: UI, fontWeight: 600, fontSize: 28, color: C.redup, letterSpacing: 3 }}>PEMBICARA</div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 10 }}>
        {AGENDA.map((a) => {
          const r = c.rv(c.kata(a.scene, a.re, 0.2), 0.55);
          return (
            <div
              key={a.nama}
              style={{
                opacity: r,
                transform: `translateX(${(1 - r) * -70}px)`,
                height: 96,
                boxSizing: "border-box",
                background: C.panel2,
                border: `2px solid ${a.warna}`,
                borderRadius: 24,
                display: "flex",
                alignItems: "center",
                gap: 24,
                padding: "0 30px",
              }}
            >
              <div style={{ flex: 1, fontFamily: KODE, fontWeight: 700, fontSize: 44, color: C.teks }}>{a.nama}</div>
              <div style={{ fontFamily: KODE, fontSize: 26, color: C.redup }}>{a.baris}</div>
            </div>
          );
        })}
      </div>
      <div style={{ ...masuk(rKonv, 24), marginTop: 2 }}>
        <Pil warna={C.kuning}>BAGIAN KONVERSI</Pil>
      </div>
    </div>
  );
};

/* ===================================================================== */
/* BAB B: to_dfa (SUBSET CONSTRUCTION)  (scene 4 sampai 15)             */
/* ===================================================================== */

const TO_DFA: LB[] = [
  { no: 149, t: "def to_dfa(self):" },
  { no: 152, t: "    start_set = frozenset(self.closure({self.start}))" },
  { no: 154, t: "    queue, seen, order, delta = deque([start_set])," },
  { t: "        {start_set}, [start_set], {}" },
  { no: 155, t: "    while queue:" },
  { no: 156, t: "        cur = queue.popleft()" },
  { no: 157, t: "        for a in self.alphabet:" },
  { no: 158, t: "            moved = self.move(cur, a)" },
  { no: 159, t: "            tgt = frozenset(self.closure(moved))" },
  { no: 160, t: "            new = tgt not in seen" },
  { no: 164, t: "            if new:" },
  { no: 165, t: "                seen.add(tgt)" },
  { no: 166, t: "                order.append(tgt)" },
  { no: 167, t: "                queue.append(tgt)" },
  { no: 168, t: "    finals = [fmt(s) for s in order if s & self.finals]" },
];

type Grup = { rows: number[]; t: number; rgb?: string };

/** Setiap grup menyala dari waktunya sampai grup berikutnya dimulai. */
const aktifDariGrup = (c: Ctx, grup: Grup[], jumlahBaris: number): number[] =>
  Array.from({ length: jumlahBaris }, (_, row) => {
    let a = 0;
    grup.forEach((g, gi) => {
      if (g.rows.indexOf(row) >= 0) {
        const next = grup[gi + 1];
        a = Math.max(a, sorot(c, g.t, next ? next.t : undefined));
      }
    });
    return a;
  });

const BabToDfa: React.FC<{ c: Ctx }> = ({ c }) => {
  const tDef = c.kata(3, /^to_dfa$/, 0.05);
  const tStart = c.kata(5, /ε-closure/, 0.3);
  const tFro = c.kata(6, /frozenset/, 0.85);
  const tKunci = c.kata(7, /^kunci$/, 0.6);
  const tDeque = c.kata(8, /^deque$/, 0.8);
  const tBfs = c.kata(9, /berurutan/, 0.4);
  const tSimbol = c.kata(10, /^simbol$/, 0.3);
  const tClo = c.kata(10, /closure/, 0.7);
  const tHasil = c.kata(11, /hasilnya/, 0.1);
  const tTandai = c.kata(11, /ditandai/, 0.5);
  const tMasuk = c.kata(12, /dimasukkan/, 0.05);
  const tKosong = c.kata(13, /kosong,/, 0.3);
  const tSelesai = c.kata(13, /^selesai$/, 0.8);
  const tMemuat = c.kata(14, /memuat/, 0.05);
  const tMenjadi = c.kata(14, /menjadi/, 0.6);

  const grup: Grup[] = [
    { rows: [0], t: tDef },
    { rows: [1], t: tStart },
    { rows: [1, 8], t: tFro },
    { rows: [2, 3], t: tKunci },
    { rows: [2, 3], t: tDeque },
    { rows: [4, 5], t: tBfs },
    { rows: [6], t: tSimbol },
    { rows: [7, 8], t: tClo },
    { rows: [9, 10], t: tHasil },
    { rows: [11, 12, 13], t: tMasuk },
    { rows: [4], t: tKosong, rgb: HIJAU },
    { rows: [14], t: tMemuat, rgb: HIJAU },
  ];
  const aktif = aktifDariGrup(c, grup, TO_DFA.length);
  const rgb: (string | undefined)[] = TO_DFA.map((_, row) => (row === 4 || row === 14 ? HIJAU : undefined));
  // baris 4 (while queue) biru saat BFS, hijau saat "antrian kosong"
  const hijauWhile = sorot(c, tKosong);
  rgb[4] = hijauWhile > 0.5 ? HIJAU : undefined;
  rgb[14] = HIJAU;

  const stage = (a: number, b: number): number => c.vis(c.S[a], c.E[b] + 0.2, 0.25);

  return (
    <>
      <div style={{ ...masuk(c.rv(c.S[3] + 0.1, 0.6)), position: "absolute", left: 0, top: 0, width: STAGE_W }}>
        <KodeJendela
          judul="Otomata.py.py  ·  class NFA"
          baris={TO_DFA}
          aktif={aktif}
          rgb={rgb}
          tinggi={646}
          tinggiBaris={36}
          ukuran={24}
        />
      </div>
      <Panel top={670} height={210} label="JEJAK  ·  NFA berakhiran 01" r={c.rv(c.S[3] + 0.2, 0.6)}>
        {/* scene 4: subset construction */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 60, opacity: stage(3, 4) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, ...masuk(c.rv(c.kata(4, /^subset$/, 0.5), 0.4), 14) }}>
            <Hasil warna={C.biru} ukuran={34}>
              NFA
            </Hasil>
            <div style={{ fontFamily: UI, fontSize: 40, color: C.redup }}>→</div>
            <Hasil warna={C.hijau} ukuran={34}>
              DFA
            </Hasil>
          </div>
          <div style={{ fontFamily: UI, fontWeight: 600, fontSize: 28, color: C.redup, marginTop: 16, opacity: c.rv(c.kata(4, /construction/, 0.8), 0.4) }}>
            tiap state DFA = himpunan state NFA
          </div>
        </div>
        {/* scene 5: state awal */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 70, opacity: stage(5, 5) }}>
          <Jejak r={c.rv(tStart, 0.4)} warna={C.kuning}>
            {"Langkah 1: ε-closure(q0) = {q0}  → state awal DFA"}
          </Jejak>
        </div>
        {/* scene 6-7: frozenset sebagai kunci */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 66, opacity: stage(6, 7) }}>
          <Jejak r={c.rv(tFro, 0.4)}>{"frozenset({q0,q1})"}</Jejak>
          <div style={{ marginTop: 8, ...masuk(c.rv(tKunci, 0.4), 14) }}>
            <Hasil warna={C.hijau} ukuran={32}>
              bisa dipakai sebagai kunci ✔
            </Hasil>
          </div>
        </div>
        {/* scene 8-9: antrian BFS */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 62, opacity: stage(8, 9) }}>
          <Jejak r={c.rv(tDeque, 0.4)}>{"queue = deque([{q0}])"}</Jejak>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 6 }}>
            {["{q0}", "{q0,q1}", "{q0,q2}"].map((s, k) => (
              <React.Fragment key={s}>
                <div style={masuk(c.rv(tBfs + k * 0.45, 0.4), 14)}>
                  <Hasil warna={C.cyan} ukuran={30}>
                    {s}
                  </Hasil>
                </div>
                {k < 2 ? <div style={{ fontFamily: UI, fontSize: 34, color: C.redup, opacity: c.rv(tBfs + k * 0.45 + 0.3, 0.3) }}>→</div> : null}
              </React.Fragment>
            ))}
          </div>
        </div>
        {/* scene 10: setiap simbol */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 64, opacity: stage(10, 10) }}>
          <Jejak r={c.rv(tSimbol, 0.4)}>{"δ'({q0}, 0) = {q0,q1}"}</Jejak>
          <Jejak r={c.rv(tClo, 0.4)}>{"δ'({q0}, 1) = {q0}"}</Jejak>
        </div>
        {/* scene 11-12: state baru, masuk antrian */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 64, opacity: stage(11, 12) }}>
          <Jejak r={c.rv(tHasil, 0.4)}>
            <span>{"δ'({q0}, 0) = {q0,q1}"}</span>
            <span style={{ color: C.kuning, opacity: c.rv(tTandai, 0.4) }}>{"★ state baru"}</span>
          </Jejak>
          <Jejak r={c.rv(tMasuk, 0.4)} warna={C.cyan}>
            {"queue.append({q0,q1})"}
          </Jejak>
        </div>
        {/* scene 13: antrian kosong */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 70, opacity: stage(13, 13) }}>
          <div style={masuk(c.rv(tKosong, 0.4), 14)}>
            <Hasil warna={C.hijau} ukuran={40}>
              antrian kosong ✔ selesai
            </Hasil>
          </div>
          <div style={{ opacity: c.rv(tSelesai, 0.3) }} />
        </div>
        {/* scene 14-15: state akhir */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 64, opacity: stage(14, 14) }}>
          <Jejak r={c.rv(tMemuat, 0.4)} warna={C.cyan}>
            {"{q0,q2} ∩ {q2} ≠ ∅"}
          </Jejak>
          <div style={{ marginTop: 6, ...masuk(c.rv(tMenjadi, 0.4), 14) }}>
            <Hasil warna={C.hijau} ukuran={34}>
              ✔ state akhir DFA: {"{q0,q2}"}
            </Hasil>
          </div>
        </div>
      </Panel>
    </>
  );
};

/* ===================================================================== */
/* BAB C: equivalent  (scene 16 sampai 20)                               */
/* ===================================================================== */

const EQUIV: LB[] = [
  { no: 174, t: "def equivalent(nfa, dfa, maxlen=6):" },
  { no: 175, t: "    total = 0" },
  { no: 176, t: "    for n in range(maxlen + 1):" },
  { no: 177, t: "        for tup in product(nfa.alphabet, repeat=n):" },
  { no: 178, t: '            w = "".join(tup)' },
  { no: 179, t: "            total += 1" },
  { no: 180, t: "            if nfa.accepts(w) != dfa.accepts(w):" },
  { no: 181, t: "                return False, total, w" },
  { no: 182, t: "    return True, total, None" },
];

const BabEquivalent: React.FC<{ c: Ctx }> = ({ c }) => {
  const tYakin = c.kata(15, /yakin/, 0.3);
  const tProd = c.kata(16, /itertools/, 0.6);
  const tPanjang = c.kata(17, /panjang/, 0.45);
  const t127 = c.kata(18, /^127$/, 0.2);
  const tBiner = c.kata(19, /biner/, 0.3);
  const tBanding = c.kata(20, /membandingkan/, 0.1);
  const tNfa = c.kata(20, /^NFA$/, 0.6);
  const tDfa = c.kata(20, /^DFA$/, 0.85);

  const grup: Grup[] = [
    { rows: [0], t: tYakin },
    { rows: [0, 3], t: tProd },
    { rows: [2, 3], t: tPanjang },
    { rows: [4, 5], t: t127 },
    { rows: [6, 7, 8], t: tBanding, rgb: HIJAU },
  ];
  const aktif = aktifDariGrup(c, grup, EQUIV.length);
  const rgb: (string | undefined)[] = EQUIV.map((_, row) => (row === 8 ? HIJAU : undefined));

  const stage = (a: number, b: number): number => c.vis(c.S[a], c.E[b] + 0.2, 0.25);

  // pencacah total: naik sampai 127 pada kata "127"
  const hitung = Math.round(
    127 *
      interpolate(c.frame, [c.S[18] * c.fps, (t127 + 0.6) * c.fps], [0, 1], {
        ...clamp,
        easing: Easing.inOut(Easing.cubic),
      })
  );

  return (
    <>
      <div style={{ ...masuk(c.rv(c.S[15] + 0.1, 0.6)), position: "absolute", left: 0, top: 0, width: STAGE_W }}>
        <KodeJendela judul="Otomata.py.py  ·  equivalent" baris={EQUIV} aktif={aktif} rgb={rgb} tinggi={520} tinggiBaris={44} ukuran={24} />
      </div>
      <Panel top={548} height={320} label="UJI EKUIVALENSI  ·  alfabet biner {0, 1}" r={c.rv(c.S[15] + 0.2, 0.6)}>
        {/* scene 16-17: NFA = DFA? dan product */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 66, opacity: stage(15, 16) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, ...masuk(c.rv(tYakin, 0.4), 14) }}>
            <Hasil warna={C.biru} ukuran={34}>
              NFA
            </Hasil>
            <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 44, color: C.kuning }}>=?</div>
            <Hasil warna={C.hijau} ukuran={34}>
              DFA
            </Hasil>
          </div>
          <div style={{ marginTop: 22, opacity: c.rv(tProd, 0.4) }}>
            <div style={{ fontFamily: KODE, fontSize: 26, color: C.teks, whiteSpace: "pre" }}>
              <Kode baris={'product(["0", "1"], repeat=2)'} />
            </div>
            <div style={{ display: "flex", gap: 14, marginTop: 14 }}>
              {["00", "01", "10", "11"].map((w, k) => (
                <div key={w} style={masuk(c.rv(tProd + 0.3 + k * 0.2, 0.4), 12)}>
                  <Hasil warna={C.cyan} ukuran={32}>
                    {w}
                  </Hasil>
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* scene 18: panjang 0 sampai 6 */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 62, opacity: stage(17, 17) }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} style={masuk(c.rv(tPanjang + n * 0.35, 0.4), 12)}>
                <div
                  style={{
                    fontFamily: KODE,
                    fontWeight: 700,
                    fontSize: 28,
                    color: C.cyan,
                    border: `2px solid ${C.cyan}`,
                    borderRadius: 12,
                    padding: "6px 14px",
                    textAlign: "center",
                    minWidth: 96,
                  }}
                >
                  <div style={{ fontSize: 20, color: C.redup }}>n = {n}</div>
                  {Math.pow(2, n)}
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 16, fontFamily: UI, fontWeight: 600, fontSize: 26, color: C.redup, opacity: c.rv(tPanjang + 1.2, 0.4) }}>
            semua string panjang 0 sampai 6
          </div>
        </div>
        {/* scene 19: 127 string */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 54, opacity: stage(18, 19) }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 24, justifyContent: "center" }}>
            <div style={{ fontFamily: KODE, fontWeight: 700, fontSize: 120, lineHeight: 1.05, color: C.teks }}>{hitung}</div>
            <div style={{ fontFamily: UI, fontWeight: 700, fontSize: 40, color: C.biru }}>string</div>
          </div>
          <div style={{ textAlign: "center", fontFamily: KODE, fontSize: 26, color: C.redup, marginTop: 8, opacity: c.rv(t127, 0.4) }}>
            1 + 2 + 4 + 8 + 16 + 32 + 64 = 127
          </div>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 14, ...masuk(c.rv(tBiner, 0.5), 14) }}>
            <Hasil warna={C.cyan} ukuran={28}>
              alfabet biner {"{0, 1}"}
            </Hasil>
          </div>
        </div>
        {/* scene 20: membandingkan */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 60, opacity: stage(20, 20) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, ...masuk(c.rv(tBanding, 0.4), 14), flexWrap: "wrap" }}>
            <div style={masuk(c.rv(tNfa, 0.4), 12)}>
              <Hasil warna={C.biru} ukuran={28}>
                nfa.accepts(w)
              </Hasil>
            </div>
            <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 40, color: C.kuning, opacity: c.rv(tDfa - 0.2, 0.3) }}>=</div>
            <div style={masuk(c.rv(tDfa, 0.4), 12)}>
              <Hasil warna={C.hijau} ukuran={28}>
                dfa.accepts(w)
              </Hasil>
            </div>
          </div>
          <div style={{ marginTop: 26, ...masuk(c.rv(tDfa + 0.5, 0.5), 16) }}>
            <Hasil warna={C.hijau} ukuran={38}>
              {"(True, 127, None)  ✔"}
            </Hasil>
          </div>
        </div>
      </Panel>
    </>
  );
};

/* --------------------- cadangan bila jumlah scene beda --------------------- */

const AdeganUmum: React.FC<{ c: Ctx; i: number }> = ({ c, i }) => {
  const r = c.rv(c.S[i] + 0.1, 0.6);
  return (
    <div style={{ ...masuk(r, 30), position: "absolute", left: 0, top: 200, width: STAGE_W }}>
      <Jendela judul="Otomata.py.py" style={{ height: 420 }}>
        <div
          style={{
            height: 348,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: UI,
            fontWeight: 800,
            fontSize: 120,
            color: C.biru,
          }}
        >
          {String(i + 1).padStart(2, "0")}
        </div>
      </Jendela>
    </div>
  );
};

/* ================================ utama ================================ */

export const VideoSaya: React.FC<VideoSayaProps> = ({ naskah, audioDtk, suara }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { timeline } = useMemo(() => buatTimeline(naskah, audioDtk), [naskah, audioDtk]);
  const potongan = useMemo(() => buatPotongan(naskah, timeline), [naskah, timeline]);

  if (timeline.length === 0) {
    return <AbsoluteFill style={{ background: C.bg }} />;
  }

  const t = frame / fps;
  const S = timeline.map((x) => x.mulaiDtk);
  const E = timeline.map((x) => x.mulaiDtk + x.durasiDtk);

  const kata = (i: number, re: RegExp, frac = 0.3): number => {
    const dari = S[i];
    const sampai = E[i];
    for (const p of potongan) {
      for (const k of p.kata) {
        if (k.mulai >= dari - 0.001 && k.mulai < sampai - 0.001 && re.test(k.teks)) return k.mulai;
      }
    }
    return dari + frac * (sampai - dari);
  };
  const rv = (t0: number, dur = 0.5): number =>
    interpolate(frame, [t0 * fps, (t0 + dur) * fps], [0, 1], {
      ...clamp,
      easing: Easing.out(Easing.cubic),
    });
  const vis = (dari: number, sampai: number, fade = 0.3): number => {
    const f = Math.max(0.05, Math.min(fade, (sampai - dari) / 3));
    return interpolate(frame, [dari * fps, (dari + f) * fps, (sampai - f) * fps, sampai * fps], [0, 1, 1, 0], clamp);
  };
  const c: Ctx = { frame, fps, t, S, E, kata, rv, vis };

  let adegan = 0;
  for (let i = 0; i < S.length; i++) if (S[i] <= t) adegan = i;

  const khusus = timeline.length === 21;
  const lap = 0.2; // tumpang tindih fade antar-tampilan
  const akhirVideo = E[E.length - 1];

  const fadeKeluar = interpolate(frame, [durationInFrames - Math.round(EKOR_DTK * fps), durationInFrames], [1, 0], clamp);
  const fadeMasuk = interpolate(frame, [0, 8], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      {suara ? <Audio src={staticFile("episode/" + suara)} /> : null}
      <Latar frame={frame} fps={fps} />
      <AbsoluteFill style={{ opacity: fadeKeluar * fadeMasuk }}>
        <Kepala c={c} adegan={adegan} />
        {khusus ? (
          <>
            <Tampil c={c} dari={0} sampai={E[2] + lap}>
              <AdeganJudul c={c} />
            </Tampil>
            <Tampil c={c} dari={S[3]} sampai={E[14] + lap}>
              <BabToDfa c={c} />
            </Tampil>
            <Tampil c={c} dari={S[15]} sampai={Math.min(E[20], akhirVideo)}>
              <BabEquivalent c={c} />
            </Tampil>
          </>
        ) : (
          timeline.map((_, i) => (
            <Tampil key={i} c={c} dari={S[i]} sampai={E[i] + (i < timeline.length - 1 ? lap : 0)}>
              <AdeganUmum c={c} i={i} />
            </Tampil>
          ))
        )}
        <Takarir c={c} potongan={potongan} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
