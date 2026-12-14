import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Caption } from "./Caption";
import { EKOR_DTK, buatPotongan, buatTimeline } from "./waktu";
import type { Naskah } from "./waktu";

export type VideoSayaProps = {
  naskah: Naskah;
  /** Durasi voice-over asli dalam detik, dari durasi.json. Null jika belum ada voice-over. */
  audioDtk: number | null;
  /** Nama file voice-over di public/episode, mis. "voice.wav". Null jika tidak ada. */
  suara: string | null;
};

const W = 1080;
const H = 1920;
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.out(Easing.cubic);

const p = (lt: number, a: number, b: number) =>
  interpolate(lt, [a, b], [0, 1], { ...clamp, easing: out });

type SceneProps = { lt: number; dur: number };

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
    {children}
  </svg>
);

const Teks: React.FC<{
  x?: number;
  y: number;
  size: number;
  fill: string;
  opacity?: number;
  spacing?: number;
  weight?: number;
  children: React.ReactNode;
}> = ({ x = W / 2, y, size, fill, opacity = 1, spacing = 0, weight = 800, children }) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    fontFamily={FONT}
    fontWeight={weight}
    fontSize={size}
    fill={fill}
    opacity={opacity}
    letterSpacing={spacing}
  >
    {children}
  </text>
);

/* ---------- 1. Fajar 1990 ---------- */
const Fajar: React.FC<SceneProps> = ({ lt }) => {
  const sunY = interpolate(lt, [0, 7], [1150, 840], { ...clamp, easing: out });
  const sunR = 150;
  const rays = Array.from({ length: 18 }, (_, i) => i);
  const rot = lt * 3;
  return (
    <Svg>
      <defs>
        <linearGradient id="f-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#15132b" />
          <stop offset="0.55" stopColor="#6b3d5e" />
          <stop offset="0.8" stopColor="#e0925a" />
          <stop offset="1" stopColor="#f5c98a" />
        </linearGradient>
        <radialGradient id="f-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe6a8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffe6a8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#f-sky)" />
      <circle cx={W / 2} cy={sunY} r={520} fill="url(#f-glow)" opacity={0.75} />
      <g transform={`rotate(${rot} ${W / 2} ${sunY})`} opacity={0.22}>
        {rays.map((i) => (
          <polygon
            key={i}
            points={`${W / 2},${sunY} ${W / 2 - 34},${sunY - 1400} ${W / 2 + 34},${sunY - 1400}`}
            fill="#fff1c9"
            transform={`rotate(${(i * 360) / rays.length} ${W / 2} ${sunY})`}
          />
        ))}
      </g>
      <circle cx={W / 2} cy={sunY} r={sunR} fill="#ffe9b5" />
      {/* burung */}
      {[0, 1, 2].map((i) => {
        const x = interpolate(lt, [0, 8], [-80 - i * 90, W + 120], clamp) + i * 40;
        const y = 640 + i * 70 + Math.sin(lt * 2 + i) * 14;
        const flap = Math.sin(lt * 7 + i * 1.3) * 10;
        return (
          <path
            key={i}
            d={`M${x - 30} ${y - flap} Q${x - 12} ${y - 12} ${x} ${y} Q${x + 12} ${y - 12} ${x + 30} ${y - flap}`}
            stroke="#2a1a2e"
            strokeWidth={5}
            fill="none"
            strokeLinecap="round"
            opacity={0.8}
          />
        );
      })}
      {/* bukit */}
      <path d="M0 1160 Q 220 1080 470 1140 T 1080 1110 L1080 1920 L0 1920Z" fill="#241a2e" />
      <path d="M0 1240 Q 300 1170 620 1230 T 1080 1210 L1080 1920 L0 1920Z" fill="#171120" />
      <Teks y={460} size={300} fill="#fff4d8" opacity={p(lt, 0.3, 1.6)} spacing={-6} weight={900}>
        1990
      </Teks>
      <Teks y={560} size={36} fill="#ffe0b0" opacity={p(lt, 1.2, 2.4)} spacing={12} weight={600}>
        AWAL SEMBILAN PULUHAN
      </Teks>
    </Svg>
  );
};

/* ---------- 2. Layar televisi ---------- */
const Televisi: React.FC<SceneProps> = ({ lt }) => {
  const arcs = [0, 1, 2, 3, 4];
  const flicker = 0.82 + 0.18 * Math.sin(lt * 31) * Math.sin(lt * 7.3);
  const bars = Array.from({ length: 14 }, (_, i) => i);
  const kedip = Math.floor(lt * 1.6) % 2 === 0 ? 1 : 0.25;
  return (
    <Svg>
      <defs>
        <linearGradient id="t-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c1424" />
          <stop offset="0.7" stopColor="#3a3a3f" />
          <stop offset="1" stopColor="#8a6a46" />
        </linearGradient>
        <linearGradient id="t-screen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c3a34" />
          <stop offset="1" stopColor="#0b1a17" />
        </linearGradient>
        <clipPath id="t-clip">
          <rect x={230} y={520} width={620} height={470} rx={46} />
        </clipPath>
      </defs>
      <rect width={W} height={H} fill="url(#t-sky)" />
      {/* gelombang siaran */}
      {arcs.map((i) => {
        const ph = ((lt * 0.55 + i / arcs.length) % 1);
        const r = 120 + ph * 700;
        return (
          <circle
            key={i}
            cx={W / 2}
            cy={400}
            r={r}
            fill="none"
            stroke="#9fe3c8"
            strokeWidth={4}
            opacity={(1 - ph) * 0.35 * p(lt, 0.4, 1.4)}
          />
        );
      })}
      {/* antena */}
      <line x1={540} y1={520} x2={430} y2={380} stroke="#cfd6d2" strokeWidth={8} strokeLinecap="round" />
      <line x1={540} y1={520} x2={650} y2={380} stroke="#cfd6d2" strokeWidth={8} strokeLinecap="round" />
      {/* badan TV */}
      <rect x={190} y={480} width={700} height={550} rx={70} fill="#2b2622" />
      <rect x={210} y={500} width={660} height={510} rx={58} fill="#17130f" />
      <rect x={230} y={520} width={620} height={470} rx={46} fill="url(#t-screen)" />
      <g clipPath="url(#t-clip)">
        <g opacity={flicker}>
          {bars.map((i) => {
            const y = 520 + i * 36 + ((lt * 60) % 36);
            return <rect key={i} x={230} y={y - 36} width={620} height={8} fill="#8fffd6" opacity={0.1} />;
          })}
          {/* bentuk bukit pasir di layar */}
          <path d="M230 900 Q 400 800 560 880 T 850 840 L850 990 L230 990Z" fill="#3b7a66" opacity={0.55} />
          <circle cx={690} cy={650} r={58} fill="#c8ffe8" opacity={0.45} />
        </g>
        <rect x={230} y={520} width={620} height={470} fill="#9fffe0" opacity={0.06 + 0.04 * Math.sin(lt * 40)} />
        <rect x={250} y={545} width={170} height={52} rx={10} fill="#c0392b" opacity={0.92} />
        <circle cx={278} cy={571} r={10} fill="#fff" opacity={kedip} />
        <Teks x={348} y={582} size={30} fill="#fff" spacing={3} weight={800}>
          LIVE
        </Teks>
      </g>
      {/* kaki & tombol */}
      <circle cx={820} cy={1070} r={16} fill="#5a4f45" />
      <circle cx={770} cy={1070} r={16} fill="#5a4f45" />
      <rect x={250} y={1030} width={60} height={30} fill="#1a1612" />
      <rect x={770} y={1030} width={60} height={30} fill="#1a1612" />
      {/* bukit pasir */}
      <path d="M0 1200 Q 260 1120 540 1190 T 1080 1160 L1080 1920 L0 1920Z" fill="#6b4f33" />
      <path d="M0 1290 Q 330 1230 640 1290 T 1080 1270 L1080 1920 L0 1920Z" fill="#4a3624" />
      <Teks y={250} size={44} fill="#d6f5e8" opacity={p(lt, 0.3, 1.4)} spacing={10} weight={600}>
        AGUSTUS 1990
      </Teks>
    </Svg>
  );
};

/* ---------- 3. Negara yang terpecah ---------- */
const Terpecah: React.FC<SceneProps> = ({ lt, dur }) => {
  // Enam keping yang membentuk satu bentuk abstrak (bukan peta sebenarnya).
  const cx = 540;
  const cy = 800;
  const ring: [number, number][] = [
    [300, 600],
    [560, 520],
    [800, 640],
    [830, 930],
    [580, 1070],
    [290, 960],
  ];
  const warna = ["#a8553f", "#c98a4b", "#7a8f6b", "#5f7d8a", "#8a6a8f", "#b9a36a"];
  const pecah = interpolate(lt, [dur * 0.2, dur * 0.85], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <Svg>
      <defs>
        <linearGradient id="y-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1d24" />
          <stop offset="1" stopColor="#2e2a2a" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#y-bg)" />
      {/* garis grid tipis seperti peta */}
      {Array.from({ length: 12 }, (_, i) => (
        <line key={"h" + i} x1={0} x2={W} y1={260 + i * 100} y2={260 + i * 100} stroke="#ffffff" opacity={0.05} />
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <line key={"v" + i} y1={200} y2={1400} x1={i * 120} x2={i * 120} stroke="#ffffff" opacity={0.05} />
      ))}
      {ring.map((pt, i) => {
        const nx = ring[(i + 1) % ring.length];
        const mx = (pt[0] + nx[0]) / 2 - cx;
        const my = (pt[1] + nx[1]) / 2 - cy;
        const len = Math.hypot(mx, my) || 1;
        const geser = pecah * 70 + Math.sin(lt * 1.2 + i) * 3;
        const dx = (mx / len) * geser;
        const dy = (my / len) * geser;
        const rot = pecah * (i % 2 === 0 ? 5 : -5);
        const pts = `${cx},${cy} ${pt[0]},${pt[1]} ${nx[0]},${nx[1]}`;
        return (
          <g key={i} transform={`translate(${dx} ${dy}) rotate(${rot} ${(cx + pt[0] + nx[0]) / 3} ${(cy + pt[1] + nx[1]) / 3})`}>
            <polygon points={pts} fill={warna[i]} opacity={0.92} stroke="#14151a" strokeWidth={6} strokeLinejoin="round" />
          </g>
        );
      })}
      <Teks y={290} size={44} fill="#e8d9c6" opacity={p(lt, 0.2, 1.2)} spacing={10} weight={600}>
        EROPA TIMUR
      </Teks>
      <Teks y={1260} size={120} fill="#f2e6d4" opacity={p(lt, 0.6, 1.6)} spacing={-2} weight={900}>
        1991 – 1999
      </Teks>
    </Svg>
  );
};

/* ---------- 4. Seratus hari ---------- */
const SeratusHari: React.FC<SceneProps> = ({ lt, dur }) => {
  const hitung = interpolate(lt, [0.6, Math.max(1.2, dur - 1.0)], [0, 100], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const n = Math.floor(hitung);
  const lingkar = 2 * Math.PI * 190;
  return (
    <Svg>
      <defs>
        <radialGradient id="r-bg" cx="0.5" cy="0.4" r="0.8">
          <stop offset="0" stopColor="#3a1a18" />
          <stop offset="1" stopColor="#0d0a0b" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#r-bg)" />
      <Teks y={290} size={44} fill="#f0cfae" opacity={p(lt, 0.2, 1.2)} spacing={10} weight={600}>
        RWANDA · 1994
      </Teks>
      <circle cx={540} cy={640} r={190} fill="none" stroke="#ffffff" strokeWidth={10} opacity={0.12} />
      <circle
        cx={540}
        cy={640}
        r={190}
        fill="none"
        stroke="#f0a35e"
        strokeWidth={10}
        strokeLinecap="round"
        strokeDasharray={`${(hitung / 100) * lingkar} ${lingkar}`}
        transform="rotate(-90 540 640)"
      />
      <Teks y={690} size={190} fill="#fff1de" weight={900} spacing={-4}>
        {n}
      </Teks>
      <Teks y={780} size={40} fill="#e8c9a6" spacing={14} weight={600}>
        HARI
      </Teks>
      {/* 100 titik cahaya */}
      {Array.from({ length: 100 }, (_, i) => {
        const kol = i % 10;
        const bar = Math.floor(i / 10);
        const nyala = hitung > i ? 1 : 0;
        const x = 270 + kol * 60;
        const y = 960 + bar * 50;
        const redup = nyala ? 0.7 + 0.3 * Math.sin(lt * 2 + i) : 0.12;
        return <circle key={i} cx={x} cy={y} r={11} fill={nyala ? "#f6b86e" : "#ffffff"} opacity={redup} />;
      })}
    </Svg>
  );
};

/* ---------- 5. Pengungsian ---------- */
const Pengungsian: React.FC<SceneProps> = ({ lt }) => {
  const debu = Array.from({ length: 40 }, (_, i) => i);
  const tenda = [
    { x: 150, w: 300, h: 200, lampu: false },
    { x: 380, w: 340, h: 240, lampu: true },
    { x: 650, w: 300, h: 190, lampu: false },
  ];
  const kedip = 0.8 + 0.2 * Math.sin(lt * 3.1) * Math.sin(lt * 1.7);
  return (
    <Svg>
      <defs>
        <linearGradient id="p-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0d1a" />
          <stop offset="1" stopColor="#1e2233" />
        </linearGradient>
        <radialGradient id="p-lamp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#p-bg)" />
      {/* siluet bangunan rusak di kejauhan */}
      <path
        d="M0 880 L0 640 L90 640 L90 700 L170 700 L170 560 L260 560 L260 640 L330 600 L330 880Z"
        fill="#151827"
      />
      <path d="M700 880 L700 700 L790 700 L790 600 L900 600 L900 740 L980 740 L980 660 L1080 660 L1080 880Z" fill="#151827" />
      <rect x={200} y={620} width={34} height={46} fill="#ffcf7a" opacity={0.9 * kedip} />
      <circle cx={217} cy={643} r={110} fill="url(#p-lamp)" opacity={0.4 * kedip} />
      {/* tanah */}
      <path d="M0 880 Q 360 850 700 880 T 1080 870 L1080 1920 L0 1920Z" fill="#10131f" />
      {/* tenda */}
      {tenda.map((t, i) => {
        const yb = 1130;
        return (
          <g key={i} opacity={p(lt, 0.3 + i * 0.35, 1.3 + i * 0.35)}>
            <polygon points={`${t.x},${yb} ${t.x + t.w / 2},${yb - t.h} ${t.x + t.w},${yb}`} fill={t.lampu ? "#3a3f55" : "#262a3c"} />
            {t.lampu && (
              <>
                <circle cx={t.x + t.w / 2} cy={yb - 70} r={170} fill="url(#p-lamp)" opacity={0.75 * kedip} />
                <polygon
                  points={`${t.x + t.w / 2 - 55},${yb} ${t.x + t.w / 2},${yb - 140} ${t.x + t.w / 2 + 55},${yb}`}
                  fill="#ffcf7a"
                  opacity={0.9 * kedip}
                />
              </>
            )}
          </g>
        );
      })}
      {/* siluet anak kecil duduk dengan selimut */}
      <g opacity={p(lt, 1.4, 2.6)}>
        <circle cx={300} cy={1150} r={26} fill="#07080f" />
        <path d="M262 1250 Q 262 1182 300 1178 Q 338 1182 338 1250Z" fill="#07080f" />
      </g>
      {/* debu halus */}
      {debu.map((i) => {
        const bx = random(`deb-x-${i}`) * W;
        const by = random(`deb-y-${i}`) * 900 + 300;
        const sp = 8 + random(`deb-s-${i}`) * 18;
        const x = (bx + lt * sp) % W;
        const y = by + Math.sin(lt * 0.8 + i) * 18;
        return <circle key={i} cx={x} cy={y} r={1.5 + random(`deb-r-${i}`) * 2} fill="#e8dcc6" opacity={0.25} />;
      })}
      <Teks y={290} size={44} fill="#d9d2c4" opacity={p(lt, 0.2, 1.2)} spacing={10} weight={600}>
        DI BALIK BERITA DAN PETA
      </Teks>
    </Svg>
  );
};

/* ---------- 6. Damai harus dijaga ---------- */
const Merpati: React.FC<SceneProps> = ({ lt }) => {
  const naik = interpolate(lt, [0, 6], [60, -40], { ...clamp, easing: out });
  const bob = Math.sin(lt * 1.6) * 12;
  const flap = Math.sin(lt * 3.2) * 11;
  const rays = Array.from({ length: 16 }, (_, i) => i);
  return (
    <Svg>
      <defs>
        <linearGradient id="d-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d2a4a" />
          <stop offset="0.6" stopColor="#7d8fb3" />
          <stop offset="1" stopColor="#f3d9aa" />
        </linearGradient>
        <radialGradient id="d-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff3cf" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff3cf" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#d-sky)" />
      <circle cx={W / 2} cy={760} r={480} fill="url(#d-glow)" opacity={0.8} />
      <g transform={`rotate(${lt * 2.5} ${W / 2} 760)`} opacity={0.16}>
        {rays.map((i) => (
          <polygon
            key={i}
            points={`${W / 2},760 ${W / 2 - 28},-700 ${W / 2 + 28},-700`}
            fill="#ffffff"
            transform={`rotate(${(i * 360) / rays.length} ${W / 2} 760)`}
          />
        ))}
      </g>
      {/* merpati */}
      <g transform={`translate(${W / 2 - 20} ${780 + naik + bob}) scale(1.35)`} opacity={p(lt, 0.2, 1.4)}>
        <path d="M-85 5 L-190 45 L-175 -5 L-90 -18Z" fill="#efe9de" />
        <ellipse cx={0} cy={0} rx={98} ry={48} fill="#fbf7ef" />
        <circle cx={92} cy={-30} r={29} fill="#fbf7ef" />
        <polygon points="116,-36 144,-28 116,-22" fill="#e0a45a" />
        <circle cx={100} cy={-36} r={4.5} fill="#2b2433" />
        <g transform={`rotate(${-flap} -10 -22)`}>
          <path d="M-10 -22 Q -50 -180 -185 -200 Q -120 -105 -105 -12Z" fill="#fff" />
        </g>
        {/* ranting zaitun */}
        <path d="M112 -8 Q 160 30 230 16" stroke="#5e7b43" strokeWidth={6} fill="none" strokeLinecap="round" />
        {[
          [150, 26, -30],
          [180, 28, 20],
          [208, 18, -25],
          [226, 14, 30],
        ].map((l, i) => (
          <ellipse key={i} cx={l[0]} cy={l[1]} rx={20} ry={8} fill="#7a9a55" transform={`rotate(${l[2]} ${l[0]} ${l[1]})`} />
        ))}
      </g>
      <path d="M0 1260 Q 280 1190 560 1250 T 1080 1220 L1080 1920 L0 1920Z" fill="#26304a" />
      <Teks y={1210} size={64} fill="#fff6e2" opacity={p(lt, 1.6, 3.0)} spacing={8} weight={800}>
        DAMAI HARUS DIJAGA
      </Teks>
    </Svg>
  );
};

const ADEGAN: React.FC<SceneProps>[] = [Fajar, Televisi, Terpecah, SeratusHari, Pengungsian, Merpati];

/* ---------- Pembungkus ---------- */
const Butiran: React.FC<{ frame: number }> = ({ frame }) => {
  const k = Math.floor(frame / 4);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ position: "absolute", left: 0, top: 0, mixBlendMode: "overlay", opacity: 0.35 }}>
      {Array.from({ length: 90 }, (_, i) => (
        <rect
          key={i}
          x={random(`gx-${k}-${i}`) * W}
          y={random(`gy-${k}-${i}`) * H}
          width={2 + random(`gw-${k}-${i}`) * 3}
          height={2}
          fill={i % 2 ? "#fff" : "#000"}
        />
      ))}
    </svg>
  );
};

export const VideoSaya: React.FC<VideoSayaProps> = ({ naskah, audioDtk, suara }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const { timeline, narasiDtk, potongan } = useMemo(() => {
    if (!naskah.scenes.length) return { timeline: [], narasiDtk: 0, potongan: [] };
    const tl = buatTimeline(naskah, audioDtk);
    return { ...tl, potongan: buatPotongan(naskah, tl.timeline) };
  }, [naskah, audioDtk]);

  if (!timeline.length) {
    return (
      <AbsoluteFill style={{ background: "#14151b", color: "#fff", fontFamily: FONT, fontSize: 48, padding: 80 }}>
        Naskah belum dimuat. Kirim episode lewat dashboard ykantor.
      </AbsoluteFill>
    );
  }

  const total = narasiDtk + EKOR_DTK;
  const kembali = 0.7; // lama crossfade antar scene

  // Scene yang tampil: scene aktif dan scene sebelumnya selama crossfade.
  let aktif = 0;
  timeline.forEach((s, i) => {
    if (t >= s.mulaiDtk) aktif = i;
  });

  const zoom = interpolate(t, [0, total], [1.0, 1.07], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const gelapAkhir = interpolate(t, [total - 1.0, total], [0, 1], clamp);
  const gelapAwal = interpolate(t, [0, 0.6], [1, 0], clamp);
  const suaraVolume = interpolate(t, [narasiDtk, narasiDtk + 0.4], [1, 0], clamp);
  const progres = interpolate(t, [0, total], [0, 1], clamp);

  const tampil = [aktif - 1, aktif].filter((i) => i >= 0);

  return (
    <AbsoluteFill style={{ background: "#0b0b10", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "50% 40%" }}>
        {tampil.map((i) => {
          const s = timeline[i];
          const lt = t - s.mulaiDtk;
          const Adegan = ADEGAN[i % ADEGAN.length];
          const opacity = i === aktif && i > 0 ? interpolate(lt, [0, kembali], [0, 1], clamp) : 1;
          return (
            <AbsoluteFill key={i} style={{ opacity }}>
              <Adegan lt={lt} dur={s.durasiDtk} />
            </AbsoluteFill>
          );
        })}
      </AbsoluteFill>

      {/* bayangan atas dan bawah agar subtitle terbaca */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.55) 100%)",
        }}
      />
      <Butiran frame={frame} />

      {/* penanda bab */}
      <div
        style={{
          position: "absolute",
          top: 110,
          left: 70,
          right: 70,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 30,
          letterSpacing: 6,
          color: "rgba(255,255,255,0.75)",
        }}
      >
        <span>DEKADE 90-AN</span>
        <span>
          {String(aktif + 1).padStart(2, "0")} / {String(timeline.length).padStart(2, "0")}
        </span>
      </div>

      <Caption t={t} potongan={potongan} />

      {/* garis progres */}
      <div style={{ position: "absolute", left: 70, right: 70, top: 1790, height: 6, background: "rgba(255,255,255,0.18)", borderRadius: 3 }}>
        <div style={{ width: `${progres * 100}%`, height: "100%", background: "#f0c987", borderRadius: 3 }} />
      </div>

      <AbsoluteFill style={{ background: "#000", opacity: Math.max(gelapAkhir, gelapAwal) }} />

      {suara ? <Audio src={staticFile("episode/" + suara)} volume={suaraVolume} /> : null}
    </AbsoluteFill>
  );
};
