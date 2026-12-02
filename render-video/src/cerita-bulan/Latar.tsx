import React from "react";
import { Easing, interpolate, random } from "remotion";
import type { SceneTimeline } from "../waktu";

export const W = 1080;
export const H = 1920;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- Posisi bulan per adegan ---------- */
type Pose = { x: number; y: number; r: number };
const POSE: Record<string, Pose> = {
  langit: { x: 540, y: 560, r: 210 },
  desa: { x: 800, y: 480, r: 150 },
  teras: { x: 810, y: 410, r: 135 },
  penutup: { x: 540, y: 720, r: 190 },
};
const poseDari = (adegan: string): Pose => POSE[adegan] ?? POSE.langit;

export function posisiBulan(t: number, timeline: SceneTimeline[], totalDtk: number): Pose {
  const poses = timeline.map((s) => poseDari(s.adegan));
  const xs: number[] = [0];
  const ps: Pose[] = [poses[0]];
  for (let i = 1; i < timeline.length; i++) {
    const h = Math.min(1.1, timeline[i].durasiDtk * 0.6);
    xs.push(timeline[i].mulaiDtk, timeline[i].mulaiDtk + h);
    ps.push(poses[i - 1], poses[i]);
  }
  xs.push(xs[xs.length - 1] + 1000);
  ps.push(ps[ps.length - 1]);

  const ease = { ...clamp, easing: Easing.inOut(Easing.cubic) };
  let x = interpolate(t, xs, ps.map((p) => p.x), ease);
  let y = interpolate(t, xs, ps.map((p) => p.y), ease);
  let r = interpolate(t, xs, ps.map((p) => p.r), ease);

  // Bulan naik pelan dari balik awan di awal video.
  y += interpolate(t, [0.2, 3.4], [340, 0], { ...clamp, easing: Easing.out(Easing.cubic) });

  // Adegan penutup: bulan makin besar sampai video selesai.
  const akhir = timeline[timeline.length - 1];
  if (akhir.adegan === "penutup") {
    r *= interpolate(t, [akhir.mulaiDtk, totalDtk], [1, 2.3], { ...clamp, easing: Easing.inOut(Easing.quad) });
  }
  return { x, y, r };
}

/* ---------- Langit ---------- */
export const Langit: React.FC = () => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
    <defs>
      <linearGradient id="langitMalam" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#050824" />
        <stop offset="0.45" stopColor="#101a4a" />
        <stop offset="0.75" stopColor="#26356f" />
        <stop offset="1" stopColor="#3b3f78" />
      </linearGradient>
    </defs>
    <rect width={W} height={H} fill="url(#langitMalam)" />
  </svg>
);

const BINTANG = Array.from({ length: 90 }, (_, i) => ({
  x: random(`bx${i}`) * W,
  y: random(`by${i}`) * H * 0.62,
  r: 1 + random(`br${i}`) * 2.2,
  fase: random(`bf${i}`) * 6.28,
  laju: 0.8 + random(`bl${i}`) * 1.6,
}));

export const Bintang: React.FC<{ t: number }> = ({ t }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
    {BINTANG.map((b, i) => {
      const kilau = 0.5 + 0.5 * Math.sin(t * b.laju + b.fase);
      const muncul = interpolate(t, [0.2 + (i % 12) * 0.12, 1.6 + (i % 12) * 0.12], [0, 1], clamp);
      return <circle key={i} cx={b.x} cy={b.y} r={b.r * (0.8 + 0.5 * kilau)} fill="#fff6dc" opacity={(0.25 + 0.65 * kilau) * muncul} />;
    })}
  </svg>
);

/* ---------- Bulan ---------- */
const KAWAH = [
  [-0.32, -0.26, 0.19],
  [0.27, 0.1, 0.23],
  [-0.1, 0.42, 0.14],
  [0.36, -0.38, 0.1],
  [-0.5, 0.14, 0.09],
  [0.05, -0.12, 0.08],
];

export const Bulan: React.FC<{ pose: Pose; t: number }> = ({ pose, t }) => {
  const { x, y, r } = pose;
  const napas = 1 + 0.015 * Math.sin(t * 1.3);
  const muncul = interpolate(t, [0, 1.2], [0, 1], clamp);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }} opacity={muncul}>
      <defs>
        <radialGradient id="cahayaBulan">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.55" />
          <stop offset="0.35" stopColor="#ffe3a0" stopOpacity="0.2" />
          <stop offset="1" stopColor="#ffe3a0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="wajahBulan" cx="0.36" cy="0.32" r="0.85">
          <stop offset="0" stopColor="#fffdf0" />
          <stop offset="0.55" stopColor="#f8e6a8" />
          <stop offset="1" stopColor="#dfc27a" />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r * 3.6 * napas} fill="url(#cahayaBulan)" />
      <circle cx={x} cy={y} r={r * 1.7 * napas} fill="url(#cahayaBulan)" />
      <circle cx={x} cy={y} r={r} fill="url(#wajahBulan)" />
      {KAWAH.map(([dx, dy, dr], i) => (
        <circle key={i} cx={x + dx * r} cy={y + dy * r} r={dr * r} fill="#c9a863" opacity={0.28} />
      ))}
    </svg>
  );
};

/* ---------- Awan ---------- */
const BadanAwan: React.FC<{ x: number; y: number; skala: number; opacity?: number }> = ({ x, y, skala, opacity = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${skala})`} opacity={opacity}>
    <ellipse cx={0} cy={10} rx={150} ry={40} fill="url(#warnaAwan)" />
    <ellipse cx={-90} cy={-12} rx={78} ry={46} fill="url(#warnaAwan)" />
    <ellipse cx={8} cy={-36} rx={92} ry={58} fill="url(#warnaAwan)" />
    <ellipse cx={104} cy={-6} rx={84} ry={42} fill="url(#warnaAwan)" />
    <ellipse cx={4} cy={-52} rx={60} ry={20} fill="#ffe9b8" opacity={0.1} />
  </g>
);

const AWAN_LATAR = [
  { x0: 100, y: 260, s: 1.3, laju: 9, o: 0.28 },
  { x0: 700, y: 420, s: 1.7, laju: 6, o: 0.22 },
  { x0: 380, y: 980, s: 2.1, laju: 5, o: 0.2 },
  { x0: 900, y: 140, s: 1.1, laju: 12, o: 0.22 },
];

export const Awan: React.FC<{ t: number }> = ({ t }) => {
  const kiri = interpolate(t, [1.6, 6.2], [380, -480], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const kanan = interpolate(t, [1.8, 6.6], [720, 1580], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const lebar = W + 700;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="warnaAwan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a5a9a" />
          <stop offset="1" stopColor="#1b2556" />
        </linearGradient>
      </defs>
      {AWAN_LATAR.map((a, i) => (
        <BadanAwan key={i} x={((a.x0 + t * a.laju + 350) % lebar) - 350} y={a.y} skala={a.s} opacity={a.o} />
      ))}
      <BadanAwan x={kiri} y={820} skala={2.5} opacity={0.97} />
      <BadanAwan x={kanan} y={850} skala={2.7} opacity={0.97} />
    </svg>
  );
};

/* ---------- Kunang-kunang ---------- */
export const Kunang: React.FC<{ t: number; jumlah: number; x0: number; x1: number; y0: number; y1: number; sumber: string }> = ({
  t,
  jumlah,
  x0,
  x1,
  y0,
  y1,
  sumber,
}) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
    {Array.from({ length: jumlah }, (_, i) => {
      const bx = x0 + random(`${sumber}x${i}`) * (x1 - x0);
      const by = y0 + random(`${sumber}y${i}`) * (y1 - y0);
      const f = random(`${sumber}f${i}`) * 6.28;
      const px = bx + Math.sin(t * 0.7 + f) * 46 + Math.sin(t * 1.9 + f * 2) * 14;
      const py = by + Math.cos(t * 0.55 + f) * 34;
      const kedip = Math.max(0, Math.sin(t * 2.2 + f * 3));
      return (
        <g key={i} opacity={0.15 + 0.85 * kedip}>
          <circle cx={px} cy={py} r={13} fill="#d9ff7a" opacity={0.22} />
          <circle cx={px} cy={py} r={4} fill="#f4ffb0" />
        </g>
      );
    })}
  </svg>
);

/* ---------- Bukit ---------- */
export const bukit = (dasarY: number, amp: number, benih: number, frek = 0.006): string => {
  let d = `M0,${H} L0,${dasarY}`;
  for (let x = 0; x <= W + 20; x += 20) {
    const y = dasarY + amp * (Math.sin(x * frek + benih) + 0.5 * Math.sin(x * frek * 2.3 + benih * 2.1));
    d += ` L${x},${y.toFixed(1)}`;
  }
  return d + ` L${W},${H} Z`;
};

export const Vignette: React.FC = () => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    <defs>
      <radialGradient id="vignet" cx="0.5" cy="0.45" r="0.75">
        <stop offset="0.55" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.5" />
      </radialGradient>
      <linearGradient id="gelapBawah" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.62" />
      </linearGradient>
    </defs>
    <rect width={W} height={H} fill="url(#vignet)" />
    <rect y={1150} width={W} height={H - 1150} fill="url(#gelapBawah)" />
  </svg>
);
