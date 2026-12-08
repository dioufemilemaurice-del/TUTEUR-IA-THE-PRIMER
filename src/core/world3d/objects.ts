import type { L4 } from '../world/catalog';

/**
 * Universal Object System (directive §22).
 *
 * Every thing in the 3D world is one of these definitions: data, not code.
 * Behaviour comes from shared verbs (`actions`) and properties (`props`), so
 * a new object plugs into gathering, building, carrying, counting and the
 * simulation without new engine code. `skills` lists where an object can
 * carry learning (never a gate on play), `needs` what building it uses up,
 * `unlock` the rare capability that opens it ("the more you learn, the more
 * you can do"). `model` names the original low-poly model in
 * `src/ui/world3d/models.tsx`.
 */

export type Verb = 'gather' | 'build' | 'remove' | 'carry' | 'count' | 'ride' | 'read' | 'visit' | 'feed' | 'stop' | 'store' | 'sell';
export type Resource = 'wood' | 'stone' | 'apple' | 'flower' | 'wheat';
export const RESOURCES: Resource[] = ['wood', 'stone', 'apple', 'flower', 'wheat'];

export type Unlock = 'count10' | 'add10' | 'read10' | 'groups';

export interface ObjectDef {
  id: string;
  name: L4;
  model: string;
  /** Tiles covered (x by z), at rotation 0. */
  size: [number, number];
  actions: Verb[];
  props?: { capacity?: number; produces?: Resource; per?: number; holds?: Resource; animal?: boolean };
  needs?: Partial<Record<Resource, number>>;
  /** Learning this object can carry, as skill ids. */
  skills?: string[];
  unlock?: Unlock;
  /** Which shop of the build menu. */
  family: 'nature' | 'home' | 'farm' | 'rail' | 'town' | 'animals' | 'fun';
  placeable: boolean;
}

const L = (en: string, fr: string, es: string, pt: string): L4 => ({ en, fr, es, pt });

export const OBJECTS: ObjectDef[] = [
  // Nature (generated; the child can also plant some of them).
  { id: 'tree', name: L('tree', 'arbre', 'árbol', 'árvore'), model: 'tree', size: [1, 1], actions: ['gather'], props: { produces: 'wood', per: 2 }, family: 'nature', placeable: true, needs: {} },
  { id: 'pine', name: L('pine tree', 'sapin', 'pino', 'pinheiro'), model: 'pine', size: [1, 1], actions: ['gather'], props: { produces: 'wood', per: 2 }, family: 'nature', placeable: true },
  { id: 'apple-tree', name: L('apple tree', 'pommier', 'manzano', 'macieira'), model: 'apple-tree', size: [1, 1], actions: ['gather', 'count'], props: { produces: 'apple', per: 3 }, skills: ['math.count.to5'], family: 'nature', placeable: true },
  { id: 'rock', name: L('rock', 'rocher', 'roca', 'pedra'), model: 'rock', size: [1, 1], actions: ['gather'], props: { produces: 'stone', per: 2 }, family: 'nature', placeable: false },
  { id: 'flower', name: L('flower', 'fleur', 'flor', 'flor'), model: 'flower', size: [1, 1], actions: ['gather'], props: { produces: 'flower', per: 1 }, family: 'nature', placeable: true },
  { id: 'bush', name: L('bush', 'buisson', 'arbusto', 'arbusto'), model: 'bush', size: [1, 1], actions: [], family: 'nature', placeable: true },
  { id: 'reed', name: L('reeds', 'roseaux', 'juncos', 'juncos'), model: 'reed', size: [1, 1], actions: [], family: 'nature', placeable: false },
  // Home.
  { id: 'house', name: L('house', 'maison', 'casa', 'casa'), model: 'house', size: [3, 3], actions: ['build', 'visit', 'remove'], needs: { wood: 6, stone: 3 }, family: 'home', placeable: true },
  { id: 'fence', name: L('fence', 'barrière', 'valla', 'cerca'), model: 'fence', size: [1, 1], actions: ['build', 'remove', 'count'], needs: { wood: 1 }, skills: ['math.count.to10'], family: 'home', placeable: true },
  { id: 'bench', name: L('bench', 'banc', 'banco', 'banco'), model: 'bench', size: [1, 1], actions: ['build', 'remove'], needs: { wood: 2 }, family: 'home', placeable: true },
  { id: 'lamp', name: L('lamp post', 'lampadaire', 'farola', 'poste de luz'), model: 'lamp', size: [1, 1], actions: ['build', 'remove'], needs: { stone: 1, wood: 1 }, family: 'home', placeable: true },
  { id: 'path', name: L('path', 'chemin', 'camino', 'caminho'), model: 'path', size: [1, 1], actions: ['build', 'remove'], needs: { stone: 1 }, family: 'home', placeable: true },
  { id: 'well', name: L('well', 'puits', 'pozo', 'poço'), model: 'well', size: [1, 1], actions: ['build', 'remove'], needs: { stone: 3 }, family: 'home', placeable: true },
  // Farm.
  { id: 'field', name: L('wheat field', 'champ de blé', 'campo de trigo', 'campo de trigo'), model: 'field', size: [2, 2], actions: ['build', 'gather', 'remove'], props: { produces: 'wheat', per: 4 }, needs: { wood: 1 }, family: 'farm', placeable: true },
  { id: 'barn', name: L('barn', 'grange', 'granero', 'celeiro'), model: 'barn', size: [3, 3], actions: ['build', 'store', 'remove'], props: { capacity: 40 }, needs: { wood: 8 }, family: 'farm', placeable: true },
  { id: 'crate', name: L('crate', 'caisse', 'caja', 'caixa'), model: 'crate', size: [1, 1], actions: ['build', 'store', 'carry', 'count', 'remove'], props: { capacity: 10 }, needs: { wood: 1 }, skills: ['math.count.to10'], family: 'farm', placeable: true },
  { id: 'windmill', name: L('windmill', 'moulin', 'molino', 'moinho'), model: 'windmill', size: [2, 2], actions: ['build', 'remove'], needs: { wood: 5, stone: 5 }, unlock: 'add10', family: 'farm', placeable: true },
  // Rail.
  { id: 'station', name: L('station', 'gare', 'estación', 'estação'), model: 'station', size: [3, 2], actions: ['build', 'stop', 'remove'], needs: { wood: 4, stone: 2 }, family: 'rail', placeable: true },
  { id: 'wagon', name: L('wagon', 'wagon', 'vagón', 'vagão'), model: 'wagon', size: [1, 1], actions: ['carry', 'count', 'ride'], props: { capacity: 5 }, needs: { wood: 2 }, skills: ['math.count.to5', 'math.add.within10'], family: 'rail', placeable: false },
  // Town.
  { id: 'market', name: L('market stall', 'étal du marché', 'puesto del mercado', 'barraca da feira'), model: 'market', size: [2, 2], actions: ['build', 'sell', 'remove'], needs: { wood: 3 }, skills: ['math.add.within10'], family: 'town', placeable: true },
  { id: 'table', name: L('café table', 'table de café', 'mesa de café', 'mesa de café'), model: 'table', size: [1, 1], actions: ['build', 'count', 'remove'], needs: { wood: 2 }, skills: ['math.groups'], family: 'town', placeable: true },
  { id: 'lighthouse', name: L('lighthouse', 'phare', 'faro', 'farol'), model: 'lighthouse', size: [2, 2], actions: ['build', 'remove'], needs: { stone: 8 }, unlock: 'read10', family: 'town', placeable: true },
  { id: 'bridge', name: L('bridge', 'pont', 'puente', 'ponte'), model: 'bridge', size: [1, 3], actions: ['build', 'remove'], needs: { wood: 4 }, unlock: 'count10', family: 'town', placeable: true },
  { id: 'fountain', name: L('fountain', 'fontaine', 'fuente', 'fonte'), model: 'fountain', size: [2, 2], actions: ['build', 'remove'], needs: { stone: 6 }, family: 'town', placeable: true },
  // Animals (never need care, never die).
  { id: 'cow', name: L('cow', 'vache', 'vaca', 'vaca'), model: 'cow', size: [1, 1], actions: ['visit', 'count', 'remove'], props: { animal: true }, needs: { wheat: 2 }, family: 'animals', placeable: true },
  { id: 'sheep', name: L('sheep', 'mouton', 'oveja', 'ovelha'), model: 'sheep', size: [1, 1], actions: ['visit', 'count', 'remove'], props: { animal: true }, needs: { wheat: 1 }, family: 'animals', placeable: true },
  { id: 'hen', name: L('hen', 'poule', 'gallina', 'galinha'), model: 'hen', size: [1, 1], actions: ['visit', 'count', 'remove'], props: { animal: true }, needs: { wheat: 1 }, family: 'animals', placeable: true },
  { id: 'dino', name: L('dinosaur', 'dinosaure', 'dinosaurio', 'dinossauro'), model: 'dino', size: [1, 1], actions: ['visit', 'count', 'remove'], props: { animal: true }, needs: { flower: 2 }, family: 'animals', placeable: true },
  // Fun.
  { id: 'swing', name: L('swing', 'balançoire', 'columpio', 'balanço'), model: 'swing', size: [1, 1], actions: ['build', 'remove'], needs: { wood: 3 }, family: 'fun', placeable: true },
  { id: 'tower', name: L('castle tower', 'tour de château', 'torre de castillo', 'torre de castelo'), model: 'tower', size: [1, 1], actions: ['build', 'remove', 'count'], needs: { stone: 4 }, family: 'fun', placeable: true },
  { id: 'rocket', name: L('rocket', 'fusée', 'cohete', 'foguete'), model: 'rocket', size: [1, 1], actions: ['build', 'remove'], needs: { stone: 3, wood: 3 }, family: 'fun', placeable: true },
  { id: 'sign', name: L('sign', 'panneau', 'cartel', 'placa'), model: 'sign', size: [1, 1], actions: ['build', 'read', 'remove'], needs: { wood: 1 }, skills: [], family: 'fun', placeable: true },
];

const BY_ID = new Map(OBJECTS.map((o) => [o.id, o]));
export const objectDef = (id: string) => BY_ID.get(id);
export const hasObject = (id: string) => BY_ID.has(id);

/** Footprint in tiles after rotation (0–3 quarter turns). */
export function footprint(def: ObjectDef, rot: number): [number, number] {
  return rot % 2 === 0 ? [def.size[0], def.size[1]] : [def.size[1], def.size[0]];
}

/** The fixed village every world starts with (generator v1). Not removable. */
export interface Landmark {
  id: string;
  def: string;
  x: number;
  z: number;
  rot: number;
  /** The experience it belongs to. */
  experience: string;
}
export const VILLAGE: Landmark[] = [
  { id: 'home', def: 'house', x: -7, z: -5, rot: 0, experience: 'home' },
  { id: 'farm-barn', def: 'barn', x: 3, z: -7, rot: 0, experience: 'farm' },
  { id: 'farm-field-1', def: 'field', x: 7, z: -3, rot: 0, experience: 'farm' },
  { id: 'farm-field-2', def: 'field', x: 7, z: 0, rot: 0, experience: 'farm' },
  { id: 'farm-tree-1', def: 'apple-tree', x: 0, z: -6, rot: 0, experience: 'farm' },
  { id: 'farm-tree-2', def: 'apple-tree', x: 1, z: -4, rot: 0, experience: 'farm' },
  { id: 'farm-tree-3', def: 'apple-tree', x: -1, z: -4, rot: 0, experience: 'farm' },
  { id: 'station', def: 'station', x: 3, z: 7, rot: 0, experience: 'railway' },
  { id: 'library', def: 'house', x: -9, z: 3, rot: 1, experience: 'library' },
  { id: 'workshop', def: 'barn', x: -4, z: 6, rot: 0, experience: 'workshop' },
  { id: 'market', def: 'market', x: 0, z: 1, rot: 0, experience: 'market' },
  { id: 'well', def: 'well', x: -2, z: -2, rot: 0, experience: 'home' },
  { id: 'pen-cow', def: 'cow', x: 8, z: 4, rot: 0, experience: 'farm' },
  { id: 'pen-sheep', def: 'sheep', x: 9, z: 5, rot: 0, experience: 'farm' },
  { id: 'pen-hen', def: 'hen', x: 4, z: -1, rot: 0, experience: 'farm' },
];

/**
 * The railway loop around the village (an oval, in tiles). The train runs on
 * it; any station placed beside it becomes a stop.
 */
export const LOOP = { cx: 0, cz: 0.5, rx: 13, rz: 11 };
export const LOOP_SAMPLES = 96;
export function loopPoint(u: number): { x: number; z: number; heading: number } {
  const a = ((u % 1) + 1) % 1 * Math.PI * 2;
  const x = LOOP.cx + LOOP.rx * Math.cos(a);
  const z = LOOP.cz + LOOP.rz * Math.sin(a);
  const heading = Math.atan2(-LOOP.rx * Math.sin(a), LOOP.rz * Math.cos(a));
  return { x, z, heading };
}
/** Approximate loop length in tiles (Ramanujan). */
export const LOOP_LENGTH = Math.PI * (3 * (LOOP.rx + LOOP.rz) - Math.sqrt((3 * LOOP.rx + LOOP.rz) * (LOOP.rx + 3 * LOOP.rz)));
/** The loop parameter nearest a point, and the distance to the track. */
export function nearestOnLoop(x: number, z: number): { u: number; d: number } {
  let best = { u: 0, d: Infinity };
  for (let i = 0; i < LOOP_SAMPLES * 2; i++) {
    const u = i / (LOOP_SAMPLES * 2);
    const p = loopPoint(u);
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < best.d) best = { u, d };
  }
  return best;
}
/** Tiles the track runs over (no building may sit on them). */
export function trackTiles(): Set<string> {
  const s = new Set<string>();
  for (let i = 0; i < 400; i++) {
    const p = loopPoint(i / 400);
    s.add(`${Math.floor(p.x)},${Math.floor(p.z)}`);
  }
  return s;
}
