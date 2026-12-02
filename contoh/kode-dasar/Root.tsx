import React from "react";
import { Composition, staticFile } from "remotion";
import { VideoSaya } from "./VideoSaya";
import type { VideoSayaProps } from "./VideoSaya";
import type { Durasi, Naskah } from "./waktu";
import { EKOR_DTK, buatTimeline } from "./waktu";

const FPS = 60;
const WIDTH = 1080;
const HEIGHT = 1920;

const KOSONG: VideoSayaProps = {
  naskah: { judul: "", scenes: [] },
  audioDtk: null,
  suara: null,
};

async function muatJson<T>(nama: string): Promise<T | null> {
  try {
    const res = await fetch(staticFile(`episode/${nama}`));
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

// Durasi video mengikuti durasi asli voice-over; tanpa voice-over memakai perkiraan dari naskah.
export const RemotionRoot: React.FC = () => (
  <Composition
    id="SkillRemotion"
    component={VideoSaya}
    durationInFrames={FPS * 30}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={KOSONG}
    calculateMetadata={async () => {
      const naskah = await muatJson<Naskah>("naskah.json");
      if (!naskah || !naskah.scenes?.length) {
        throw new Error("public/episode/naskah.json belum ada. Kirim episode lewat dashboard ykantor.");
      }
      const durasi = await muatJson<Durasi>("durasi.json");
      const audioDtk = durasi ? durasi.durasi_dtk : null;
      const { narasiDtk } = buatTimeline(naskah, audioDtk);
      return {
        durationInFrames: Math.ceil((narasiDtk + EKOR_DTK) * FPS),
        props: { naskah, audioDtk, suara: durasi ? durasi.voice : null },
      };
    }}
  />
);

export const Root = RemotionRoot;
