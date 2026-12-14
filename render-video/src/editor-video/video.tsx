import React from "react";
import { SafeZoneV2 } from "../SafeZoneV2";
import { AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

type GrafisDasar = {
  mulai: number;
  selesai: number;
  teks: string;
  subteks?: string;
  posisi: "atas" | "tengah" | "bawah";
  warna: string;
  animasi: "geser" | "muncul" | "zoom";
};
type Grafis = GrafisDasar & (
  | { jenis: "judul" | "kartu" }
  | { jenis: "angka"; nilai: number; satuan?: string }
);

type Zoom = { mulai: number; selesai: number; awal: number; akhir: number };
type AudioRencana = {
  file: string;
  mulai: number;
  selesai?: number;
  potongAwal?: number;
  volume?: number;
  fadeMasuk?: number;
  fadeKeluar?: number;
  ulang?: boolean;
};
export type RencanaEdit = { versi: 1; grafis: Grafis[]; zoom?: Zoom[]; audio?: AudioRencana[]; volumeSumber?: number };
export type InfoVideo = { durasiDtk: number; lebar: number; tinggi: number; fps: number; adaAudio: boolean };
export type DaftarAudio = Record<string, { durasiDtk: number }>;
import { MixProps, MixTracks, useMix } from "../MixTracks";
import {gain} from "../mixer";
export type EditorProps = MixProps & { nama: string; info: InfoVideo | null; rencana: RencanaEdit | null; audio: DaftarAudio };

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const FONT = "'Arial', 'Helvetica Neue', sans-serif";

const MotionGrafis: React.FC<{ grafis: Grafis; detik: number; ukuran: number }> = ({ grafis, detik, ukuran }) => {
  const lamaTransisi = Math.min(0.35, (grafis.selesai - grafis.mulai) / 2);
  const masuk = interpolate(detik, [grafis.mulai, grafis.mulai + lamaTransisi], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const keluar = interpolate(detik, [grafis.selesai - lamaTransisi, grafis.selesai], [1, 0], CLAMP);
  const tampilan = masuk * keluar;
  const pergeseran = grafis.animasi === "geser" ? (1 - masuk) * ukuran * 0.08 : 0;
  const skala = grafis.animasi === "zoom" ? 0.88 + masuk * 0.12 : 1;
  const posisi: React.CSSProperties = grafis.posisi === "atas"
    ? { top: "8%" }
    : grafis.posisi === "bawah"
      ? { bottom: "8%" }
      : { top: "50%" };
  const tengah = grafis.posisi === "tengah" ? "translateY(-50%) " : "";
  const lebarGaris = interpolate(masuk, [0, 1], [0, 100], CLAMP);
  const nilai = grafis.jenis === "angka" ? Math.round(grafis.nilai * masuk) : null;

  return (
    <div
      style={{
        position: "absolute",
        left: "7%",
        right: "7%",
        ...posisi,
        opacity: tampilan,
        transform: `${tengah}translateX(${pergeseran}px) scale(${skala})`,
        transformOrigin: "left center",
        fontFamily: FONT,
        color: "white",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: ukuran * 0.012,
          maxWidth: "100%",
          padding: `${ukuran * 0.025}px ${ukuran * 0.035}px`,
          borderLeft: `${Math.max(3, ukuran * 0.009)}px solid ${grafis.warna}`,
          borderRadius: ukuran * 0.018,
          background: "linear-gradient(110deg, rgba(10,12,25,0.94), rgba(10,12,25,0.75))",
          boxShadow: `0 ${ukuran * 0.01}px ${ukuran * 0.035}px rgba(0,0,0,0.35)`,
        }}
      >
        {grafis.jenis === "kartu" && (
          <div style={{ display: "flex", alignItems: "center", gap: ukuran * 0.012, width: ukuran * 0.16 }}>
            <div style={{ width: ukuran * 0.017, height: ukuran * 0.017, borderRadius: "50%", background: grafis.warna }} />
            <div style={{ width: `${lebarGaris}%`, height: Math.max(2, ukuran * 0.003), background: grafis.warna, opacity: 0.8 }} />
          </div>
        )}
        {nilai !== null && (
          <div style={{ color: grafis.warna, fontSize: ukuran * 0.095, lineHeight: 1, fontWeight: 800 }}>
            {nilai}{grafis.jenis === "angka" ? (grafis.satuan ?? "") : ""}
          </div>
        )}
        <div
          style={{
            fontSize: ukuran * (grafis.jenis === "judul" ? 0.075 : 0.048),
            fontWeight: 800,
            lineHeight: 1.1,
            overflowWrap: "anywhere",
          }}
        >
          {grafis.teks}
        </div>
        {grafis.subteks && (
          <div style={{ fontSize: ukuran * 0.032, lineHeight: 1.25, color: "#e5e7eb", overflowWrap: "anywhere" }}>
            {grafis.subteks}
          </div>
        )}
        <div style={{ width: `${lebarGaris}%`, height: Math.max(2, ukuran * 0.005), background: grafis.warna, borderRadius: 99 }} />
      </div>
    </div>
  );
};

const AudioTambahan: React.FC<{ nama: string; item: AudioRencana; durasiVideo: number; durasiAudio: number; fps: number }> = ({
  nama, item, durasiVideo, durasiAudio, fps,
}) => {
  const potong = item.potongAwal ?? 0;
  const sisaAudio = item.ulang ? Infinity : durasiAudio - potong;
  const selesai = Math.min(item.selesai ?? durasiVideo, durasiVideo, item.mulai + sisaAudio);
  const panjang = selesai - item.mulai;
  if (panjang <= 0) return null;
  const volumeDasar = item.volume ?? 1;
  const fadeMasuk = Math.min(item.fadeMasuk ?? 0, panjang / 2);
  const fadeKeluar = Math.min(item.fadeKeluar ?? 0, panjang / 2);
  return (
    <Sequence from={Math.round(item.mulai * fps)} durationInFrames={Math.max(1, Math.round(panjang * fps))} layout="none">
      <Audio
        src={staticFile(`video-edit/${nama}/audio/${item.file}`)}
        trimBefore={potong > 0 ? Math.round(potong * fps) : undefined}
        loop={item.ulang === true}
        volume={(f) => {
          const t = f / fps;
          const masuk = fadeMasuk > 0 ? Math.min(1, t / fadeMasuk) : 1;
          const keluar = fadeKeluar > 0 ? Math.min(1, (panjang - t) / fadeKeluar) : 1;
          return volumeDasar * Math.max(0, Math.min(masuk, keluar));
        }}
      />
    </Sequence>
  );
};

export const EditorVideo: React.FC<EditorProps> = (props) => {
  const {nama,info,rencana,audio}=props;
  const mix=useMix(props);
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  if (!nama || !info || !rencana) {
    return <AbsoluteFill style={{ background: "#111827", color: "white", padding: 30 }}>Menyiapkan video...</AbsoluteFill>;
  }
  const detik = frame / fps;
  const bagianZoom = (rencana.zoom || []).find((z) => detik >= z.mulai && detik < z.selesai);
  const zoom = bagianZoom
    ? interpolate(detik, [bagianZoom.mulai, bagianZoom.selesai], [bagianZoom.awal, bagianZoom.akhir], CLAMP)
    : 1;
  const ukuran = Math.min(width, height);

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <OffthreadVideo
        src={staticFile(`video-edit/${nama}/sumber.mp4`)}
        volume={gain(mix,"sumber",detik,rencana.volumeSumber ?? 1,!info.adaAudio)}
        style={{ width: "100%", height: "100%", objectFit: "contain", transform: `scale(${zoom})` }}
      />
      {mix ? <MixTracks mix={mix}/> : (rencana.audio || []).map((item, index) =>
        audio[item.file]
          ? <AudioTambahan key={`a${index}`} nama={nama} item={item} durasiVideo={info.durasiDtk} durasiAudio={audio[item.file].durasiDtk} fps={fps} />
          : null
      )}
      {rencana.grafis.map((grafis, index) =>
        detik >= grafis.mulai && detik < grafis.selesai
          ? <MotionGrafis key={index} grafis={grafis} detik={detik} ukuran={ukuran} />
          : null
      )}
      <SafeZoneV2 />
    </AbsoluteFill>
  );
};
