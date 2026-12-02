import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { VideoSaya, VideoSayaProps } from "./VideoSaya";
import { Durasi, EKOR_DTK, Naskah, buatTimeline } from "./waktu";

const FPS = 60;

const bacaJson = async <T,>(path: string, signal: AbortSignal): Promise<T> => {
  const res = await fetch(staticFile(path), { signal });
  if (!res.ok) {
    throw new Error(`Gagal membaca ${path} (HTTP ${res.status}).`);
  }
  return (await res.json()) as T;
};

const hitungMetadata: CalculateMetadataFunction<VideoSayaProps> = async ({ abortSignal }) => {
  const naskah = await bacaJson<Naskah>("episode/naskah.json", abortSignal).catch(() => {
    throw new Error(
      "episode/naskah.json tidak ditemukan di public/. Kirim episode lewat dashboard ykantor lalu klik Render."
    );
  });

  // durasi.json dibuat cek-inbox.js dari audio asli. Bila belum ada, video memakai timing naskah dan tanpa suara.
  let durasi: Durasi | null = null;
  try {
    durasi = await bacaJson<Durasi>("episode/durasi.json", abortSignal);
  } catch {
    durasi = null;
  }

  const audioDtk = durasi ? durasi.durasi_dtk : null;
  const suara = durasi ? durasi.voice || naskah.voice || null : null;

  const { narasiDtk } = buatTimeline(naskah, audioDtk);

  return {
    durationInFrames: Math.ceil((narasiDtk + EKOR_DTK) * FPS),
    props: { naskah, audioDtk, suara },
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SkillRemotion"
        component={VideoSaya}
        // Nilai awal saja; durasi sebenarnya dihitung dari audio oleh calculateMetadata.
        durationInFrames={FPS}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={
          {
            naskah: { judul: "", scenes: [] },
            audioDtk: null,
            suara: null,
          } as VideoSayaProps
        }
        calculateMetadata={hitungMetadata}
      />
    </>
  );
};

export const Root = RemotionRoot;
