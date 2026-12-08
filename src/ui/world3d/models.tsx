'use no memo';
import React, { useRef } from 'react';
import type { Group, Mesh } from 'three';
import { useFrame } from './fiber';
import { P } from './palette';

/**
 * Original low-poly models for the 3D world, built from primitives in code
 * (docs/ART_BIBLE.md, 3D section): soft proportions, flat-shaded faces, the
 * warm palette. Each model is centred on its footprint and stands on y = 0.
 * No third-party mesh, texture or character is used (licence-free by
 * construction); the import pipeline for CC0 packs is described in
 * docs/WORLD_3D.md for when the network policy allows them.
 */

type M = { color: string; emissive?: string; emissiveIntensity?: number; opacity?: number };
export const Mat = ({ color, emissive, emissiveIntensity, opacity }: M) => (
  <meshStandardMaterial color={color} flatShading roughness={0.85} metalness={0} emissive={emissive ?? '#000000'} emissiveIntensity={emissiveIntensity ?? 0} transparent={opacity !== undefined} opacity={opacity ?? 1} />
);

const Box = ({ p, s, c, r }: { p: [number, number, number]; s: [number, number, number]; c: string; r?: [number, number, number] }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow>
    <boxGeometry args={s} />
    <Mat color={c} />
  </mesh>
);
/** A gabled roof: a triangular prism along x. */

function House({ wall = P.wall, roof = P.roof, w = 2.6, d = 2.4, night = 0 }: { wall?: string; roof?: string; w?: number; d?: number; night?: number }) {
  return (
    <group>
      <Box p={[0, 0.75, 0]} s={[w, 1.5, d]} c={wall} />
      <mesh position={[0, 1.5 + 0.55, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[(d / 2 + 0.2) * 1.15, (d / 2 + 0.2) * 1.15, w + 0.3, 3]} />
        <Mat color={roof} />
      </mesh>
      <Box p={[0, 0.45, d / 2 + 0.01]} s={[0.5, 0.9, 0.05]} c={P.woodDark} />
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[x, 0.95, d / 2 + 0.02]}>
          <boxGeometry args={[0.42, 0.42, 0.04]} />
          <Mat color={P.glass} emissive={P.glow} emissiveIntensity={night * 0.9} />
        </mesh>
      ))}
      <Box p={[w / 2 - 0.5, 2.25, -0.3]} s={[0.3, 0.7, 0.3]} c={P.stone} />
    </group>
  );
}

function Barn({ night = 0 }: { night?: number }) {
  return (
    <group>
      <Box p={[0, 0.9, 0]} s={[2.7, 1.8, 2.6]} c={P.barn} />
      <mesh position={[0, 1.8 + 0.6, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[1.62, 1.62, 2.9, 3]} />
        <Mat color={P.woodDark} />
      </mesh>
      <Box p={[0, 0.6, 1.31]} s={[1.1, 1.2, 0.05]} c={P.cream} />
      <Box p={[0, 0.6, 1.33]} s={[1.0, 0.08, 0.03]} c={P.barn} r={[0, 0, 0.83]} />
      <Box p={[0, 0.6, 1.33]} s={[1.0, 0.08, 0.03]} c={P.barn} r={[0, 0, -0.83]} />
      <mesh position={[0, 1.6, 1.32]}>
        <circleGeometry args={[0.18, 12]} />
        <Mat color={P.glass} emissive={P.glow} emissiveIntensity={night} />
      </mesh>
    </group>
  );
}

function Field() {
  const rows = [-0.6, -0.2, 0.2, 0.6];
  return (
    <group>
      <Box p={[0, 0.04, 0]} s={[1.9, 0.08, 1.9]} c={P.soil} />
      {rows.map((z) => (
        <group key={z}>
          {[-0.65, -0.32, 0, 0.32, 0.65].map((x) => (
            <mesh key={x} position={[x, 0.28, z]} castShadow>
              <coneGeometry args={[0.1, 0.45, 5]} />
              <Mat color={P.wheat} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Station({ night = 0 }: { night?: number }) {
  return (
    <group>
      <Box p={[0, 0.15, 0]} s={[2.8, 0.3, 1.8]} c={P.stone} />
      <Box p={[0, 0.85, -0.45]} s={[2.2, 1.1, 0.8]} c={P.wallWarm} />
      {[-1.2, 1.2].map((x) => (
        <Box key={x} p={[x, 1.05, 0.55]} s={[0.12, 1.5, 0.12]} c={P.woodDark} />
      ))}
      <Box p={[0, 1.85, 0.1]} s={[3.0, 0.15, 1.9]} c={P.roofBlue} />
      <mesh position={[0, 1.55, 0.86]}>
        <boxGeometry args={[0.9, 0.3, 0.05]} />
        <Mat color={P.cream} emissive={P.glow} emissiveIntensity={night * 0.6} />
      </mesh>
      <mesh position={[0.95, 1.4, 0.86]}>
        <cylinderGeometry args={[0.16, 0.16, 0.05, 16]} />
        <Mat color={P.white} />
      </mesh>
    </group>
  );
}

function Market() {
  return (
    <group>
      <Box p={[0, 0.45, 0]} s={[1.7, 0.9, 0.9]} c={P.wood} />
      {[-0.8, 0.8].map((x) => (
        <Box key={x} p={[x, 1.1, -0.35]} s={[0.08, 1.4, 0.08]} c={P.woodDark} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} p={[-0.64 + i * 0.43, 1.85, 0.05]} s={[0.43, 0.08, 1.3]} c={i % 2 ? P.white : P.roof} r={[0.25, 0, 0]} />
      ))}
      {[-0.5, -0.2, 0.15, 0.45].map((x, i) => (
        <mesh key={x} position={[x, 0.98, 0.15]} castShadow>
          <sphereGeometry args={[0.12, 8, 6]} />
          <Mat color={i % 2 ? P.apple : P.wheat} />
        </mesh>
      ))}
    </group>
  );
}

function Well() {
  return (
    <group>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.45, 0.6, 10]} />
        <Mat color={P.stone} />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.33, 0.33, 0.05, 10]} />
        <Mat color={P.water} />
      </mesh>
      {[-0.38, 0.38].map((x) => (
        <Box key={x} p={[x, 0.9, 0]} s={[0.07, 0.8, 0.07]} c={P.woodDark} />
      ))}
      <mesh position={[0, 1.35, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.45, 0.45, 0.95, 3]} />
        <Mat color={P.roof} />
      </mesh>
    </group>
  );
}

const Fence = () => (
  <group>
    {[-0.4, 0.4].map((x) => (
      <Box key={x} p={[x, 0.3, 0]} s={[0.1, 0.6, 0.1]} c={P.wood} />
    ))}
    <Box p={[0, 0.42, 0]} s={[1, 0.08, 0.06]} c={P.wood} />
    <Box p={[0, 0.22, 0]} s={[1, 0.08, 0.06]} c={P.wood} />
  </group>
);
const Bench = () => (
  <group>
    <Box p={[0, 0.3, 0]} s={[0.9, 0.08, 0.35]} c={P.wood} />
    <Box p={[0, 0.5, -0.16]} s={[0.9, 0.3, 0.06]} c={P.wood} />
    {[-0.38, 0.38].map((x) => (
      <Box key={x} p={[x, 0.15, 0]} s={[0.08, 0.3, 0.3]} c={P.woodDark} />
    ))}
  </group>
);
const Lamp = ({ night = 0 }: { night?: number }) => (
  <group>
    <Box p={[0, 0.7, 0]} s={[0.08, 1.4, 0.08]} c={P.ink} />
    <mesh position={[0, 1.5, 0]}>
      <sphereGeometry args={[0.16, 10, 8]} />
      <Mat color={P.cream} emissive={P.glow} emissiveIntensity={0.2 + night * 1.6} />
    </mesh>
  </group>
);
const Path = () => <Box p={[0, 0.03, 0]} s={[0.95, 0.06, 0.95]} c={P.plaza} />;
const Crate = () => (
  <group>
    <Box p={[0, 0.25, 0]} s={[0.6, 0.5, 0.6]} c={P.wood} />
    <Box p={[0, 0.25, 0.31]} s={[0.62, 0.08, 0.02]} c={P.woodDark} />
  </group>
);

function Windmill() {
  const blades = useRef<Group>(null);
  useFrame((_, dt) => {
    if (blades.current) blades.current.rotation.z += dt * 0.8;
  });
  return (
    <group>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.75, 2.4, 8]} />
        <Mat color={P.wall} />
      </mesh>
      <mesh position={[0, 2.65, 0]} castShadow>
        <coneGeometry args={[0.62, 0.6, 8]} />
        <Mat color={P.roof} />
      </mesh>
      <group ref={blades} position={[0, 2.2, 0.65]}>
        {[0, 1, 2, 3].map((i) => (
          <Box key={i} p={[0, 0.7, 0]} s={[0.22, 1.4, 0.03]} c={P.cream} r={[0, 0, 0]} />
        )).map((b, i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
            {b}
          </group>
        ))}
      </group>
    </group>
  );
}

const Lighthouse = ({ night = 0 }: { night?: number }) => (
  <group>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, 0.5 + i, 0]} castShadow>
        <cylinderGeometry args={[0.55 - i * 0.08, 0.62 - i * 0.08, 1, 10]} />
        <Mat color={i % 2 ? P.roof : P.white} />
      </mesh>
    ))}
    <mesh position={[0, 3.25, 0]}>
      <cylinderGeometry args={[0.35, 0.35, 0.5, 10]} />
      <Mat color={P.glass} emissive={P.glow} emissiveIntensity={0.3 + night * 2} />
    </mesh>
    <mesh position={[0, 3.7, 0]}>
      <coneGeometry args={[0.45, 0.45, 10]} />
      <Mat color={P.roof} />
    </mesh>
  </group>
);

const Bridge = () => (
  <group>
    <Box p={[0, 0.15, 0]} s={[1, 0.12, 3.1]} c={P.wood} />
    {[-0.48, 0.48].map((x) => (
      <Box key={x} p={[x, 0.45, 0]} s={[0.06, 0.06, 3.1]} c={P.woodDark} />
    ))}
    {[-1.4, 0, 1.4].map((z) =>
      [-0.48, 0.48].map((x) => <Box key={`${x}${z}`} p={[x, 0.3, z]} s={[0.07, 0.35, 0.07]} c={P.woodDark} />),
    )}
  </group>
);

function Fountain() {
  const jet = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (jet.current) jet.current.scale.y = 1 + Math.sin(clock.elapsedTime * 4) * 0.15;
  });
  return (
    <group>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.9, 0.95, 0.4, 14]} />
        <Mat color={P.stone} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.78, 0.78, 0.05, 14]} />
        <Mat color={P.water} />
      </mesh>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.12, 0.18, 0.6, 8]} />
        <Mat color={P.stone} />
      </mesh>
      <mesh ref={jet} position={[0, 1.15, 0]}>
        <coneGeometry args={[0.18, 0.4, 8]} />
        <Mat color={P.water} opacity={0.75} />
      </mesh>
    </group>
  );
}

const Swing = () => (
  <group>
    {[-0.45, 0.45].map((x) => (
      <Box key={x} p={[x, 0.6, 0]} s={[0.07, 1.2, 0.07]} c={P.wood} />
    ))}
    <Box p={[0, 1.2, 0]} s={[1, 0.08, 0.08]} c={P.woodDark} />
    {[-0.15, 0.15].map((x) => (
      <Box key={x} p={[x, 0.85, 0]} s={[0.02, 0.7, 0.02]} c={P.ink} />
    ))}
    <Box p={[0, 0.5, 0]} s={[0.4, 0.05, 0.2]} c={P.roof} />
  </group>
);
const Tower = () => (
  <group>
    <mesh position={[0, 0.9, 0]} castShadow>
      <cylinderGeometry args={[0.4, 0.45, 1.8, 8]} />
      <Mat color={P.stone} />
    </mesh>
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <Box key={i} p={[Math.cos((i / 6) * Math.PI * 2) * 0.38, 1.9, Math.sin((i / 6) * Math.PI * 2) * 0.38]} s={[0.16, 0.2, 0.16]} c={P.stone} />
    ))}
    <Box p={[0, 2.25, 0]} s={[0.03, 0.6, 0.03]} c={P.ink} />
    <Box p={[0.15, 2.45, 0]} s={[0.3, 0.18, 0.02]} c={P.roofBlue} />
  </group>
);
const Rocket = () => (
  <group>
    <mesh position={[0, 1, 0]} castShadow>
      <cylinderGeometry args={[0.3, 0.35, 1.4, 10]} />
      <Mat color={P.white} />
    </mesh>
    <mesh position={[0, 1.95, 0]}>
      <coneGeometry args={[0.3, 0.5, 10]} />
      <Mat color={P.roof} />
    </mesh>
    <mesh position={[0, 1.2, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.1, 0.1, 0.03, 12]} />
      <Mat color={P.glass} />
    </mesh>
    {[0, 1, 2].map((i) => (
      <Box key={i} p={[Math.cos((i / 3) * Math.PI * 2) * 0.35, 0.35, Math.sin((i / 3) * Math.PI * 2) * 0.35]} s={[0.1, 0.5, 0.25]} c={P.roofBlue} r={[0, -(i / 3) * Math.PI * 2, 0]} />
    ))}
  </group>
);
const Sign = () => (
  <group>
    <Box p={[0, 0.4, 0]} s={[0.08, 0.8, 0.08]} c={P.woodDark} />
    <Box p={[0, 0.8, 0.05]} s={[0.8, 0.4, 0.06]} c={P.wood} />
  </group>
);
const Table = () => (
  <group>
    <mesh position={[0, 0.5, 0]} castShadow>
      <cylinderGeometry args={[0.38, 0.38, 0.06, 12]} />
      <Mat color={P.cream} />
    </mesh>
    <Box p={[0, 0.25, 0]} s={[0.07, 0.5, 0.07]} c={P.woodDark} />
    {[0, 1, 2, 3].map((i) => (
      <Box key={i} p={[Math.cos((i * Math.PI) / 2) * 0.55, 0.22, Math.sin((i * Math.PI) / 2) * 0.55]} s={[0.22, 0.05, 0.22]} c={P.wood} />
    ))}
  </group>
);

// ── Nature (single models; props are drawn instanced in Props.tsx) ─────────
export const Tree = ({ apples = false }: { apples?: boolean }) => (
  <group>
    <Box p={[0, 0.45, 0]} s={[0.18, 0.9, 0.18]} c={P.trunk} />
    <mesh position={[0, 1.25, 0]} castShadow>
      <icosahedronGeometry args={[0.6, 0]} />
      <Mat color={P.leaf} />
    </mesh>
    {apples &&
      [0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.3) * 0.5, 1.15 + (i % 2) * 0.25, Math.sin(i * 1.3) * 0.5]}>
          <sphereGeometry args={[0.09, 6, 5]} />
          <Mat color={P.apple} />
        </mesh>
      ))}
  </group>
);
const Flower = () => (
  <group>
    <Box p={[0, 0.15, 0]} s={[0.04, 0.3, 0.04]} c={P.leaf} />
    <mesh position={[0, 0.33, 0]}>
      <icosahedronGeometry args={[0.1, 0]} />
      <Mat color={P.roof} />
    </mesh>
  </group>
);

// ── Animals and people ──────────────────────────────────────────────────
export function Cow() {
  return (
    <group>
      <Box p={[0, 0.5, 0]} s={[0.45, 0.4, 0.8]} c={P.white} />
      <Box p={[0.12, 0.62, 0.1]} s={[0.2, 0.18, 0.3]} c={P.ink} />
      <Box p={[0, 0.65, 0.5]} s={[0.3, 0.3, 0.3]} c={P.white} />
      <Box p={[0, 0.58, 0.67]} s={[0.24, 0.14, 0.06]} c={'#F2B8B0'} />
      {[[-0.15, -0.28], [0.15, -0.28], [-0.15, 0.28], [0.15, 0.28]].map(([x, z]) => (
        <Box key={`${x}${z}`} p={[x!, 0.15, z!]} s={[0.1, 0.3, 0.1]} c={P.ink} />
      ))}
    </group>
  );
}
export function Sheep() {
  return (
    <group>
      <mesh position={[0, 0.45, 0]} castShadow>
        <icosahedronGeometry args={[0.32, 1]} />
        <Mat color={P.cream} />
      </mesh>
      <Box p={[0, 0.52, 0.32]} s={[0.18, 0.2, 0.2]} c={P.ink} />
      {[[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]].map(([x, z]) => (
        <Box key={`${x}${z}`} p={[x!, 0.12, z!]} s={[0.07, 0.24, 0.07]} c={P.ink} />
      ))}
    </group>
  );
}
export function Hen() {
  return (
    <group>
      <mesh position={[0, 0.22, 0]} castShadow>
        <sphereGeometry args={[0.16, 8, 6]} />
        <Mat color={P.white} />
      </mesh>
      <mesh position={[0, 0.4, 0.1]}>
        <sphereGeometry args={[0.09, 8, 6]} />
        <Mat color={P.white} />
      </mesh>
      <Box p={[0, 0.5, 0.1]} s={[0.03, 0.06, 0.08]} c={P.roof} />
      <mesh position={[0, 0.4, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.03, 0.07, 4]} />
        <Mat color={P.gold} />
      </mesh>
    </group>
  );
}
export function Dino() {
  return (
    <group>
      <mesh position={[0, 0.55, 0]} castShadow>
        <sphereGeometry args={[0.35, 10, 8]} />
        <Mat color={'#6CB86A'} />
      </mesh>
      <mesh position={[0, 1.0, 0.35]} rotation={[0.5, 0, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 0.7, 8]} />
        <Mat color={'#6CB86A'} />
      </mesh>
      <mesh position={[0, 1.35, 0.5]} castShadow>
        <sphereGeometry args={[0.16, 8, 6]} />
        <Mat color={'#6CB86A'} />
      </mesh>
      <mesh position={[0, 0.5, -0.5]} rotation={[-1.1, 0, 0]}>
        <coneGeometry args={[0.15, 0.7, 6]} />
        <Mat color={'#6CB86A'} />
      </mesh>
      {[-0.18, 0.18].map((x) => (
        <Box key={x} p={[x, 0.15, 0]} s={[0.13, 0.3, 0.13]} c={'#4E9A52'} />
      ))}
    </group>
  );
}

/** A villager: a round body and head, eyes, and a hint of species (ears, spikes, antenna). */
export function Villager({ colour, species, walking, t }: { colour: string; species: string; walking: boolean; t: number }) {
  const bob = walking ? Math.abs(Math.sin(t / 140)) * 0.06 : Math.sin(t / 700) * 0.015;
  const swing = walking ? Math.sin(t / 140) * 0.5 : 0;
  return (
    <group position={[0, bob, 0]}>
      {[-0.1, 0.1].map((x, i) => (
        <mesh key={x} position={[x, 0.12, 0]} rotation={[i ? swing : -swing, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.24, 6]} />
          <Mat color={P.ink} />
        </mesh>
      ))}
      <mesh position={[0, 0.45, 0]} castShadow>
        <capsuleGeometry args={[0.2, 0.25, 4, 10]} />
        <Mat color={colour} />
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <sphereGeometry args={[0.22, 12, 10]} />
        <Mat color={species === 'robot' ? P.metal : colour} />
      </mesh>
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} position={[x, 0.9, 0.19]}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <Mat color={P.ink} />
        </mesh>
      ))}
      <mesh position={[0, 0.82, 0.21]}>
        <sphereGeometry args={[0.035, 8, 6]} />
        <Mat color={species === 'frog' ? '#E98B8B' : P.ink} />
      </mesh>
      {species === 'hedgehog' &&
        [0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.cos(i * 0.6 + 1.9) * 0.18, 0.95 + (i % 2) * 0.06, -0.14]} rotation={[-0.9, 0, 0]}>
            <coneGeometry args={[0.05, 0.18, 4]} />
            <Mat color={P.woodDark} />
          </mesh>
        ))}
      {(species === 'badger' || species === 'mole') && [-0.15, 0.15].map((x) => (
        <mesh key={x} position={[x, 1.05, 0]}>
          <sphereGeometry args={[0.06, 6, 5]} />
          <Mat color={colour} />
        </mesh>
      ))}
      {species === 'badger' && <Box p={[0, 0.95, 0.12]} s={[0.07, 0.18, 0.16]} c={P.white} />}
      {species === 'frog' && [-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 1.03, 0.08]}>
          <sphereGeometry args={[0.07, 8, 6]} />
          <Mat color={colour} />
        </mesh>
      ))}
      {species === 'robot' && <Box p={[0, 1.15, 0]} s={[0.03, 0.16, 0.03]} c={P.gold} />}
      {species === 'mole' && <Box p={[0, 0.85, 0.22]} s={[0.12, 0.05, 0.02]} c={P.gold} />}
    </group>
  );
}

/** The locomotive and its wagons are drawn by Train.tsx; these are the pieces. */
export const Engine = () => (
  <group>
    <Box p={[0, 0.35, 0]} s={[0.7, 0.4, 1.3]} c={P.roof} />
    <mesh position={[0, 0.7, 0.2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.3, 0.3, 0.8, 12]} />
      <Mat color={P.roof} />
    </mesh>
    <Box p={[0, 0.85, -0.4]} s={[0.66, 0.6, 0.5]} c={P.roofBlue} />
    <mesh position={[0, 1.1, 0.5]} castShadow>
      <cylinderGeometry args={[0.09, 0.12, 0.35, 8]} />
      <Mat color={P.ink} />
    </mesh>
    {[-0.4, 0.4].map((z) =>
      [-0.36, 0.36].map((x) => (
        <mesh key={`${x}${z}`} position={[x, 0.18, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 0.06, 10]} />
          <Mat color={P.ink} />
        </mesh>
      )),
    )}
  </group>
);
export const Wagon = ({ load = 0 }: { load?: number }) => (
  <group>
    <Box p={[0, 0.35, 0]} s={[0.66, 0.35, 1.1]} c={P.wood} />
    {[-0.35, 0.35].map((z) =>
      [-0.34, 0.34].map((x) => (
        <mesh key={`${x}${z}`} position={[x, 0.16, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 0.06, 10]} />
          <Mat color={P.ink} />
        </mesh>
      )),
    )}
    {Array.from({ length: Math.min(10, load) }, (_, i) => (
      <mesh key={i} position={[(i % 2 ? 0.14 : -0.14), 0.6 + Math.floor(i / 6) * 0.15, -0.4 + (Math.floor(i / 2) % 3) * 0.4]}>
        <sphereGeometry args={[0.11, 8, 6]} />
        <Mat color={P.apple} />
      </mesh>
    ))}
  </group>
);

/** One model by id, for buildings and the child's placed things. */
export function Model({ id, night = 0 }: { id: string; night?: number }) {
  switch (id) {
    case 'house':
      return <House night={night} />;
    case 'barn':
      return <Barn night={night} />;
    case 'field':
      return <Field />;
    case 'station':
      return <Station night={night} />;
    case 'market':
      return <Market />;
    case 'well':
      return <Well />;
    case 'fence':
      return <Fence />;
    case 'bench':
      return <Bench />;
    case 'lamp':
      return <Lamp night={night} />;
    case 'path':
      return <Path />;
    case 'crate':
      return <Crate />;
    case 'windmill':
      return <Windmill />;
    case 'lighthouse':
      return <Lighthouse night={night} />;
    case 'bridge':
      return <Bridge />;
    case 'fountain':
      return <Fountain />;
    case 'swing':
      return <Swing />;
    case 'tower':
      return <Tower />;
    case 'rocket':
      return <Rocket />;
    case 'sign':
      return <Sign />;
    case 'table':
      return <Table />;
    case 'tree':
    case 'pine':
      return <Tree />;
    case 'apple-tree':
      return <Tree apples />;
    case 'flower':
      return <Flower />;
    case 'cow':
      return <Cow />;
    case 'sheep':
      return <Sheep />;
    case 'hen':
      return <Hen />;
    case 'dino':
      return <Dino />;
    case 'wagon':
      return <Wagon />;
    default:
      return <Crate />;
  }
}
export const LibraryHouse = ({ night = 0 }: { night?: number }) => <House wall={P.wallWarm} roof={P.roofGreen} night={night} />;
export const WorkshopBarn = ({ night = 0 }: { night?: number }) => (
  <group>
    <House wall={P.wood} roof={P.roofBlue} w={2.6} d={2.6} night={night} />
  </group>
);
