import React from "react";
import { Easing, interpolate } from "remotion";
import { H, Kunang, W, bukit } from "./Latar";
import type { SceneTimeline } from "../waktu";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const svgStyle = { position: "absolute", inset: 0 } as const;

/* ---------- Bukit jauh (selalu tampil) ---------- */
export const BukitJauh: React.FC = () => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={svgStyle}>
    <path d={bukit(1010, 70, 1.2, 0.0045)} fill="#161d4a" />
    <path d={bukit(1090, 60, 3.4, 0.006)} fill="#10153a" />
  </svg>
);

/* ---------- Desa ---------- */
const Rumah: React.FC<{ x: number; y: number; s: number; terang?: boolean }> = ({ x, y, s, terang = true }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-70} y={-70} width={140} height={70} fill="#0c1030" />
    <polygon points="-92,-70 0,-142 92,-70" fill="#171d4a" />
    <polygon points="-92,-70 0,-142 0,-134 -84,-70" fill="#27306a" />
    <rect x={-48} y={-50} width={30} height={32} fill={terang ? "#ffcc6a" : "#1a2050"} />
    <rect x={14} y={-50} width={30} height={32} fill={terang ? "#ffb347" : "#1a2050"} />
    {terang && <rect x={-60} y={-60} width={120} height={60} fill="#ffcc6a" opacity={0.08} />}
  </g>
);

const Sawah: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {[0, 1, 2, 3, 4].map((i) => {
      const y = 1230 + i * 62;
      const gelap = 0.5 + i * 0.1;
      return (
        <g key={i}>
          <path d={bukit(y, 12 + i * 3, i * 1.7 + 0.4, 0.008)} fill={`rgb(${12 + i * 3},${34 + i * 5},${40 + i * 3})`} />
          <path d={bukit(y + 4, 12 + i * 3, i * 1.7 + 0.4, 0.008)} fill="none" stroke="#3f7a62" strokeWidth={2} opacity={0.32 * gelap + 0.2 * Math.sin(t * 1.2 + i) ** 2} />
        </g>
      );
    })}
  </g>
);

export const AdegaDesa: React.FC<{ t: number }> = ({ t }) => (
  <>
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={svgStyle}>
      <path d={bukit(1150, 50, 0.7, 0.005)} fill="#0b1236" />
      <Rumah x={170} y={1190} s={1.0} />
      <Rumah x={420} y={1170} s={0.78} terang={false} />
      <Rumah x={700} y={1200} s={1.12} />
      <Rumah x={940} y={1165} s={0.8} />
      <Sawah t={t} />
    </svg>
    <Kunang t={t} jumlah={16} x0={40} x1={1040} y0={1180} y1={1480} sumber="desa" />
  </>
);

/* ---------- Teras: anak dan nenek ---------- */
const Anak: React.FC<{ kepala: number }> = ({ kepala }) => (
  <g>
    {/* kaki */}
    <rect x={30} y={96} width={170} height={36} rx={18} fill="#2c2f66" />
    <rect x={176} y={100} width={40} height={32} rx={14} fill="#d9a574" />
    {/* badan */}
    <rect x={-38} y={-60} width={112} height={170} rx={42} fill="#e07a5f" />
    <rect x={-38} y={60} width={112} height={50} rx={22} fill="#2c2f66" />
    {/* tangan memegang lutut */}
    <rect x={40} y={20} width={96} height={26} rx={13} fill="#e07a5f" transform="rotate(26 40 30)" />
    <circle cx={128} cy={78} r={15} fill="#d9a574" />
    {/* leher dan kepala */}
    <rect x={8} y={-86} width={30} height={40} rx={12} fill="#d9a574" />
    <g transform={`translate(26,-112) rotate(${kepala})`}>
      <circle cx={0} cy={0} r={64} fill="#d9a574" />
      <path d="M-68,-6 C-70,-70 38,-92 66,-34 C34,-50 -12,-48 -34,-14 C-44,-4 -58,2 -68,-6 Z" fill="#1c1424" />
      <circle cx={-34} cy={-18} r={22} fill="#1c1424" />
      <circle cx={22} cy={-4} r={7.5} fill="#1c1424" />
      <circle cx={25} cy={-7} r={2.6} fill="#fff" />
      <path d="M44,22 Q52,30 62,24" stroke="#9a5a40" strokeWidth={5} fill="none" strokeLinecap="round" />
      <circle cx={34} cy={18} r={11} fill="#ef8f7a" opacity={0.45} />
    </g>
  </g>
);

const Nenek: React.FC<{ senyum: number }> = ({ senyum }) => (
  <g>
    {/* sarung dan kaki */}
    <rect x={-40} y={70} width={250} height={64} rx={30} fill="#7b4a3a" />
    <rect x={180} y={96} width={46} height={34} rx={14} fill="#c89468" />
    {/* badan kebaya */}
    <rect x={-48} y={-80} width={124} height={190} rx={48} fill="#5b8a72" />
    <rect x={-48} y={50} width={124} height={70} rx={26} fill="#7b4a3a" />
    <path d="M6,-80 L40,40" stroke="#3f6b57" strokeWidth={4} />
    {/* tangan di pangkuan */}
    <rect x={20} y={14} width={110} height={28} rx={14} fill="#5b8a72" transform="rotate(14 20 24)" />
    <circle cx={132} cy={50} r={16} fill="#c89468" />
    {/* leher dan kepala */}
    <rect x={8} y={-104} width={32} height={40} rx={12} fill="#c89468" />
    <g transform="translate(26,-136) rotate(-8)">
      <circle cx={0} cy={0} r={66} fill="#c89468" />
      <path d="M-70,0 C-74,-72 40,-92 68,-32 C30,-50 -14,-46 -40,-12 C-50,0 -62,6 -70,0 Z" fill="#d6d0de" />
      <circle cx={-52} cy={-46} r={32} fill="#d6d0de" />
      <circle cx={-52} cy={-46} r={32} fill="none" stroke="#b8b0c4" strokeWidth={4} />
      {/* kacamata */}
      <circle cx={22} cy={-4} r={19} fill="none" stroke="#6e5a4a" strokeWidth={4} />
      <circle cx={22} cy={-4} r={5.5} fill="#2a1d20" />
      <path d="M2,-4 L-18,-12" stroke="#6e5a4a" strokeWidth={4} />
      {/* senyum */}
      <path d={`M30,${24 - senyum * 2} Q${44},${28 + senyum * 12} ${58},${20 - senyum * 4}`} stroke="#8a4a3a" strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M44,8 q6,4 10,0" stroke="#9a7a60" strokeWidth={3} fill="none" opacity={0.6} />
    </g>
  </g>
);

export const AdegaTeras: React.FC<{ t: number; mulai: number }> = ({ t, mulai }) => {
  const lokal = t - mulai;
  const kepala = interpolate(lokal, [0.3, 1.6], [4, -24], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const bertanya = interpolate(lokal, [2.2, 2.6, 4.0, 4.4], [0, 1, 1, 0], clamp);
  const napasAnak = Math.sin(t * 1.6) * 2.2;
  const napasNenek = Math.sin(t * 1.3 + 1) * 2;
  const senyum = interpolate(lokal, [3.6, 5.2], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const goyang = Math.sin(t * 1.1) * 1.6;
  const lampu = 0.88 + 0.12 * Math.sin(t * 7) * Math.sin(t * 3.1);

  return (
    <>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={svgStyle}>
        <defs>
          <radialGradient id="cahayaLampu">
            <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.6" />
            <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="lantaiKayu" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5a3a2c" />
            <stop offset="1" stopColor="#24150f" />
          </linearGradient>
        </defs>
        {/* siluet desa jauh dan pohon */}
        <path d={bukit(1180, 36, 2.2, 0.007)} fill="#0b1236" />
        <Rumah x={930} y={1200} s={0.7} />
        <g fill="#080b24">
          <rect x={46} y={760} width={22} height={450} />
          <ellipse cx={58} cy={760} rx={130} ry={110} />
          <ellipse cx={-30} cy={820} rx={110} ry={90} />
        </g>
        {/* teras */}
        <rect x={0} y={1340} width={W} height={H - 1340} fill="url(#lantaiKayu)" />
        <rect x={0} y={1334} width={W} height={12} fill="#7a5238" />
        {[1, 2, 3, 4].map((i) => (
          <line key={i} x1={0} x2={W} y1={1340 + i * 52} y2={1340 + i * 52} stroke="#1c100b" strokeWidth={3} opacity={0.7} />
        ))}
        {/* tiang dan atap */}
        <rect x={970} y={560} width={34} height={780} fill="#3a251c" />

        {/* lampu gantung */}
        <line x1={900} y1={560} x2={900} y2={650} stroke="#1a100c" strokeWidth={4} />
        <circle cx={900} cy={700} r={260} fill="url(#cahayaLampu)" opacity={lampu} />
        <circle cx={900} cy={690} r={22} fill="#ffe3a0" opacity={lampu} />
        {/* bayangan lantai */}
        <ellipse cx={510} cy={1352} rx={360} ry={26} fill="#000" opacity={0.35} />
        {/* karakter */}
        <g transform={`translate(255,${1226 + napasAnak}) scale(0.92)`}>
          <Anak kepala={kepala + goyang * 0.4} />
        </g>
        <g transform={`translate(545,${1215 + napasNenek})`}>
          <Nenek senyum={senyum} />
        </g>
        {/* gelembung tanya */}
        <g transform="translate(335,985)" opacity={bertanya}>
          <circle cx={0} cy={0} r={34} fill="#fff6dc" opacity={0.92} />
          <text x={0} y={16} textAnchor="middle" fontSize={50} fontWeight={800} fontFamily="'Segoe UI', Arial, sans-serif" fill="#2a2150">
            ?
          </text>
        </g>
      </svg>
      <Kunang t={t} jumlah={10} x0={40} x1={560} y0={1100} y1={1330} sumber="teras" />
    </>
  );
};

/* ---------- Penutup ---------- */
export const AdegaPenutup: React.FC<{ t: number }> = ({ t }) => (
  <>
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={svgStyle}>
      <path d={bukit(1290, 50, 0.9, 0.0055)} fill="#070b24" />
      <path d={bukit(1400, 40, 2.6, 0.0075)} fill="#04061a" />
    </svg>
    <Kunang t={t} jumlah={18} x0={40} x1={1040} y0={1220} y1={1620} sumber="akhir" />
  </>
);

/* ---------- Pengatur tampil per adegan ---------- */
export function opasitasAdegan(t: number, timeline: SceneTimeline[], index: number): number {
  const s = timeline[index];
  const muncul = index === 0 ? 1 : interpolate(t, [s.mulaiDtk, s.mulaiDtk + 0.9], [0, 1], clamp);
  const akhir = s.mulaiDtk + s.durasiDtk;
  const hilang = index === timeline.length - 1 ? 1 : interpolate(t, [akhir, akhir + 0.9], [1, 0], clamp);
  return Math.min(muncul, hilang);
}

export const Latardepan: React.FC<{ t: number; timeline: SceneTimeline[] }> = ({ t, timeline }) => (
  <>
    {timeline.map((s, i) => {
      const op = opasitasAdegan(t, timeline, i);
      if (op <= 0.001) return null;
      let isi: React.ReactNode = null;
      if (s.adegan === "desa") isi = <AdegaDesa t={t} />;
      else if (s.adegan === "teras") isi = <AdegaTeras t={t} mulai={s.mulaiDtk} />;
      else if (s.adegan === "penutup") isi = <AdegaPenutup t={t} />;
      return (
        <div key={s.id} style={{ position: "absolute", inset: 0, opacity: op }}>
          {isi}
        </div>
      );
    })}
  </>
);
