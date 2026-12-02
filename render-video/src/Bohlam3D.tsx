vdimport React from "react";
import { ThreeCanvas } from "@remotion/three";
import { interpolate, useVideoConfig } from "remotion";

const KACA = {
  color: "#fff3d0",
  transparent: true,
  opacity: 0.22,
  roughness: 0.05,
} as const;

/** Bohlam 3D: frame = frame lokal adegan (dari useCurrentFrame), bukan jam dinding. */
export const Bohlam3D: React.FC<{ frame: number }> = ({ frame }) => {
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const nyala = interpolate(
    t,
    [0.5, 0.6, 0.7, 0.8, 0.95, 1.05, 1.3],
    [0, 0.7, 0.15, 0.85, 0.35, 1, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const logam = <meshStandardMaterial color="#b9a36a" metalness={1} roughness={0.35} />;

  return (
    <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, 7], fov: 35 }}>
      <color attach="background" args={["#05070f"]} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[3, 4, 5]} intensity={0.9} />
      <pointLight position={[0, 0.6, 0]} intensity={nyala * 30} color="#ffcf80" distance={12} />

      <group position={[0, 0.2, 0]} rotation={[0.1, t * 0.5, 0]}>
        {/* kaca */}
        <mesh position={[0, 0.6, 0]}>
          <sphereGeometry args={[1, 48, 48]} />
          <meshPhysicalMaterial {...KACA} emissive="#ffb347" emissiveIntensity={nyala * 0.6} />
        </mesh>
        <mesh position={[0, -0.55, 0]}>
          <cylinderGeometry args={[0.6, 0.45, 0.7, 32]} />
          <meshPhysicalMaterial {...KACA} />
        </mesh>

        {/* dudukan logam */}
        <mesh position={[0, -1.25, 0]}>
          <cylinderGeometry args={[0.46, 0.46, 0.5, 32]} />
          {logam}
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, -1.1 - i * 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.47, 0.03, 12, 32]} />
            {logam}
          </mesh>
        ))}
        <mesh position={[0, -1.6, 0]}>
          <cylinderGeometry args={[0.25, 0.3, 0.25, 24]} />
          <meshStandardMaterial color="#222228" roughness={0.6} />
        </mesh>

        {/* filamen */}
        {[-0.14, 0.14].map((x) => (
          <mesh key={x} position={[x, 0.0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 1, 8]} />
            <meshStandardMaterial color="#8a8a96" metalness={1} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 0.55, 0]}>
          <torusKnotGeometry args={[0.14, 0.02, 80, 8, 2, 3]} />
          <meshStandardMaterial color="#fff2c0" emissive="#ffb347" emissiveIntensity={nyala * 4} />
        </mesh>
      </group>
    </ThreeCanvas>
  );
};
