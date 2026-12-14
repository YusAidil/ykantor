import React, { useEffect, useState } from "react";
import { AbsoluteFill, getRemotionEnvironment, staticFile, useVideoConfig } from "remotion";

type Settings = {
  aktif: boolean;
  margin: { atas: number; kanan: number; bawah: number; kiri: number };
};

const inStudio = () => {
  const environment = getRemotionEnvironment();
  return environment.isStudio && !environment.isRendering;
};

export const SafeZoneV2: React.FC = () => inStudio() ? <StudioGuides /> : null;

const StudioGuides: React.FC = () => {
  const { width, height } = useVideoConfig();
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function read() {
      try {
        const reply = await fetch(staticFile("safe-zone-v2.json"), { cache: "no-store", signal: controller.signal });
        if (reply.ok) setSettings(await reply.json() as Settings);
      } catch {
        // The preview may open before the first settings file exists.
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(read, 900);
      }
    }
    void read();
    return () => { controller.abort(); clearTimeout(timer); };
  }, []);

  if (!settings?.aktif) return null;
  const { atas, kanan, bawah, kiri } = settings.margin;
  const scale = Math.min(width, height);
  const border = Math.max(2, scale / 350);
  const zones = [
    { label: "Judul", color: "#5eead4", x: kiri, y: atas, w: 100 - kiri - kanan, h: Math.min(17, (100 - atas - bawah) / 3) },
    { label: "Subtitle", color: "#fde68a", x: kiri, y: 100 - bawah - Math.min(20, (100 - atas - bawah) / 3),
      w: 100 - kiri - kanan, h: Math.min(20, (100 - atas - bawah) / 3) },
    { label: "Interaksi", color: "#fda4af", x: 100 - Math.max(kanan, 8), y: 45, w: Math.max(kanan, 8), h: 55 },
  ];
  return (
    <AbsoluteFill data-ykantor-safe-zone style={{ pointerEvents: "none", zIndex: 2147483647, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: atas + "% " + kanan + "% " + bawah + "% " + kiri + "%",
        border: border + "px dashed #fff", boxShadow: "0 0 0 " + Math.max(width, height) + "px #090b1a61" }} />
      {zones.map(({ label, color, x, y, w, h }) => (
        <div key={label} style={{ position: "absolute", left: x + "%", top: y + "%", width: w + "%", height: h + "%",
          boxSizing: "border-box", border: border + "px solid " + color, background: color + "26", color,
          font: "bold " + Math.max(12, scale / 42) + "px sans-serif", padding: scale / 100, textShadow: "0 1px 3px #000" }}>
          {label}
        </div>
      ))}
    </AbsoluteFill>
  );
};
