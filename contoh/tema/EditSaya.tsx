import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ambilTema, type EditProps } from "../tipe";
export const temaV1 = "aktif";
export const mixerV1 = "linear";
export const mixerTracks = "tema:sfx";
export const EditSaya: React.FC<EditProps> = (p) => {
  const g = ambilTema(p);
  const { width, fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const progress =
    g.transisi === "Tanpa" ? 1 : Math.min(1, frame / (fps * 0.45));
  const size = (g.ukuran * width) / 1080;
  return (
    <AbsoluteFill style={{ background: g.utama }}>
      {g.fontUrl && (
        <style>
          {'@font-face{font-family:Studio;src:url("' + g.fontUrl + '")}'}
        </style>
      )}
      {g.latar && (
        <Img
          src={g.latar}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
      <AbsoluteFill style={{ padding: "6% 6% 18%" }}>
        <OffthreadVideo
          src={p.video}
          muted={!p.info.adaAudio}
          volume={p.mixer?.gain("sumber", 1, !p.info.adaAudio) ?? 1}
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          bottom: "6%",
          left: "6%",
          right: "6%",
          textAlign: "center",
          padding: "2%",
          fontFamily: g.fontUrl ? "Studio" : g.font,
          fontWeight: 700,
          fontSize: size,
          color: g.sekunder,
          background: g.subtitle === "Kotak" ? g.utama : "transparent",
          borderBottom:
            g.subtitle === "Garis" ? size / 10 + "px solid " + g.aksen : "none",
          opacity: 1 - ((1 - progress) * g.animasi) / 100,
          transform:
            "translateY(" +
            (1 - progress) * (g.transisi === "Geser" ? g.animasi : 0) +
            "%)",
        }}
      >
        <span style={{ color: g.aksen }}>● </span>Studio Default
      </div>
      {g.efek && (
        <Audio src={g.efek} volume={p.mixer?.gain("sfx", 0.5) ?? 0.5} />
      )}
    </AbsoluteFill>
  );
};
