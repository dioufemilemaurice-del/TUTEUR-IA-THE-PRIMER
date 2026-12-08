'use no memo';
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, Color, Fog, Object3D, Vector3, type DirectionalLight, type Group, type InstancedMesh, type PerspectiveCamera } from 'three';
import {
  CHUNK, footprint, generator, groundAt, hash3, loopPoint, makeChunk, npcPose, NPCS, animalPose, objectDef, PLAZA, doorOf, sunHeight, trainPose, VILLAGE,
  type Chunk, type Opportunity, type Prop, type Project3D, type World3DState,
} from '@/core/world3d';
import { useFrame, useThree, type ThreeEvent } from './fiber';
import { Engine, LibraryHouse, Mat, Model, Villager, Wagon, WorkshopBarn } from './models';
import { BIOME_COLOR, P } from './palette';

/**
 * The 3D world scene (react-three-fiber). It draws only the chunks around the
 * camera's focus (streaming), natural props as instanced meshes (one draw
 * call per kind), the village, the child's builds, the living characters and
 * the train. Everything it shows is computed from the saved world and the
 * clock by `src/core/world3d`; the scene never changes the world itself: taps
 * are reported to the screen through `onTap*` callbacks.
 */

export interface CameraState {
  x: number;
  z: number;
  /** Distance from the focus. */
  dist: number;
  /** Rotation around the focus. */
  yaw: number;
}

export const VIEW_RADIUS = 2; // chunks around the focus (5×5 = 80×80 tiles)

const tmp = new Object3D();
const col = new Color();

function tileColour(seed: number, gen: number, x: number, z: number, biome: string): Color {
  if (biome === 'village') {
    // Plaza and the paths from each door to it.
    if (Math.hypot(x + 0.5 - PLAZA.x, z + 0.5 - PLAZA.z) < 3.2) return col.set(P.plaza);
    for (const l of VILLAGE) {
      const d = doorOf(l);
      const vx = PLAZA.x - d.x;
      const vz = PLAZA.z - d.z;
      const len2 = vx * vx + vz * vz;
      const t = Math.max(0, Math.min(1, ((x + 0.5 - d.x) * vx + (z + 0.5 - d.z) * vz) / len2));
      if (Math.hypot(d.x + vx * t - x - 0.5, d.z + vz * t - z - 0.5) < 0.55) return col.set(P.plaza);
    }
  }
  col.set(BIOME_COLOR[biome] ?? P.grass);
  const v = hash3(x, z, seed + 3) * 0.03 - 0.015;
  const h = generator(seed, gen).height(x + 0.5, z + 0.5);
  if (biome === 'hills' && h > 7.5) col.set(P.rockTop);
  return col.offsetHSL(0, 0, v);
}

/** A chunk of ground: flat-shaded triangles, coloured per tile. */
function TerrainChunk({ chunk, seed, gen, onTap }: { chunk: Chunk; seed: number; gen: number; onTap: (x: number, z: number, e: ThreeEvent<MouseEvent>) => void }) {
  const geom = useMemo(() => {
    const n = CHUNK;
    const pos = new Float32Array(n * n * 6 * 3);
    const cols = new Float32Array(n * n * 6 * 3);
    let k = 0;
    const H = (i: number, j: number) => chunk.heights[j * (n + 1) + i]!;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = chunk.cx * n + i;
        const z = chunk.cz * n + j;
        const c = tileColour(seed, gen, x, z, chunk.biomes[j * n + i]!);
        const quad: [number, number][] = (i + j) % 2 ? [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]];
        for (const [di, dj] of quad) {
          pos[k] = x + di;
          pos[k + 1] = H(i + di, j + dj);
          pos[k + 2] = z + dj;
          cols[k] = c.r;
          cols[k + 1] = c.g;
          cols[k + 2] = c.b;
          k += 3;
        }
      }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('color', new BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, [chunk, seed, gen]);
  return (
    <mesh geometry={geom} receiveShadow onClick={(e) => (e.stopPropagation(), onTap(e.point.x, e.point.z, e))}>
      <meshStandardMaterial vertexColors flatShading roughness={0.95} />
    </mesh>
  );
}

/** One instanced draw per part of a prop kind (trunks, crowns, apples, rocks…). */
function Instanced({ items, geometry, color, colors, place, onTap, shadow = true }: {
  items: Prop[];
  geometry: React.ReactNode;
  color: string;
  colors?: (p: Prop) => string;
  place: (p: Prop, m: Object3D, ground: number) => void;
  onTap?: (p: Prop) => void;
  shadow?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  const seedRef = useRef(0);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((p, i) => {
      tmp.position.set(p.x, 0, p.z);
      tmp.rotation.set(0, p.v * 6.28, 0);
      tmp.scale.set(1, 1, 1);
      place(p, tmp, (p as Prop & { ground?: number }).ground ?? 0);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
      if (colors) mesh.setColorAt(i, col.set(colors(p)));
    });
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    seedRef.current++;
  }, [items, place, colors]);
  if (!items.length) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, items.length]}
      castShadow={shadow}
      receiveShadow
      onClick={onTap ? (e: ThreeEvent<MouseEvent>) => (e.stopPropagation(), e.instanceId !== undefined && items[e.instanceId] && onTap(items[e.instanceId]!)) : undefined}
    >
      {geometry}
      <meshStandardMaterial color={color} flatShading roughness={0.85} />
    </instancedMesh>
  );
}


const FLOWER_COLOURS = ['#E8524A', '#F2B43C', '#F07FB3', '#FFFFFF', '#8E7CE0'];

function Props({ props, onTap }: { props: Prop[]; onTap: (p: Prop) => void }) {
  const by = useMemo(() => {
    const m: Record<string, Prop[]> = {};
    for (const p of props) (m[p.kind] ??= []).push(p);
    return m;
  }, [props]);
  const s = (p: Prop) => 0.8 + p.v * 0.5;
  const trunk = useMemo(() => (p: Prop, o: Object3D, g: number) => (o.position.y = g + 0.45 * s(p), o.scale.set(s(p), s(p), s(p))), []);
  const crown = useMemo(() => (p: Prop, o: Object3D, g: number) => (o.position.y = g + 1.25 * s(p), o.scale.set(s(p), s(p) * 1.05, s(p))), []);
  const pineLow = useMemo(() => (p: Prop, o: Object3D, g: number) => (o.position.y = g + 1.1 * s(p), o.scale.set(s(p), s(p), s(p))), []);
  const pineHigh = useMemo(() => (p: Prop, o: Object3D, g: number) => (o.position.y = g + 1.75 * s(p), o.scale.set(s(p) * 0.75, s(p) * 0.8, s(p) * 0.75)), []);
  const rock = useMemo(() => (p: Prop, o: Object3D, g: number) => (o.position.y = g + 0.15, o.scale.set(0.6 + p.v, 0.5 + p.v * 0.4, 0.7 + p.v * 0.5)), []);
  const bush = useMemo(() => (p: Prop, o: Object3D, g: number) => (o.position.y = g + 0.25, o.scale.set(0.9 + p.v * 0.4, 0.7, 0.9 + p.v * 0.4)), []);
  const stem = useMemo(() => (_: Prop, o: Object3D, g: number) => (o.position.y = g + 0.15), []);
  const petal = useMemo(() => (_: Prop, o: Object3D, g: number) => (o.position.y = g + 0.33), []);
  const reed = useMemo(() => (p: Prop, o: Object3D, g: number) => (o.position.y = g + 0.3, o.scale.set(1, 0.7 + p.v * 0.6, 1)), []);
  const flowerColour = useMemo(() => (p: Prop) => FLOWER_COLOURS[Math.floor(p.v * FLOWER_COLOURS.length)]!, []);
  const apples = useMemo(() => {
    const out: Prop[] = [];
    for (const p of by['apple-tree'] ?? []) for (let i = 0; i < 5; i++) out.push({ ...p, key: `${p.key}#${i}`, x: p.x + Math.cos(i * 1.3 + p.v * 3) * 0.5 * s(p), z: p.z + Math.sin(i * 1.3 + p.v * 3) * 0.5 * s(p), v: i });
    return out;
  }, [by]);
  const apple = useMemo(() => (p: Prop, o: Object3D, g: number) => (o.position.y = g + 1.15 + (p.v % 2) * 0.25), []);
  const treeLike = [...(by.tree ?? []), ...(by['apple-tree'] ?? [])];
  const appleTap = (p: Prop) => onTap({ ...p, key: p.key.split('#')[0]! });
  return (
    <group>
      <Instanced items={[...treeLike, ...(by.pine ?? [])]} geometry={<boxGeometry args={[0.18, 0.9, 0.18]} />} color={P.trunk} place={trunk} onTap={onTap} />
      <Instanced items={treeLike} geometry={<icosahedronGeometry args={[0.6, 0]} />} color={P.leaf} place={crown} onTap={onTap} />
      <Instanced items={by.pine ?? []} geometry={<coneGeometry args={[0.7, 1.2, 7]} />} color={P.pine} place={pineLow} onTap={onTap} />
      <Instanced items={by.pine ?? []} geometry={<coneGeometry args={[0.7, 1.2, 7]} />} color={P.pine} place={pineHigh} onTap={onTap} />
      <Instanced items={apples} geometry={<sphereGeometry args={[0.09, 6, 5]} />} color={P.apple} place={apple} onTap={appleTap} shadow={false} />
      <Instanced items={by.rock ?? []} geometry={<dodecahedronGeometry args={[0.4, 0]} />} color={P.rock} place={rock} onTap={onTap} />
      <Instanced items={by.bush ?? []} geometry={<icosahedronGeometry args={[0.4, 0]} />} color={P.leafLight} place={bush} />
      <Instanced items={by.flower ?? []} geometry={<boxGeometry args={[0.04, 0.3, 0.04]} />} color={P.leaf} place={stem} onTap={onTap} shadow={false} />
      <Instanced items={by.flower ?? []} geometry={<icosahedronGeometry args={[0.11, 0]} />} color={P.white} colors={flowerColour} place={petal} onTap={onTap} shadow={false} />
      <Instanced items={by.reed ?? []} geometry={<cylinderGeometry args={[0.03, 0.04, 0.6, 4]} />} color={P.grassDeep} place={reed} shadow={false} />
    </group>
  );
}

/** Rails and sleepers along the loop. */
function Track({ seed, gen }: { seed: number; gen: number }) {
  const sleepers = useRef<InstancedMesh>(null);
  const N = 140;
  const rails = useMemo(() => {
    const out: { p: [number, number, number]; r: number; len: number }[] = [];
    for (let i = 0; i < N; i++) {
      const a = loopPoint(i / N);
      const b = loopPoint((i + 1) / N);
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      out.push({ p: [(a.x + b.x) / 2, groundAt(seed, (a.x + b.x) / 2, (a.z + b.z) / 2, gen), (a.z + b.z) / 2], r: Math.atan2(b.x - a.x, b.z - a.z), len });
    }
    return out;
  }, [seed, gen]);
  useLayoutEffect(() => {
    const m = sleepers.current;
    if (!m) return;
    rails.forEach((r, i) => {
      tmp.position.set(r.p[0], r.p[1] + 0.04, r.p[2]);
      tmp.rotation.set(0, r.r, 0);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [rails]);
  return (
    <group>
      <instancedMesh ref={sleepers} args={[undefined, undefined, rails.length]} receiveShadow>
        <boxGeometry args={[0.95, 0.06, 0.22]} />
        <meshStandardMaterial color={P.rail} flatShading />
      </instancedMesh>
      {rails.map((r, i) =>
        [-0.3, 0.3].map((off) => (
          <mesh key={`${i}${off}`} position={[r.p[0] + Math.cos(r.r) * off, r.p[1] + 0.1, r.p[2] - Math.sin(r.r) * off]} rotation={[0, r.r, 0]}>
            <boxGeometry args={[0.06, 0.06, r.len + 0.02]} />
            <meshStandardMaterial color={P.metal} flatShading metalness={0.3} />
          </mesh>
        )),
      )}
    </group>
  );
}

function groundFor(w: World3DState, def: string, x: number, z: number, rot: number) {
  const [wd, dp] = footprint(objectDef(def)!, rot);
  let h = 0;
  let n = 0;
  for (const [i, j] of [[0, 0], [wd, 0], [0, dp], [wd, dp], [wd / 2, dp / 2]]) {
    h += groundAt(w.seed, x + i!, z + j!, w.gen);
    n++;
  }
  return { cx: x + wd / 2, cz: z + dp / 2, y: Math.max(0.02, h / n) };
}

function Placed({ id, def, x, z, rot, w, night, onTap, ghost, wobble }: { id: string; def: string; x: number; z: number; rot: number; w: World3DState; night: number; onTap?: (id: string) => void; ghost?: boolean; wobble?: boolean }) {
  const g = groundFor(w, def, x, z, rot);
  const ref = useRef<Group>(null);
  const born = useRef(Date.now());
  useFrame(() => {
    if (!ref.current) return;
    // A small "pop" when something is built (scale from 0.6, never from 0), and ghosts breathe.
    const age = (Date.now() - born.current) / 260;
    const s = ghost ? 1 + Math.sin(Date.now() / 300) * 0.03 : age < 1 ? 0.6 + 0.4 * (1 - (1 - age) * (1 - age)) * (age < 1 ? 1 : 1) + Math.sin(age * Math.PI) * 0.08 : 1;
    ref.current.scale.setScalar(s);
    if (wobble) ref.current.position.y = g.y + Math.abs(Math.sin(Date.now() / 220)) * 0.08;
  });
  const body = id === 'landmark:library' ? <LibraryHouse night={night} /> : id === 'landmark:workshop' ? <WorkshopBarn night={night} /> : <Model id={def} night={night} />;
  return (
    <group ref={ref} position={[g.cx, g.y, g.cz]} rotation={[0, (rot * Math.PI) / 2, 0]} onClick={onTap ? (e: ThreeEvent<MouseEvent>) => (e.stopPropagation(), onTap(id)) : undefined}>
      {ghost ? (
        <group>
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[footprint(objectDef(def)!, 0)[0] - 0.05, 0.05, footprint(objectDef(def)!, 0)[1] - 0.05]} />
            <Mat color={P.gold} opacity={0.6} />
          </mesh>
          <group scale={0.98}>{body}</group>
        </group>
      ) : (
        body
      )}
    </group>
  );
}

/** The marker over a place where someone could use the child's help. */
function Marker({ x, z, y, onTap }: { x: number; z: number; y: number; onTap: () => void }) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    if (ref.current) {
      ref.current.position.y = y + 3.2 + Math.sin(Date.now() / 350) * 0.15;
      ref.current.rotation.y += 0.02;
    }
  });
  return (
    <group ref={ref} position={[x, y + 3.2, z]} onClick={(e: ThreeEvent<MouseEvent>) => (e.stopPropagation(), onTap())}>
      <mesh>
        <sphereGeometry args={[0.38, 14, 12]} />
        <Mat color={P.gold} emissive={P.gold} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0.08, 0.37]}>
        <boxGeometry args={[0.1, 0.32, 0.05]} />
        <Mat color={P.white} />
      </mesh>
      <mesh position={[0, -0.2, 0.37]}>
        <boxGeometry args={[0.1, 0.1, 0.05]} />
        <Mat color={P.white} />
      </mesh>
    </group>
  );
}

function Living({ w, onNpc, load }: { w: World3DState; onNpc: (id: string) => void; load: number }) {
  const npcRefs = useRef<(Group | null)[]>([]);
  const carRefs = useRef<(Group | null)[]>([]);
  const animalRefs = useRef<(Group | null)[]>([]);
  const [, force] = React.useReducer((x: number) => x + 1, 0);
  const walkingRef = useRef<boolean[]>([]);
  const animals = useMemo(() => [...VILLAGE.filter((l) => objectDef(l.def)?.props?.animal).map((l) => ({ id: l.id, def: l.def, x: l.x, z: l.z })), ...w.placed.filter((p) => objectDef(p.def)?.props?.animal)], [w.placed]);
  useFrame(() => {
    const t = Date.now();
    NPCS.forEach((n, i) => {
      const g = npcRefs.current[i];
      if (!g) return;
      const p = npcPose(n, t);
      g.position.set(p.x, groundAt(w.seed, p.x, p.z, w.gen), p.z);
      g.rotation.y = p.heading;
      if (walkingRef.current[i] !== p.walking) {
        walkingRef.current[i] = p.walking;
      }
    });
    const tp = trainPose(w, t);
    tp.cars.forEach((c, i) => {
      const g = carRefs.current[i];
      if (!g) return;
      g.position.set(c.x, groundAt(w.seed, c.x, c.z, w.gen) + 0.1, c.z);
      g.rotation.y = c.heading;
    });
    animals.forEach((a, i) => {
      const g = animalRefs.current[i];
      if (!g) return;
      const p = animalPose(a.id, a.x, a.z, t);
      g.position.set(p.x, groundAt(w.seed, p.x, p.z, w.gen), p.z);
      g.rotation.y = p.heading;
    });
  });
  // Re-render a few times a second so legs swing (cheap: 5 villagers).
  React.useEffect(() => {
    const id = setInterval(force, 120);
    return () => clearInterval(id);
  }, []);
  const t = Date.now();
  return (
    <group>
      {NPCS.map((n, i) => (
        <group key={n.id} ref={(g) => void (npcRefs.current[i] = g)} onClick={(e: ThreeEvent<MouseEvent>) => (e.stopPropagation(), onNpc(n.id))}>
          <Villager colour={n.colour} species={n.species} walking={npcPose(n, t).walking} t={t} />
        </group>
      ))}
      {Array.from({ length: w.wagons + 1 }, (_, i) => (
        <group key={i} ref={(g) => void (carRefs.current[i] = g)}>
          {i === 0 ? <Engine /> : <Wagon load={i === 1 ? load : 0} />}
        </group>
      ))}
      {animals.map((a, i) => (
        <group key={a.id} ref={(g) => void (animalRefs.current[i] = g)}>
          <Model id={a.def} />
        </group>
      ))}
    </group>
  );
}

function CameraRig({ cam, sunRef }: { cam: React.MutableRefObject<CameraState>; sunRef: React.MutableRefObject<DirectionalLight | null> }) {
  const { camera, scene } = useThree();
  const cur = useRef({ ...cam.current });
  const target = useMemo(() => new Vector3(), []);
  useFrame((_, dt) => {
    const c = cam.current;
    const k = Math.min(1, dt * 6);
    // Ease toward the wanted view (smooth, no jumps).
    cur.current.x += (c.x - cur.current.x) * k;
    cur.current.z += (c.z - cur.current.z) * k;
    cur.current.dist += (c.dist - cur.current.dist) * k;
    cur.current.yaw += (c.yaw - cur.current.yaw) * k;
    const { x, z, dist, yaw } = cur.current;
    const y0 = 1.6;
    target.set(x, y0, z);
    const pitch = 0.95;
    camera.position.set(x + Math.sin(yaw) * Math.cos(pitch) * dist, y0 + Math.sin(pitch) * dist, z + Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(target);
    (camera as PerspectiveCamera).updateProjectionMatrix();
    // Sun follows the view so shadows stay sharp where the child looks.
    const s = sunRef.current;
    if (s) {
      s.position.set(x + 12, 22, z + 8);
      s.target.position.set(x, 0, z);
      s.target.updateMatrixWorld();
    }
    // Day and night: a gentle cycle, never too dark to play.
    const sun = sunHeight(Date.now());
    const day = Math.max(0, Math.min(1, 0.5 + sun));
    const sky = new Color('#2B3A6B').lerp(new Color('#BFE6FF'), day);
    scene.background = sky;
    if (scene.fog) (scene.fog as Fog).color.copy(sky);
    if (s) s.intensity = 0.6 + day * 1.6;
  });
  return null;
}

export interface Scene3DProps {
  world: World3DState;
  cam: React.MutableRefObject<CameraState>;
  ghosts: Project3D['items'];
  opportunities: Opportunity[];
  placing: string | null;
  load: number;
  onTapGround: (x: number, z: number) => void;
  onTapProp: (p: Prop) => void;
  onTapPlaced: (id: string) => void;
  onTapGhost: (index: number) => void;
  onTapNpc: (id: string) => void;
  onTapOpportunity: (o: Opportunity) => void;
  /** Focus chunk, so streaming re-renders only when the view moves to another chunk. */
  focusChunk: { cx: number; cz: number };
}

export function Scene3D(p: Scene3DProps) {
  const { world: w } = p;
  const sunRef = useRef<DirectionalLight | null>(null);
  const chunks = useMemo(() => {
    const out: Chunk[] = [];
    for (let dz = -VIEW_RADIUS; dz <= VIEW_RADIUS; dz++) for (let dx = -VIEW_RADIUS; dx <= VIEW_RADIUS; dx++) out.push(makeChunk(w.seed, p.focusChunk.cx + dx, p.focusChunk.cz + dz, w.gen));
    return out;
  }, [w.seed, w.gen, p.focusChunk.cx, p.focusChunk.cz]);
  const props = useMemo(() => {
    const gone = new Set(w.removed);
    const g = generator(w.seed, w.gen);
    return chunks.flatMap((c) => c.props).filter((q) => !gone.has(q.key)).map((q) => ({ ...q, ground: g.height(q.x, q.z) }));
  }, [chunks, w.removed, w.seed, w.gen]);
  const night = Math.max(0, -sunHeight(Date.now()));
  const centre = { x: p.focusChunk.cx * CHUNK + CHUNK / 2, z: p.focusChunk.cz * CHUNK + CHUNK / 2 };
  const span = CHUNK * (VIEW_RADIUS * 2 + 1);
  return (
    <>
      <fog attach="fog" args={['#BFE6FF', 45, 95]} />
      <hemisphereLight args={['#FFF4DC', '#6E9A5A', 0.9]} />
      <ambientLight intensity={0.25} />
      <directionalLight ref={sunRef} castShadow intensity={1.8} position={[12, 22, 8]} shadow-mapSize={[1024, 1024]} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={22} shadow-camera-bottom={-22} shadow-bias={-0.0005} />
      <CameraRig cam={p.cam} sunRef={sunRef} />
      {chunks.map((c) => (
        <TerrainChunk key={`${c.cx},${c.cz}`} chunk={c} seed={w.seed} gen={w.gen} onTap={(x, z) => p.onTapGround(x, z)} />
      ))}
      <mesh position={[centre.x, 0, centre.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={(e: ThreeEvent<MouseEvent>) => (e.stopPropagation(), p.onTapGround(e.point.x, e.point.z))}>
        <planeGeometry args={[span, span]} />
        <meshStandardMaterial color={P.water} transparent opacity={0.85} roughness={0.3} metalness={0.05} />
      </mesh>
      <Props props={props} onTap={p.onTapProp} />
      <Track seed={w.seed} gen={w.gen} />
      {VILLAGE.filter((l) => !objectDef(l.def)?.props?.animal).map((l) => (
        <Placed key={l.id} id={`landmark:${l.id}`} def={l.def} x={l.x} z={l.z} rot={l.rot} w={w} night={night} onTap={p.onTapPlaced} />
      ))}
      {w.placed.filter((q) => !objectDef(q.def)?.props?.animal).map((q) => (
        <Placed key={q.id} id={q.id} def={q.def} x={q.x} z={q.z} rot={q.rot} w={w} night={night} onTap={p.onTapPlaced} />
      ))}
      {p.ghosts.map((g, i) => (!g.placedId ? <Placed key={`ghost${i}`} id={`ghost:${i}`} def={g.def} x={g.x} z={g.z} rot={g.rot} w={w} night={night} ghost onTap={() => p.onTapGhost(i)} /> : null))}
      {p.opportunities.map((o) => {
        const l = VILLAGE.find((v) => v.id === o.at)!;
        const g = groundFor(w, l.def, l.x, l.z, l.rot);
        return <Marker key={o.id} x={g.cx} z={g.cz} y={g.y} onTap={() => p.onTapOpportunity(o)} />;
      })}
      <Living w={w} onNpc={p.onTapNpc} load={p.load} />
    </>
  );
}
