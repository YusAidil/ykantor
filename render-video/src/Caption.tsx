import React from "react";
import { Easing, interpolate } from "remotion";
import type { Potongan } from "./waktu";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

const bersih = (s: string) => s.replace(/[“”"]/g, "");

export const Caption: React.FC<{ t: number; potongan: Potongan[] }> = ({ t, potongan }) => {
  const idx = potongan.findIndex((p, i) => {
    const berikut = potongan[i + 1];
    const batas = berikut ? Math.min(p.selesai + 0.45, berikut.mulai) : p.selesai + 0.6;
    return t >= p.mulai - 0.04 && t < batas;
  });
  if (idx < 0) return null;

  const p = potongan[idx];
  const masuk = interpolate(t, [p.mulai - 0.04, p.mulai + 0.16], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.back(1.6)),
  });
  const berikut = potongan[idx + 1];
  const batas = berikut ? Math.min(p.selesai + 0.45, berikut.mulai) : p.selesai + 0.6;
  const keluar = interpolate(t, [batas - 0.14, batas], [1, 0], clamp);

  return (
    <div
      style={{
        position: "absolute",
        left: 90,
        right: 90,
        top: 1390,
        height: 250,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: Math.min(1, masuk) * keluar,
        transform: `translateY(${(1 - Math.min(1, masuk)) * 26}px) scale(${0.94 + 0.06 * Math.min(1, masuk)})`,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "6px 30px",
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 82,
          lineHeight: 1.12,
          textAlign: "center",
          letterSpacing: -1,
        }}
      >
        {p.kata.map((k, i) => {
          const sedang = t >= k.mulai && t < k.selesai;
          const sudah = t >= k.selesai;
          const warna = sedang ? "#ffd86b" : sudah ? "#ffffff" : "rgba(255,255,255,0.5)";
          const denyut = sedang ? 1 + 0.04 * Math.sin(((t - k.mulai) / Math.max(0.05, k.selesai - k.mulai)) * Math.PI) : 1;
          return (
            <span
              key={i}
              style={{
                color: warna,
                display: "inline-block",
                transform: `scale(${denyut})`,
                textShadow: "0 4px 0 rgba(8,10,40,0.85), 0 0 24px rgba(8,10,40,0.9), 0 0 6px rgba(8,10,40,0.9)",
              }}
            >
              {bersih(k.teks)}
            </span>
          );
        })}
      </div>
    </div>
  );
};
