import React from "react";
import { AbsoluteFill, Audio, Img, OffthreadVideo } from "remotion";
import type { EditProps } from "../tipe";

export const EditSaya: React.FC<EditProps> = ({ video, aset }) => {
  if (!aset?.logo || !aset.nada)
    throw Error("Pasang logo dan nada dari tema Senja melalui Pustaka aset.");
  return (
    <AbsoluteFill>
      <OffthreadVideo src={video} />
      <Img
        src={aset.logo}
        style={{
          position: "absolute",
          top: "25%",
          left: "25%",
          width: "50%",
          height: "50%",
        }}
      />
      <Audio src={aset.nada} />
    </AbsoluteFill>
  );
};
