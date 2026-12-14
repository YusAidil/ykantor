import React from "react";
import { AbsoluteFill, Composition, staticFile } from "remotion";
// Folder aktif/ diisi ykantor dari kode proyek saat Preview/Render (diabaikan Git).
import * as Kode from "./aktif/EditSaya";
import type { AudioProyek, EditProps, InfoVideo, PengaturanEdit } from "./tipe";
import { tentukanUkuran } from "./ukuran";
import { SafeZoneV2 } from "../SafeZoneV2";

import { MixProps, MixTracks, useMix } from "../MixTracks";
import { gain } from "../mixer";
import { useCurrentFrame, useVideoConfig } from "remotion";
type Props = MixProps & { tema?: EditProps["tema"]; aset?: Record<string,string>; nama: string; info: InfoVideo | null; audio: Record<string, AudioProyek> };

async function bacaJson<T>(nama: string, revisi?: string): Promise<T> {
  const url = staticFile(nama) + (revisi ? `?revisi=${encodeURIComponent(revisi)}` : "");
  const respons = await fetch(url, { cache: "no-store" });
  if (!respons.ok) throw new Error(`Berkas ${nama} tidak dapat dibaca (${respons.status}).`);
  return (await respons.json()) as T;
}

function angkaSah(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
}

const EditKodeVideo: React.FC<Props> = (input) => {
  const {nama,info,audio,aset}=input;
  const mix=useMix(input);
  const time=useCurrentFrame()/useVideoConfig().fps;
  if (!nama || !info) {
    return <AbsoluteFill style={{ background: "#111827", color: "white", padding: 30 }}>Menyiapkan video...</AbsoluteFill>;
  }
  const props: EditProps = { tema:input.tema, nama, info, audio, aset, video: staticFile(`video-edit/${nama}/sumber.mp4`) };
  props.mixer={gain:(channel,original,muted)=>gain(mix,channel,time,original,muted)};
  return <><Kode.EditSaya {...props} />{mix && <MixTracks mix={mix} />}<SafeZoneV2 /></>;
};

const KOSONG: Props = { nama: "", info: null, audio: {} };

export const KodeRoot: React.FC = () => (
  <Composition
    id="EditKode"
    component={EditKodeVideo}
    durationInFrames={1}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={KOSONG}
    calculateMetadata={async () => {
      const aktif = await bacaJson<MixProps & { tema?: EditProps["tema"]; nama: string; revisi: string; aset?: Record<string,string> }>("video-edit/aktif.json");
      if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(aktif.nama)) throw new Error("Nama proyek edit tidak valid.");
      const dasar = `video-edit/${aktif.nama}`;
      const [info, daftar] = await Promise.all([
        bacaJson<InfoVideo>(`${dasar}/info.json`, aktif.revisi),
        bacaJson<Record<string, { durasiDtk: number }>>(`${dasar}/audio.json`, aktif.revisi)
          .catch(() => ({} as Record<string, { durasiDtk: number }>)),
      ]);
      if (!angkaSah(info.durasiDtk, 0.01, 86400) || !angkaSah(info.fps, 1, 240) ||
          !Number.isInteger(info.lebar) || info.lebar < 2 || !Number.isInteger(info.tinggi) || info.tinggi < 2) {
        throw new Error("Metadata video tidak valid. Unggah ulang video dengan nama proyek baru.");
      }
      const audio: Record<string, AudioProyek> = {};
      for (const [file, item] of Object.entries(daftar)) {
        audio[file] = { src: staticFile(`${dasar}/audio/${file}`), durasiDtk: item.durasiDtk };
      }

      const atur = (Kode as { pengaturan?: PengaturanEdit }).pengaturan || {};
      const { lebar, tinggi } = tentukanUkuran(info, atur);
      const fps = atur.fps ?? info.fps;
      const durasi = typeof atur.durasiDtk === "function" ? atur.durasiDtk(info) : atur.durasiDtk ?? info.durasiDtk;
      if (!angkaSah(fps, 1, 60)) throw new Error("pengaturan.fps harus 1..60.");
      if (!angkaSah(durasi, 0.1, 3600)) throw new Error("pengaturan.durasiDtk harus 0.1..3600 detik.");

      return {
        durationInFrames: Math.max(1, Math.ceil(durasi * fps)),
        fps,
        width: lebar,
        height: tinggi,
        props: { tema:aktif.tema, mix:aktif.mix, session:aktif.session, nama: aktif.nama, info, audio, aset: Object.fromEntries(Object.entries(aktif.aset || {}).map(([id,url])=>[id,staticFile(url)])) },
      };
    }}
  />
);
