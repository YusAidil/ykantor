import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Caption } from "./Caption";
import { Latardepan, BukitJauh } from "./cerita-bulan/Adegan";
import { Awan, Bintang, Bulan, Langit, Vignette, posisiBulan } from "./cerita-bulan/Latar";
import { EKOR_DTK, buatPotongan, buatTimeline } from "./waktu";
import type { Naskah } from "./waktu";

export type VideoSayaProps = {
  naskah: Naskah;
  /** Durasi voice-over asli dalam detik, dari durasi.json. Null jika belum ada voice-over. */
  audioDtk: number | null;
  /** Nama file voice-over di public/episode, mis. "voice.wav". Null jika tidak ada. */
  suara: string | null;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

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
      <AbsoluteFill style={{ background: "#0b1030", color: "#fff", fontFamily: FONT, fontSize: 48, padding: 80 }}>
        Naskah belum dimuat. Kirim episode lewat dashboard ykantor.
      </AbsoluteFill>
    );
  }

  const total = narasiDtk + EKOR_DTK;
  const bulan = posisiBulan(t, timeline, total);

  // Gerak kamera pelan: zoom masuk dan sedikit bergeser sepanjang video.
  const zoom = interpolate(t, [0, total], [1.0, 1.09], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const geser = interpolate(t, [0, total], [0, -26], clamp);

  const judulMuncul = interpolate(t, [0.5, 1.1, 3.4, 4.0], [0, 1, 1, 0], clamp);
  const gelapAkhir = interpolate(t, [total - 1.0, total], [0, 1], clamp);
  const suaraVolume = interpolate(t, [narasiDtk, narasiDtk + 0.4], [1, 0], clamp);

  return (
    <AbsoluteFill style={{ background: "#050824", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translateY(${geser}px) scale(${zoom})`, transformOrigin: "50% 60%" }}>
        <Langit />
        <Bintang t={t} />
        <Bulan pose={bulan} t={t} />
        <Awan t={t} />
        <BukitJauh />
        <Latardepan t={t} timeline={timeline} />
      </AbsoluteFill>

      <Vignette />

      <div
        style={{
          position: "absolute",
          top: 210,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: judulMuncul,
          transform: `translateY(${(1 - judulMuncul) * -16}px)`,
        }}
      >
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 700,
            fontSize: 38,
            color: "#ffe9b8",
            letterSpacing: 6,
            textTransform: "uppercase",
            padding: "14px 36px",
            borderRadius: 999,
            border: "2px solid rgba(255,233,184,0.45)",
            background: "rgba(8,10,40,0.45)",
          }}
        >
          {naskah.judul}
        </div>
      </div>

      <Caption t={t} potongan={potongan} />

      <AbsoluteFill style={{ background: "#000", opacity: gelapAkhir, pointerEvents: "none" }} />

      {suara ? <Audio src={staticFile(`episode/${suara}`)} volume={suaraVolume} /> : null}
    </AbsoluteFill>
  );
};
