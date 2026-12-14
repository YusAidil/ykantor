import React from "react";
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  useVideoConfig,
} from "remotion";
import type { EditProps } from "../tipe";

export const mixerV1 = "linear";
export const mixerTracks = "aset:musik,aset:efek,base64:klik";
export const pengaturan = { fps: 30 };
const klik =
  "data:audio/wav;base64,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";

export const EditSaya: React.FC<EditProps> = ({ video, info, aset, mixer }) => {
  const { fps } = useVideoConfig();
  if (!aset?.musik || !aset.efek)
    throw Error("Pasang musik dan efek dari Nada.zip.");
  return (
    <AbsoluteFill>
      <OffthreadVideo
        src={video}
        muted={!info.adaAudio}
        volume={mixer?.gain("sumber", 1, !info.adaAudio) ?? 1}
      />
      <Audio src={aset.musik} loop volume={mixer?.gain("musik", 1) ?? 1} />
      <Audio src={aset.efek} volume={mixer?.gain("sfx", 1) ?? 1} />
      <Sequence from={fps}>
        <Audio src={klik} volume={mixer?.gain("sfx", 0.5) ?? 0.5} />
      </Sequence>
    </AbsoluteFill>
  );
};
