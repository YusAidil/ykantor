// Contoh kode edit bebas untuk ykantor (mode "edit MP4 kode").
// Unggah file ini sebagai EditSaya.tsx di panel "Edit video MP4". Bekerja untuk video apa pun
// berdurasi minimal 6 detik; waktu efek diskalakan dengan durasi video.
// Audio opsional: unggah "musik.mp3" dan/atau "whoosh.mp3" ke proyek; bila tidak ada, dilewati.
import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { antara, gerak } from "../tipe";
import type { EditProps } from "../tipe";

// Naskah/transkrip dari pengguna beserta waktunya (detik). AI mengisi ini dari naskah yang diberikan,
// bukan mengarang isi video.
const NASKAH: { mulai: number; selesai: number; teks: string }[] = [
  { mulai: 0.4, selesai: 2.6, teks: "Ini video saya" },
  { mulai: 2.8, selesai: 5.4, teks: "Diedit otomatis dengan kode AI" },
];

const WARNA = "#4DCCFF";
const FONT = "'Arial', 'Helvetica Neue', sans-serif";

export const EditSaya: React.FC<EditProps> = ({ video, info, audio }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const D = info.durasiDtk;
  const u = Math.min(width, height);

  // Titik waktu efek relatif terhadap durasi.
  const tZoom = D * 0.2;
  const tFlash = D * 0.55;
  const tAkhir = D * 0.8;

  // Kamera: zoom pelan ke titik fokus (kanan atas), kembali, lalu punch-in di akhir.
  const zoomMasuk = gerak(t, tZoom, tZoom + 1, 1, 1.35);
  const zoomKeluar = gerak(t, tFlash - 0.4, tFlash, 1, 1 / 1.35);
  const punch = gerak(t, tAkhir, tAkhir + 0.25, 1, 1.12);
  const skala = zoomMasuk * zoomKeluar * punch;
  const fokusX = gerak(t, tZoom, tZoom + 1, 50, 68);
  const fokusY = gerak(t, tZoom, tZoom + 1, 50, 35);

  // Getar kamera singkat saat flash; deterministik dari frame, bukan Math.random.
  const kuatGetar = antara(t, tFlash, tFlash + 0.4) ? gerak(t, tFlash, tFlash + 0.4, 1, 0) : 0;
  const getarX = Math.sin(frame * 2.3) * u * 0.012 * kuatGetar;
  const getarY = Math.cos(frame * 3.1) * u * 0.012 * kuatGetar;

  // Intro blur ke tajam, color grade hangat setelah flash.
  const blur = gerak(t, 0, 0.6, 18, 0);
  const grade = gerak(t, tFlash, tFlash + 0.5, 0, 1);
  const flash = antara(t, tFlash - 0.1, tFlash + 0.35) ? gerak(t, tFlash - 0.1, tFlash + 0.35, 0.9, 0) : 0;

  // Lingkaran highlight di titik fokus selama zoom.
  const sorot = antara(t, tZoom + 0.8, tFlash - 0.3);
  const denyut = 1 + Math.sin((t - tZoom) * Math.PI * 2) * 0.06;

  const musik = audio["musik.mp3"];
  const whoosh = audio["whoosh.mp3"];

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate(${getarX}px, ${getarY}px) scale(${skala})`,
          transformOrigin: `${fokusX}% ${fokusY}%`,
          filter: `blur(${blur}px) saturate(${1 + grade * 0.25}) contrast(${1 + grade * 0.08}) sepia(${grade * 0.12})`,
        }}
      >
        <OffthreadVideo src={video} volume={musik ? 0.85 : 1} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </AbsoluteFill>

      {/* Vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />

      {sorot && (
        <div
          style={{
            position: "absolute",
            left: "68%",
            top: "35%",
            width: u * 0.22,
            height: u * 0.22,
            marginLeft: -u * 0.11,
            marginTop: -u * 0.11,
            borderRadius: "50%",
            border: `${u * 0.008}px solid ${WARNA}`,
            boxShadow: `0 0 ${u * 0.04}px ${WARNA}`,
            transform: `scale(${denyut * gerak(t, tZoom + 0.8, tZoom + 1.1, 0.4, 1)})`,
            opacity: gerak(t, tFlash - 0.5, tFlash - 0.3, 1, 0),
          }}
        />
      )}

      {/* Caption dari naskah */}
      {NASKAH.filter((n) => n.mulai < D).map((n, i) => {
        const selesai = Math.min(n.selesai, D);
        if (!antara(t, n.mulai, selesai)) return null;
        const masuk = gerak(t, n.mulai, n.mulai + 0.25, 0, 1);
        const keluar = gerak(t, selesai - 0.2, selesai, 1, 0);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: "8%",
              right: "8%",
              bottom: "12%",
              textAlign: "center",
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: u * 0.06,
              color: "white",
              textShadow: "0 4px 18px rgba(0,0,0,0.8)",
              opacity: masuk * keluar,
              transform: `translateY(${(1 - masuk) * u * 0.04}px)`,
            }}
          >
            <span style={{ background: "rgba(10,12,25,0.6)", padding: `${u * 0.01}px ${u * 0.025}px`, borderRadius: u * 0.02 }}>
              {n.teks}
            </span>
          </div>
        );
      })}

      {/* Flash putih */}
      <AbsoluteFill style={{ background: "white", opacity: flash }} />

      {/* Bar progres */}
      <div style={{ position: "absolute", left: 0, bottom: 0, height: Math.max(4, u * 0.008), width: `${(t / D) * 100}%`, background: WARNA }} />

      {musik && (
        <Audio
          src={musik.src}
          loop
          volume={(f) => {
            const s = f / fps;
            return 0.25 * gerak(s, 0, 1, 0, 1) * gerak(s, D - 1.2, D, 1, 0);
          }}
        />
      )}
      {whoosh && (
        <Sequence from={Math.max(0, Math.round((tFlash - 0.3) * fps))} durationInFrames={Math.max(1, Math.round(Math.min(whoosh.durasiDtk, 2) * fps))} layout="none">
          <Audio src={whoosh.src} volume={0.8} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
