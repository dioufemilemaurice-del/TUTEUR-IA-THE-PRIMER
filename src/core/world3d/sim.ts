import type { L4 } from '../world/catalog';
import { loopPoint, LOOP_LENGTH, nearestOnLoop, objectDef, footprint, VILLAGE, type Landmark } from './objects';
import type { World3DState } from './state';

/**
 * The living village (directive §12): inhabitants with routines, animals,
 * a train on its loop, a day that passes.
 *
 * Everything here is a pure function of the world and the clock: positions
 * are computed, not stepped, so the simulation costs nothing while the app is
 * closed, gives the same picture on every device, and can be drawn at any
 * frame rate. Only the region the camera sees is drawn (see the renderer);
 * far-away production is settled in one step by `collect`.
 */

/** One village day lasts 20 real minutes, so routines are visible in a session. */
export const DAY_MS = 20 * 60_000;
export const dayPhase = (t: number) => (((t % DAY_MS) + DAY_MS) % DAY_MS) / DAY_MS;
/** 0 = midnight, 0.5 = noon. The village sleeps a little at night (lights on, fewer walkers). */
export const sunHeight = (t: number) => Math.sin((dayPhase(t) - 0.25) * Math.PI * 2);

export interface Npc {
  id: string;
  name: string;
  species: string;
  role: L4;
  colour: string;
  /** Where the character is, through the day: [phase start, landmark id]. */
  routine: [number, string][];
  /** The experience they look after. */
  experience: string;
}

/** Original characters (no existing character, brand or design copied). */
export const NPCS: Npc[] = [
  { id: 'pip', name: 'Pip', species: 'hedgehog', colour: '#B07A4F', experience: 'farm', role: { en: 'the hedgehog farmer', fr: 'le hérisson fermier', es: 'el erizo granjero', pt: 'o ouriço fazendeiro' }, routine: [[0, 'farm-barn'], [0.28, 'farm-field-1'], [0.42, 'farm-tree-2'], [0.55, 'market'], [0.68, 'farm-field-2'], [0.85, 'farm-barn']] },
  { id: 'juno', name: 'Juno', species: 'badger', colour: '#5E6A7D', experience: 'railway', role: { en: 'the badger train driver', fr: 'la blaireau conductrice', es: 'la tejona maquinista', pt: 'a texugo maquinista' }, routine: [[0, 'station'], [0.5, 'market'], [0.58, 'station']] },
  { id: 'mira', name: 'Mira', species: 'mole', colour: '#8E6C8A', experience: 'library', role: { en: 'the mole librarian', fr: 'la taupe bibliothécaire', es: 'la topa bibliotecaria', pt: 'a toupeira bibliotecária' }, routine: [[0, 'library'], [0.45, 'well'], [0.52, 'library'], [0.8, 'market'], [0.88, 'library']] },
  { id: 'bao', name: 'Bao', species: 'frog', colour: '#6FA35B', experience: 'market', role: { en: 'the frog grocer', fr: 'la grenouille épicière', es: 'la rana tendera', pt: 'a rã quitandeira' }, routine: [[0, 'market'], [0.3, 'farm-barn'], [0.36, 'market'], [0.72, 'station'], [0.8, 'market']] },
  { id: 'tiko', name: 'Tiko', species: 'robot', colour: '#E0A33A', experience: 'workshop', role: { en: 'the little robot builder', fr: 'le petit robot bâtisseur', es: 'el pequeño robot constructor', pt: 'o robozinho construtor' }, routine: [[0, 'workshop'], [0.35, 'home'], [0.4, 'workshop'], [0.62, 'station'], [0.7, 'workshop']] },
];
export const npc = (id: string) => NPCS.find((n) => n.id === id);

const LANDMARK = new Map(VILLAGE.map((l) => [l.id, l]));
/** The spot in front of a landmark's door (the side facing the plaza). */
export function doorOf(l: Landmark): { x: number; z: number } {
  const [w, d] = footprint(objectDef(l.def)!, l.rot);
  const cx = l.x + w / 2;
  const cz = l.z + d / 2;
  const toPlaza = Math.atan2(PLAZA.z - cz, PLAZA.x - cx);
  const r = Math.max(w, d) / 2 + 0.7;
  return { x: cx + Math.cos(toPlaza) * r, z: cz + Math.sin(toPlaza) * r };
}
export const PLAZA = { x: 1, z: -0.5 };

export const WALK_SPEED = 1.4; // tiles per second

export interface NpcPose {
  id: string;
  x: number;
  z: number;
  heading: number;
  walking: boolean;
  at?: string;
}

/** Where a character is at time t: walking door → plaza → door between stops, standing otherwise. */
export function npcPose(n: Npc, t: number): NpcPose {
  const ph = dayPhase(t);
  let i = n.routine.length - 1;
  for (let k = 0; k < n.routine.length; k++) if (n.routine[k][0] <= ph) i = k;
  const prev = n.routine[(i - 1 + n.routine.length) % n.routine.length][1];
  const [start, here] = n.routine[i];
  const elapsed = ((ph - start + 1) % 1) * (DAY_MS / 1000);
  const a = doorOf(LANDMARK.get(prev)!);
  const b = doorOf(LANDMARK.get(here)!);
  const path = prev === here ? [b] : [a, PLAZA, b];
  let len = 0;
  for (let k = 1; k < path.length; k++) len += Math.hypot(path[k].x - path[k - 1].x, path[k].z - path[k - 1].z);
  let s = elapsed * WALK_SPEED;
  if (s >= len || path.length === 1) {
    // Standing at the stop, turning a little as if busy.
    const wob = Math.sin(t / 1300 + n.id.length) * 0.35;
    return { id: n.id, x: b.x + Math.cos(t / 2100) * 0.25, z: b.z + Math.sin(t / 2700) * 0.25, heading: wob, walking: false, at: here };
  }
  for (let k = 1; k < path.length; k++) {
    const seg = Math.hypot(path[k].x - path[k - 1].x, path[k].z - path[k - 1].z);
    if (s <= seg) {
      const f = seg ? s / seg : 1;
      return { id: n.id, x: path[k - 1].x + (path[k].x - path[k - 1].x) * f, z: path[k - 1].z + (path[k].z - path[k - 1].z) * f, heading: Math.atan2(path[k].x - path[k - 1].x, path[k].z - path[k - 1].z), walking: true };
    }
    s -= seg;
  }
  return { id: n.id, x: b.x, z: b.z, heading: 0, walking: false, at: here };
}

/** Animals graze near where they were placed, never further than 2 tiles. */
export function animalPose(id: string, x: number, z: number, t: number): { x: number; z: number; heading: number; walking: boolean } {
  const k = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const p = t / 9000 + k;
  const ox = Math.sin(p) * 1.2 + Math.sin(p * 2.3) * 0.3;
  const oz = Math.cos(p * 0.8) * 1.2;
  const dx = Math.cos(p) * 1.2 + Math.cos(p * 2.3) * 0.69;
  const dz = -Math.sin(p * 0.8) * 0.96;
  const walking = Math.sin(p * 3) > -0.2;
  return { x: x + 0.5 + ox, z: z + 0.5 + oz, heading: Math.atan2(dx, dz), walking };
}

// ── The train ────────────────────────────────────────────────────────────

export const TRAIN_SPEED = 3; // tiles per second
export const STOP_S = 8;

/** Stops: the village station and any station the child built beside the loop. */
export function trainStops(w: Pick<World3DState, 'placed'>): { id: string; u: number }[] {
  const out: { id: string; u: number }[] = [];
  const add = (id: string, x: number, z: number, rot: number, def: string) => {
    const [wd, dp] = footprint(objectDef(def)!, rot);
    const n = nearestOnLoop(x + wd / 2, z + dp / 2);
    if (n.d < 4) out.push({ id, u: n.u });
  };
  for (const l of VILLAGE) if (l.def === 'station') add(`landmark:${l.id}`, l.x, l.z, l.rot, l.def);
  for (const p of w.placed) if (p.def === 'station') add(p.id, p.x, p.z, p.rot, p.def);
  return out.sort((a, b) => a.u - b.u);
}

export interface TrainPose {
  u: number;
  stoppedAt?: string;
  cars: { x: number; z: number; heading: number }[];
}

/** Engine + wagons, at time t. Lap = run time + a stop at each station. */
export function trainPose(w: Pick<World3DState, 'placed' | 'wagons'>, t: number): TrainPose {
  const stops = trainStops(w);
  const runS = LOOP_LENGTH / TRAIN_SPEED;
  const lap = runS + STOP_S * stops.length;
  let s = (((t / 1000) % lap) + lap) % lap;
  let u = stops[0]?.u ?? 0;
  let stoppedAt: string | undefined;
  for (let i = 0; i < stops.length; i++) {
    if (s < STOP_S) {
      stoppedAt = stops[i].id;
      u = stops[i].u;
      break;
    }
    s -= STOP_S;
    const next = i + 1 < stops.length ? stops[i + 1].u : stops[0].u + 1;
    const legS = ((next - stops[i].u) * LOOP_LENGTH) / TRAIN_SPEED;
    if (s < legS || i === stops.length - 1) {
      u = stops[i].u + (Math.min(s, legS) * TRAIN_SPEED) / LOOP_LENGTH;
      break;
    }
    s -= legS;
  }
  if (!stops.length) u = s / runS;
  const cars: TrainPose['cars'] = [];
  for (let c = 0; c <= w.wagons; c++) {
    const p = loopPoint(u - (c * 1.7) / LOOP_LENGTH);
    cars.push({ x: p.x, z: p.z, heading: p.heading });
  }
  return { u: ((u % 1) + 1) % 1, stoppedAt, cars };
}
