import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

type DemoCharacter = { id: string; name: string; primaryColor: string };
type DemoProject = {
  title: string;
  characters: DemoCharacter[];
  dialogue: Array<{ id: string; characterId: string | null; text: string; start: number; end: number; expression: string | null }>;
};
type AnimationSceneProps = { project: DemoProject };
const clamp = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

function Moka({ typing, expression }: { typing: number; expression: string }) {
  const blink = Math.sin(typing * 2.4) > 0.97;
  return (
    <svg width="100%" height="100%" viewBox="0 0 300 390" role="img" aria-label="Moka, karakter orisinal">
      <ellipse cx="150" cy="370" rx="92" ry="15" fill="#172033" opacity=".16" />
      <path d="M84 215 Q150 178 216 215 L232 339 Q150 365 68 339Z" fill="#4e8394" />
      <path d="M105 87 Q150 40 195 87 L222 176 Q207 230 150 231 Q93 230 78 176Z" fill="#f4bd80" />
      <path d="M91 118 Q76 52 136 45 Q202 35 211 113 Q184 90 165 77 Q137 105 91 118Z" fill="#343447" />
      <ellipse cx="119" cy="143" rx="10" ry={blink ? 2 : 13} fill="#302c38" />
      <ellipse cx="181" cy="143" rx="10" ry={blink ? 2 : 13} fill="#302c38" />
      <path d={expression === "senang" ? "M127 170 Q150 190 174 170" : "M132 174 Q150 180 168 174"} fill="none" stroke="#9c514d" strokeWidth="6" strokeLinecap="round" />
      <path d={`M77 255 Q${25 + typing * 4} 272 54 300`} fill="none" stroke="#f4bd80" strokeWidth="19" strokeLinecap="round" />
      <path d={`M223 255 Q${266 - typing * 4} 270 247 299`} fill="none" stroke="#f4bd80" strokeWidth="19" strokeLinecap="round" />
      <path d="M95 340 84 368M204 340 216 368" stroke="#333448" strokeWidth="20" strokeLinecap="round" />
    </svg>
  );
}

function Lumi({ hello, expression }: { hello: number; expression: string }) {
  const y = interpolate(hello, [0, 1], [46, 0], clamp);
  return (
    <svg width="100%" height="100%" viewBox="0 0 280 370" role="img" aria-label="Lumi, karakter orisinal" style={{ transform: `translateY(${y}px)` }}>
      <ellipse cx="140" cy="350" rx="82" ry="14" fill="#172033" opacity=".15" />
      <path d="M77 202 Q140 172 203 202 L218 326 Q140 351 62 326Z" fill="#b88ad6" />
      <path d="M78 91 Q140 44 202 91 L219 168 Q204 219 140 220 Q76 219 61 168Z" fill="#f4c4a3" />
      <path d="M73 110 Q47 40 115 48 Q148 15 201 53 Q231 84 205 119 L187 92 Q146 119 93 93Z" fill="#455267" />
      <path d="M91 141 Q106 132 121 141M159 141 Q174 132 189 141" stroke="#344258" strokeWidth="7" strokeLinecap="round" />
      <path d={expression === "kaget" ? "M130 173 Q140 155 150 173 Q140 191 130 173Z" : "M123 174 Q140 189 158 174"} fill="none" stroke="#aa5e63" strokeWidth="6" strokeLinecap="round" />
      <path d={`M82 245 Q${60 - hello * 24} 210 54 190`} fill="none" stroke="#f4c4a3" strokeWidth="18" strokeLinecap="round" />
      <path d="M203 245 231 281" stroke="#f4c4a3" strokeWidth="18" strokeLinecap="round" />
      <path d="M102 326 96 354M178 326 184 354" stroke="#455267" strokeWidth="18" strokeLinecap="round" />
      <circle cx="54" cy="190" r="9" fill="#f4c4a3" />
    </svg>
  );
}

export const AnimationScene: React.FC<AnimationSceneProps> = ({ project }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const seconds = frame / fps;
  const moka = project.characters.find((item) => item.id === "moka") || { id: "moka", name: "Moka", primaryColor: "#4e8394" };
  const lumi = project.characters.find((item) => item.id === "lumi") || { id: "lumi", name: "Lumi", primaryColor: "#b88ad6" };
  const entrance = interpolate(seconds, [4.2, 5.1], [0, 1], clamp);
  const turn = interpolate(seconds, [6.2, 7.2], [0, 1], clamp);
  const zoom = interpolate(seconds, [9.2, 11.5], [1, 1.045], clamp);
  const current = project.dialogue.find((line) => seconds >= line.start && seconds < line.end);
  const expression = current?.expression || (seconds > 9 ? "senang" : "tenang");
  const talk = current ? Math.sin(frame * 1.2) : 0;
  return (
    <AbsoluteFill style={{ background: "#f1eadf", color: "#243246", fontFamily: "Arial, sans-serif", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "50% 58%" }}>
        <svg width={width} height={height} viewBox="0 0 1080 1920" aria-hidden="true">
          <defs><linearGradient id="room" x2="0" y2="1"><stop stopColor="#dceaf0" /><stop offset="1" stopColor="#f6ddbf" /></linearGradient></defs>
          <rect width="1080" height="1920" fill="url(#room)" />
          <path d="M0 1240 Q260 1170 540 1230 T1080 1200 V1920 H0Z" fill="#e5c8aa" />
          <rect x="110" y="540" width="860" height="490" rx="36" fill="#fbf8f1" stroke="#c5d4d4" strokeWidth="18" />
          <rect x="158" y="588" width="764" height="390" rx="20" fill="#d6eced" />
          <circle cx="810" cy="690" r="86" fill="#ffd28a" />
          <path d="M158 870 Q360 720 560 850 T922 810 V978 H158Z" fill="#84b7a4" />
          <rect x="170" y="1190" width="740" height="60" rx="22" fill="#a96f54" />
          <path d="M250 1250V1635M830 1250V1635" stroke="#79503e" strokeWidth="40" />
          <rect x="345" y="1110" width="392" height="110" rx="18" fill="#334252" />
          <rect x="365" y="1128" width="352" height="68" rx="8" fill="#91c6cf" />
          {Array.from({ length: 8 }, (_, i) => <rect key={i} x={391 + i * 36} y={1152 + (i % 2) * 8} width="20" height="8" rx="4" fill={i % 2 ? "#fff0cf" : "#547d91"} />)}
          <text x="540" y="310" textAnchor="middle" fill="#34485a" fontSize="50" fontWeight="700">Cerita di ruang kerja</text>
        </svg>
        <div style={{ position: "absolute", left: "18%", bottom: "15%", width: "35%", height: "23%", transform: `translateX(${turn * 18}px)` }}>
          <Moka typing={seconds < 4.5 ? Math.sin(frame * 0.6) : talk} expression={expression} />
        </div>
        <div style={{ position: "absolute", left: `${54 + (1 - entrance) * 30}%`, bottom: "15%", width: "30%", height: "22%", opacity: entrance, transform: `translateY(${(1 - entrance) * 25}px)` }}>
          <Lumi hello={entrance} expression={seconds > 8.5 ? "senang" : "tenang"} />
        </div>
      </AbsoluteFill>
      {current && <div style={{ position: "absolute", left: "12%", right: "12%", bottom: "6%", padding: "24px 30px", borderRadius: 20, background: "rgba(255,255,255,.92)", textAlign: "center", fontSize: Math.round(width * 0.032), fontWeight: 700 }}>
        <small style={{ display: "block", marginBottom: 8, color: "#63778a" }}>{current.characterId === "lumi" ? lumi.name : moka.name}</small>{current.text}
      </div>}
    </AbsoluteFill>
  );
};
