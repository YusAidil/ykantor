import React from "react";
import { Composition, staticFile } from "remotion";
import { EditorVideo } from "./video";
import type { DaftarAudio, EditorProps, InfoVideo, RencanaEdit } from "./video";

async function bacaJson<T>(nama: string, revisi?: string): Promise<T> {
  const url = staticFile(nama) + (revisi ? `?revisi=${encodeURIComponent(revisi)}` : "");
  const respons = await fetch(url, { cache: "no-store" });
  if (!respons.ok) throw new Error(`Berkas ${nama} tidak dapat dibaca (${respons.status}).`);
  return (await respons.json()) as T;
}

const KOSONG: EditorProps = { nama: "", info: null, rencana: null, audio: {} };

export const EditorRoot: React.FC = () => (
  <Composition
    id="EditVideo"
    component={EditorVideo}
    durationInFrames={1}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={KOSONG}
    calculateMetadata={async () => {
      const aktif = await bacaJson<import("../MixTracks").MixProps & { nama: string; revisi: string }>("video-edit/aktif.json");
      if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(aktif.nama)) throw new Error("Nama proyek edit tidak valid.");
      const dasar = `video-edit/${aktif.nama}`;
      const [info, rencana, audio] = await Promise.all([
        bacaJson<InfoVideo>(`${dasar}/info.json`, aktif.revisi),
        bacaJson<RencanaEdit>(`${dasar}/rencana.json`, aktif.revisi),
        bacaJson<DaftarAudio>(`${dasar}/audio.json`, aktif.revisi).catch(() => ({} as DaftarAudio)),
      ]);
      if (!Number.isFinite(info.durasiDtk) || info.durasiDtk <= 0 ||
          !Number.isFinite(info.fps) || info.fps <= 0 ||
          !Number.isInteger(info.lebar) || info.lebar < 2 ||
          !Number.isInteger(info.tinggi) || info.tinggi < 2) {
        throw new Error("Metadata video tidak valid. Unggah ulang video dengan nama proyek baru.");
      }
      return {
        durationInFrames: Math.ceil(info.durasiDtk * info.fps),
        fps: info.fps,
        width: info.lebar,
        height: info.tinggi,
        props: { mix:aktif.mix, session:aktif.session, nama: aktif.nama, info, rencana, audio },
      };
    }}
  />
);
