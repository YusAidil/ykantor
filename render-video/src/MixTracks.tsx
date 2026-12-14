import React, { useEffect, useState } from "react";
import {
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  getRemotionEnvironment,
} from "remotion";
import { Mix, clipGain } from "./mixer";

export type MixProps = { mix?: Mix; session?: string };
export function useMix({ mix, session }: MixProps) {
  const [draft, setDraft] = useState<MixProps>({});
  const env = getRemotionEnvironment();
  const studio = env.isStudio && !env.isRendering;
  useEffect(() => {
    if (!studio || !session) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let last = "";
    async function poll() {
      try {
        const response = await fetch(staticFile("mixer-preview.json"), {
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.ok) {
          const text = await response.text();
          if (last !== text) {
            setDraft(JSON.parse(text));
            last = text;
          }
        }
      } catch {
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(poll, 700);
      }
    }
    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [studio, session]);
  return studio && session && draft.session === session ? draft.mix : mix;
}
export const MixTracks: React.FC<{ mix: Mix }> = ({ mix }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      {mix.clips.map((c) => (
        <Sequence
          key={c.id}
          from={Math.round(c.mulai * fps)}
          durationInFrames={Math.max(
            1,
            Math.round((c.selesai - c.mulai) * fps),
          )}
          layout="none"
        >
          <Audio
            src={staticFile(c.src)}
            loop={c.ulang}
            trimBefore={Math.round(c.offset * fps) || undefined}
            volume={clipGain(mix, c, frame, fps)}
          />
        </Sequence>
      ))}
    </>
  );
};
