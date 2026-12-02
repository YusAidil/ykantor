import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

/* ------------------------------------------------------------------ */
/* Helper animasi (semua murni dari t = frame / fps, tanpa jam sistem) */
/* ------------------------------------------------------------------ */
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const easeInOut = (u: number) =>
  u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

const acak = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const T_MULAI_TERBANG = 0.25; // detik: gagak mulai masuk
const T_MENDARAT = 2.5; // detik: gagak hinggap di lengan kanan

// Goyangan orang-orangan: angin + hentakan kecil saat gagak mendarat
const sudutOrang = (t: number) => {
  const angin = Math.sin(t * 2.0) * 0.035 + Math.sin(t * 5.3) * 0.01;
  const tl = t - T_MENDARAT;
  const dampak = tl > 0 ? Math.exp(-3 * tl) * Math.sin(tl * 14) * 0.05 : 0;
  return angin + dampak;
};

// Titik hinggap di lengan kanan (ikut berputar bersama goyangan orang-orangan)
const titikMendarat = (t: number) => {
  const a = sudutOrang(t);
  const x = 0.95;
  const y = 2.95;
  return new THREE.Vector3(
    x * Math.cos(a) - y * Math.sin(a),
    x * Math.sin(a) + y * Math.cos(a),
    0.05
  );
};

const P0 = new THREE.Vector3(7, 5.2, -3);
const P1 = new THREE.Vector3(3.5, 4.2, 2.5);

const posisiGagak = (t: number) => {
  const end = titikMendarat(t);
  if (t >= T_MENDARAT) return end;
  const u = clamp01((t - T_MULAI_TERBANG) / (T_MENDARAT - T_MULAI_TERBANG));
  const e = 1 - Math.pow(1 - u, 2); // melambat saat mendekat
  const k0 = (1 - e) * (1 - e);
  const k1 = 2 * (1 - e) * e;
  const k2 = e * e;
  const p = new THREE.Vector3(
    k0 * P0.x + k1 * P1.x + k2 * end.x,
    k0 * P0.y + k1 * P1.y + k2 * end.y,
    k0 * P0.z + k1 * P1.z + k2 * end.z
  );
  p.y += Math.sin(t * 16) * 0.06 * (1 - e);
  return p;
};

const M: React.FC<{ c: string }> = ({ c }) => (
  <meshStandardMaterial color={c} flatShading roughness={0.9} />
);

/* ------------------------------------------------------------------ */
/* Kamera                                                              */
/* ------------------------------------------------------------------ */
const KameraRig: React.FC<{ t: number }> = ({ t }) => {
  const { camera } = useThree();
  const p = easeInOut(clamp01(t / 5));
  camera.position.set(
    lerp(-2.2, 0.3, p),
    lerp(1.7, 2.5, p) + Math.sin(t * 1.3) * 0.02,
    lerp(10, 7.8, p)
  );
  camera.lookAt(lerp(-0.2, 0.3, p), lerp(2.2, 2.5, p), 0);
  return null;
};

/* ------------------------------------------------------------------ */
/* Langit senja (kubah dengan warna gradasi per-vertex) + matahari     */
/* ------------------------------------------------------------------ */
const Langit: React.FC = () => {
  const geo = useMemo(() => {
    const R = 120;
    const g = new THREE.SphereGeometry(R, 24, 16);
    const pos = g.attributes.position;
    const top = new THREE.Color("#26275a");
    const mid = new THREE.Color("#d9607a");
    const hor = new THREE.Color("#ffb35c");
    const c = new THREE.Color();
    const cols: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const h = Math.max(0, pos.getY(i) / R);
      if (h < 0.25) c.copy(hor).lerp(mid, h / 0.25);
      else c.copy(mid).lerp(top, Math.min(1, (h - 0.25) / 0.6));
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    return g;
  }, []);

  return (
    <>
      <mesh geometry={geo}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} />
      </mesh>
      <mesh position={[8, 11, -100]}>
        <sphereGeometry args={[7, 24, 16]} />
        <meshBasicMaterial color="#fff0c4" fog={false} />
      </mesh>
      <mesh position={[8, 11, -101]}>
        <sphereGeometry args={[14, 24, 16]} />
        <meshBasicMaterial
          color="#ffc870"
          transparent
          opacity={0.25}
          depthWrite={false}
          fog={false}
        />
      </mesh>
    </>
  );
};

const Pegunungan: React.FC = () => (
  <>
    {[
      [-48, -70, 16, 13],
      [-20, -75, 20, 10],
      [22, -72, 18, 12],
      [52, -70, 17, 14],
      [0, -90, 26, 9],
    ].map(([x, z, r, h]: number[], i) => (
      <mesh key={i} position={[x, h / 2 - 1, z]}>
        <coneGeometry args={[r, h, 5]} />
        <M c="#5a3a63" />
      </mesh>
    ))}
  </>
);

/* ------------------------------------------------------------------ */
/* Rumpun gandum yang bergoyang                                        */
/* ------------------------------------------------------------------ */
type Rumpun = { x: number; z: number; h: number; ph: number };

const Gandum: React.FC<{ t: number }> = ({ t }) => {
  const rumpun = useMemo<Rumpun[]>(() => {
    const r = acak(11);
    const out: Rumpun[] = [];
    while (out.length < 70) {
      const x = (r() - 0.5) * 15;
      const z = -10 + r() * 14.5;
      if (Math.abs(x) < 0.9 && Math.abs(z) < 1.0) continue;
      out.push({ x, z, h: 0.9 + r() * 0.6, ph: r() * 6.28 });
    }
    return out;
  }, []);

  return (
    <>
      {rumpun.map((k, i) => (
        <group key={i} position={[k.x, 0, k.z]}>
          {[-1, 0, 1].map((j) => (
            <group
              key={j}
              position={[j * 0.07, 0, 0]}
              rotation={[
                Math.cos(t * 2.1 + k.ph) * 0.07,
                0,
                Math.sin(t * 2.6 + k.ph + j) * 0.1 + j * 0.1,
              ]}
            >
              <mesh position={[0, k.h / 2, 0]}>
                <cylinderGeometry args={[0.012, 0.02, k.h, 5]} />
                <M c="#c9a64a" />
              </mesh>
              <mesh position={[0, k.h + 0.1, 0]}>
                <coneGeometry args={[0.05, 0.3, 5]} />
                <M c="#e9c45c" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Orang-orangan sawah                                                 */
/* ------------------------------------------------------------------ */
const TanganJerami: React.FC<{ s: number }> = ({ s }) => (
  <group position={[s * 1.12, 2.35, 0]}>
    {[0, 1, 2, 3].map((k) => (
      <group
        key={k}
        rotation={[0, k % 2 ? 0.25 : -0.25, -s * (Math.PI / 2) + (k - 1.5) * 0.25]}
      >
        <mesh position={[0, 0.17, 0]}>
          <coneGeometry args={[0.03, 0.35, 4]} />
          <M c="#e0b84e" />
        </mesh>
      </group>
    ))}
  </group>
);

const Orang: React.FC<{ t: number }> = ({ t }) => {
  const a = sudutOrang(t);
  const putarKepala = easeInOut(clamp01((t - 3.0) / 0.6)) * 0.55;
  const topiMiring =
    -0.28 * easeInOut(clamp01((t - 3.2) / 0.5)) + Math.sin(t * 3.1) * 0.02;

  return (
    <group rotation={[0, 0, a]}>
      {/* tiang & palang */}
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.07, 0.08, 3.2, 8]} />
        <M c="#6b4423" />
      </mesh>
      <mesh position={[0, 2.35, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, 2.3, 8]} />
        <M c="#6b4423" />
      </mesh>

      {/* baju */}
      <mesh position={[0, 2.05, 0]}>
        <cylinderGeometry args={[0.38, 0.46, 1.05, 8]} />
        <M c="#c0392b" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.62, 2.35, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.17, 0.19, 1.0, 8]} />
          <M c="#a82f23" />
        </mesh>
      ))}
      <mesh position={[0.14, 2.1, 0.43]}>
        <boxGeometry args={[0.22, 0.22, 0.02]} />
        <M c="#3b6ea8" />
      </mesh>
      {[2.4, 2.2].map((y) => (
        <mesh key={y} position={[0, y, 0.41]}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <M c="#f2e2b0" />
        </mesh>
      ))}

      {/* tangan jerami */}
      <TanganJerami s={1} />
      <TanganJerami s={-1} />

      {/* rok jerami */}
      {Array.from({ length: 14 }).map((_, i) => {
        const ang = (i / 14) * Math.PI * 2;
        return (
          <group
            key={i}
            position={[Math.cos(ang) * 0.45, 1.58, Math.sin(ang) * 0.45]}
            rotation={[0, -ang, 0.25]}
          >
            <mesh position={[0, -0.25, 0]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.055, 0.5, 4]} />
              <M c="#dcae45" />
            </mesh>
          </group>
        );
      })}

      {/* leher */}
      <mesh position={[0, 2.66, 0]}>
        <cylinderGeometry args={[0.15, 0.17, 0.25, 6]} />
        <M c="#dcae45" />
      </mesh>

      {/* kepala (berputar di leher) */}
      <group position={[0, 2.72, 0]} rotation={[0, putarKepala, Math.sin(t * 2.0) * 0.03]}>
        <mesh position={[0, 0.32, 0]} scale={[1, 1.08, 1]}>
          <sphereGeometry args={[0.4, 14, 12]} />
          <M c="#d9bf8c" />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.14, 0.4, 0.36]}>
            <sphereGeometry args={[0.06, 10, 8]} />
            <meshStandardMaterial color="#14110e" roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 0.3, 0.48]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.055, 0.25, 6]} />
          <M c="#e07a1f" />
        </mesh>
        {[-2, -1, 0, 1, 2].map((k) => {
          const x = k * 0.075;
          return (
            <mesh key={k} position={[x, 0.15 + x * x * 2.5, 0.345]}>
              <boxGeometry args={[0.035, 0.012, 0.012]} />
              <meshStandardMaterial color="#2a1c10" />
            </mesh>
          );
        })}

        {/* rambut jerami */}
        {[-1, 1].map((s) => (
          <group
            key={s}
            position={[s * 0.4, 0.25, 0.05]}
            rotation={[0, 0, -s * (Math.PI / 2 + 0.4)]}
          >
            <mesh position={[0, 0.14, 0]}>
              <coneGeometry args={[0.05, 0.28, 4]} />
              <M c="#e0b84e" />
            </mesh>
          </group>
        ))}

        {/* topi */}
        <group position={[0, 0.62, 0]} rotation={[0, 0, topiMiring]}>
          <mesh>
            <cylinderGeometry args={[0.62, 0.62, 0.05, 14]} />
            <M c="#7a4b25" />
          </mesh>
          <mesh position={[0, 0.23, 0]}>
            <cylinderGeometry args={[0.27, 0.32, 0.42, 10]} />
            <M c="#7a4b25" />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.325, 0.325, 0.08, 10]} />
            <M c="#c0392b" />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Burung gagak                                                        */
/* ------------------------------------------------------------------ */
const Gagak: React.FC<{ t: number }> = ({ t }) => {
  if (t < T_MULAI_TERBANG - 0.05) return null;

  const pos = posisiGagak(t);
  const v = posisiGagak(t + 0.02).clone().sub(posisiGagak(t - 0.02));
  const w = easeInOut(clamp01((t - (T_MENDARAT - 0.3)) / 0.5));
  const yawMendarat = -2.2;
  const lenXZ = Math.hypot(v.x, v.z) || 1;
  const fx = lerp(v.x / lenXZ, Math.cos(yawMendarat), w);
  const fz = lerp(v.z / lenXZ, -Math.sin(yawMendarat), w);
  const yaw = Math.atan2(-fz, fx);
  const pitch = Math.atan2(v.y, lenXZ) * (1 - w);

  const flapTerbang = 0.2 + Math.sin(t * 34) * 0.9;
  const flap = lerp(flapTerbang, -0.7, w);

  const tl = t - T_MENDARAT;
  const patuk =
    tl > 0.5 && tl < 1.7
      ? Math.pow(Math.max(0, Math.sin((tl - 0.5) * 10)), 2) * 0.7
      : 0;
  const napas = w > 0.99 ? Math.sin(t * 6) * 0.01 : 0;

  return (
    <group position={[pos.x, pos.y + napas, pos.z]} rotation={[0, yaw, 0]} scale={1.4}>
      <group rotation={[0, 0, pitch]}>
        <mesh scale={[1.4, 0.85, 0.85]}>
          <sphereGeometry args={[0.2, 12, 10]} />
          <meshStandardMaterial color="#17171f" flatShading roughness={0.6} />
        </mesh>
        <group position={[0.26, 0.1, 0]} rotation={[0, 0, -patuk]}>
          <mesh>
            <sphereGeometry args={[0.12, 10, 8]} />
            <meshStandardMaterial color="#17171f" flatShading roughness={0.6} />
          </mesh>
          <mesh position={[0.17, -0.01, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.045, 0.17, 6]} />
            <M c="#d9a441" />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0.07, 0.04, s * 0.09]}>
              <sphereGeometry args={[0.02, 6, 6]} />
              <meshBasicMaterial color="#fff2a8" />
            </mesh>
          ))}
        </group>
        <mesh position={[-0.38, 0, 0]} rotation={[0, 0, 0.15]}>
          <boxGeometry args={[0.28, 0.03, 0.14]} />
          <meshStandardMaterial color="#17171f" flatShading />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.02, -0.2, s * 0.07]}>
            <cylinderGeometry args={[0.012, 0.012, 0.2, 5]} />
            <meshStandardMaterial color="#2b2b2b" />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <group key={s} position={[0.02, 0.08, s * 0.12]} rotation={[-s * flap, 0, 0]}>
            <mesh position={[-0.03, 0, s * 0.24]} scale={[0.22, 0.025, 0.26]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color="#1f1f2b" flatShading roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Adegan lengkap                                                      */
/* ------------------------------------------------------------------ */
export const OrangOrangan3D: React.FC<{
  t: number;
  width: number;
  height: number;
}> = ({ t, width, height }) => {
  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ fov: 38, near: 0.1, far: 300, position: [0, 2, 10] }}
    >
      <fog attach="fog" args={["#ffb35c", 25, 95]} />
      <KameraRig t={t} />

      <ambientLight intensity={0.55} color="#ffd7b0" />
      <directionalLight position={[-4, 5, 8]} intensity={1.1} color="#ffe2c0" />
      <directionalLight position={[8, 6, -10]} intensity={1.6} color="#ffb36b" />

      <Langit />
      <Pegunungan />

      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[220, 220]} />
        <meshStandardMaterial color="#b58f3e" roughness={1} flatShading />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.9, 20]} />
        <meshBasicMaterial color="#3a2a10" transparent opacity={0.35} />
      </mesh>

      <Gandum t={t} />
      <Orang t={t} />
      <Gagak t={t} />
    </ThreeCanvas>
  );
};
