import { footprint, objectDef, OBJECTS, RESOURCES, trackTiles, VILLAGE, type Resource, type Unlock } from './objects';
import { GEN_VERSION, generator, isVillageTile, makeChunk, chunkOf, propKey, slopeOf, WATER, type Prop } from './terrain';

/**
 * The child's 3D world as saved (directive §11, §33).
 *
 * Only what the child changed is stored: the seed and generator version
 * rebuild everything else. Changes go through `act3d()` only, which returns
 * new state plus events, or an explained refusal; nothing decays, nothing is
 * taken away while the child is away. Stored as optional
 * `LearnerMemory.world3d`, so it is encrypted, synced, exported and erased
 * with the learner, like the 2D world (D-073).
 */

export const WORLD3D_VERSION = 1;
export const MAX_PLACED = 600;
export const MAX_REMOVED = 3000;
export const MAX_BAG = 99;

export interface Placed {
  id: string;
  def: string;
  x: number;
  z: number;
  rot: number;
  by: 'child' | 'leon' | 'friend';
  at: string;
  /** For a sign: up to 3 words the child built from known words. */
  label?: string;
}

export interface World3DState {
  v: number;
  seed: number;
  gen: number;
  seq: number;
  placed: Placed[];
  /** Keys of natural props the child gathered (they do not grow back, and are never needed back). */
  removed: string[];
  bag: Record<Resource, number>;
  /** Wagons the train pulls (1 to 6). */
  wagons: number;
  /** When the farm and orchard were last collected (production accumulates up to a cap, never spoils). */
  collectedAt: string;
  /** Last camera focus, so the child comes back where they were. */
  focus: { x: number; z: number };
  /** Experiences the child has visited, by id, first visit time. */
  visited: Record<string, string>;
  /** Learning opportunities resolved in the world (ids), most recent last. */
  resolved: { id: string; kind: string; skillId: string; outcome: 'independent' | 'assisted' | 'not-yet'; at: string }[];
  log: { t: string; at: string; d?: string }[];
  projects: Project3D[];
}

export interface Project3D {
  id: string;
  title: string;
  startedAt: string;
  doneAt?: string;
  /** What to build and where (ghosts the child taps to build). */
  items: { def: string; x: number; z: number; rot: number; placedId?: string }[];
  source: 'template' | 'composed';
}

const emptyBag = (): Record<Resource, number> => ({ wood: 0, stone: 0, apple: 0, flower: 0, wheat: 0 });

export function newWorld3D(seed: number, now: Date): World3DState {
  return {
    v: WORLD3D_VERSION,
    seed: seed >>> 0,
    gen: GEN_VERSION,
    seq: 0,
    placed: [],
    removed: [],
    bag: { ...emptyBag(), wood: 6, stone: 3 },
    wagons: 1,
    collectedAt: now.toISOString(),
    focus: { x: 0, z: 2 },
    visited: {},
    resolved: [],
    log: [],
    projects: [],
  };
}

/** Accepts any stored value; returns a valid world (never throws, never invents child content). */
export function repairWorld3D(raw: unknown, now: Date, seed = 1): World3DState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<World3DState>;
  const base = newWorld3D(typeof r.seed === 'number' ? r.seed : seed, now);
  const placed = Array.isArray(r.placed)
    ? r.placed.filter((p): p is Placed => !!p && typeof p.id === 'string' && !!objectDef(p.def) && Number.isFinite(p.x) && Number.isFinite(p.z)).slice(-MAX_PLACED)
    : [];
  const bag = emptyBag();
  for (const k of RESOURCES) {
    const v = r.bag?.[k];
    bag[k] = typeof v === 'number' && v >= 0 ? Math.min(MAX_BAG, Math.floor(v)) : base.bag[k];
  }
  return {
    ...base,
    gen: typeof r.gen === 'number' ? r.gen : GEN_VERSION,
    seq: typeof r.seq === 'number' ? r.seq : placed.length,
    placed,
    removed: Array.isArray(r.removed) ? r.removed.filter((k) => typeof k === 'string').slice(-MAX_REMOVED) : [],
    bag,
    wagons: typeof r.wagons === 'number' ? Math.max(1, Math.min(6, Math.floor(r.wagons))) : 1,
    collectedAt: typeof r.collectedAt === 'string' && !Number.isNaN(Date.parse(r.collectedAt)) ? r.collectedAt : base.collectedAt,
    focus: r.focus && Number.isFinite(r.focus.x) && Number.isFinite(r.focus.z) ? { x: r.focus.x, z: r.focus.z } : base.focus,
    visited: r.visited && typeof r.visited === 'object' ? r.visited : {},
    resolved: Array.isArray(r.resolved) ? r.resolved.slice(-200) : [],
    log: Array.isArray(r.log) ? r.log.slice(-200) : [],
    projects: Array.isArray(r.projects) ? r.projects.filter((p) => p && Array.isArray(p.items)).slice(-30) : [],
  };
}

export type Action3D =
  | { t: 'gather'; key: string }
  | { t: 'place'; def: string; x: number; z: number; rot: number; label?: string }
  | { t: 'remove'; id: string }
  | { t: 'collect' }
  | { t: 'add-wagon' }
  | { t: 'focus'; x: number; z: number }
  | { t: 'visit'; experience: string };

export type Refusal3D = 'unknown' | 'water' | 'too-steep' | 'occupied' | 'track' | 'village' | 'needs' | 'locked' | 'full' | 'not-yours' | 'nothing';
export type Event3D =
  | { t: 'gathered'; kind: string; res: Resource; n: number }
  | { t: 'placed'; id: string; def: string }
  | { t: 'removed'; id: string; def: string; back: Partial<Record<Resource, number>> }
  | { t: 'collected'; res: Partial<Record<Resource, number>> }
  | { t: 'wagon-added'; wagons: number }
  | { t: 'visited'; experience: string; first: boolean };

export interface Result3D {
  world: World3DState;
  events: Event3D[];
  refused?: Refusal3D;
  /** For 'needs': what is missing. */
  missing?: Partial<Record<Resource, number>>;
}

/** What the child's learning has opened (computed by `capabilities` in world/knowledge.ts). */
export type Unlocks = Partial<Record<Unlock, boolean>>;

/** Hours of production the farm and orchard keep (the barn never overflows, nothing rots). */
export const COLLECT_CAP_HOURS = 8;

/** All the natural props still standing in a chunk. */
export function propsIn(w: World3DState, cx: number, cz: number): Prop[] {
  const gone = new Set(w.removed);
  return makeChunk(w.seed, cx, cz, w.gen).props.filter((p) => !gone.has(p.key));
}

function propAt(w: World3DState, key: string): Prop | undefined {
  const m = /^([a-z-]+)@(-?\d+),(-?\d+)$/.exec(key);
  if (!m) return undefined;
  const x = Number(m[2]);
  const z = Number(m[3]);
  const { cx, cz } = chunkOf(x, z);
  return propsIn(w, cx, cz).find((p) => p.key === key);
}

/** Every occupied tile (landmarks, child's buildings, standing props), with what occupies it. */
export function occupancy(w: World3DState): Map<string, string> {
  const occ = new Map<string, string>();
  const mark = (x: number, z: number, wd: number, dp: number, who: string) => {
    for (let j = 0; j < dp; j++) for (let i = 0; i < wd; i++) occ.set(`${x + i},${z + j}`, who);
  };
  for (const l of VILLAGE) {
    const d = objectDef(l.def)!;
    const [wd, dp] = footprint(d, l.rot);
    mark(l.x, l.z, wd, dp, `landmark:${l.id}`);
  }
  for (const p of w.placed) {
    const d = objectDef(p.def)!;
    const [wd, dp] = footprint(d, p.rot);
    mark(p.x, p.z, wd, dp, p.id);
  }
  return occ;
}

let TRACK: Set<string> | null = null;
const track = () => (TRACK ??= trackTiles());

/** Can `def` stand at (x, z)? Same rule for the child's taps and for composed projects. */
export function canPlace(w: World3DState, def: string, x: number, z: number, rot: number, occ = occupancy(w)): Refusal3D | null {
  const d = objectDef(def);
  if (!d || !d.placeable) return 'unknown';
  const [wd, dp] = footprint(d, rot);
  const g = generator(w.seed, w.gen);
  const { min, max } = slopeOf(w.seed, x, z, wd, dp, w.gen);
  if (min < WATER + 0.1) return def === 'bridge' ? null : 'water';
  if (max - min > Math.max(1.2, 0.5 * Math.max(wd, dp))) return 'too-steep';
  const gone = new Set(w.removed);
  for (let j = 0; j < dp; j++)
    for (let i = 0; i < wd; i++) {
      const k = `${x + i},${z + j}`;
      if (occ.has(k)) return occ.get(k)!.startsWith('landmark:') ? 'village' : 'occupied';
      if (track().has(k)) return 'track';
      if (!isVillageTile(x + i, z + j)) {
        const { cx, cz } = chunkOf(x + i, z + j);
        if (makeChunk(w.seed, cx, cz, w.gen).props.some((p) => Math.floor(p.x) === x + i && Math.floor(p.z) === z + j && !gone.has(p.key))) return 'occupied';
      }
    }
  void g;
  return null;
}

function missing(w: World3DState, needs: Partial<Record<Resource, number>> = {}) {
  const out: Partial<Record<Resource, number>> = {};
  for (const [k, n] of Object.entries(needs) as [Resource, number][]) if ((w.bag[k] ?? 0) < n) out[k] = n - (w.bag[k] ?? 0);
  return Object.keys(out).length ? out : null;
}

const log = (w: World3DState, t: string, now: Date, d?: string) => [...w.log, { t, at: now.toISOString(), d }].slice(-200);

export function act3d(w: World3DState, a: Action3D, now: Date, unlocks: Unlocks = {}): Result3D {
  switch (a.t) {
    case 'gather': {
      const p = propAt(w, a.key);
      if (!p) return { world: w, events: [], refused: 'nothing' };
      const d = objectDef(p.kind);
      const res = d?.props?.produces;
      if (!d || !res || !d.actions.includes('gather')) return { world: w, events: [], refused: 'nothing' };
      const n = Math.min(d.props?.per ?? 1, MAX_BAG - w.bag[res]);
      if (n <= 0) return { world: w, events: [], refused: 'full' };
      // Apple trees keep standing: picking takes the apples, not the tree.
      const removed = p.kind === 'apple-tree' ? w.removed : [...w.removed, p.key].slice(-MAX_REMOVED);
      const bag = { ...w.bag, [res]: w.bag[res] + n };
      return { world: { ...w, removed, bag, log: log(w, 'gather', now, p.kind) }, events: [{ t: 'gathered', kind: p.kind, res, n }] };
    }
    case 'place': {
      const d = objectDef(a.def);
      if (!d || !d.placeable) return { world: w, events: [], refused: 'unknown' };
      if (d.unlock && !unlocks[d.unlock]) return { world: w, events: [], refused: 'locked' };
      if (w.placed.length >= MAX_PLACED) return { world: w, events: [], refused: 'full' };
      const x = Math.round(a.x) + 0;
      const z = Math.round(a.z) + 0;
      const rot = ((Math.round(a.rot) % 4) + 4) % 4;
      const why = canPlace(w, a.def, x, z, rot);
      if (why) return { world: w, events: [], refused: why };
      const miss = missing(w, d.needs);
      if (miss) return { world: w, events: [], refused: 'needs', missing: miss };
      const bag = { ...w.bag };
      for (const [k, n] of Object.entries(d.needs ?? {}) as [Resource, number][]) bag[k] -= n;
      const id = `p${w.seq + 1}`;
      const label = d.id === 'sign' && a.label ? a.label.split(/\s+/).slice(0, 3).join(' ').slice(0, 40) : undefined;
      const placed: Placed = { id, def: d.id, x, z, rot, by: 'child', at: now.toISOString(), ...(label ? { label } : {}) };
      return { world: { ...w, seq: w.seq + 1, bag, placed: [...w.placed, placed], log: log(w, 'place', now, d.id) }, events: [{ t: 'placed', id, def: d.id }] };
    }
    case 'remove': {
      const p = w.placed.find((q) => q.id === a.id);
      if (!p) return { world: w, events: [], refused: a.id.startsWith('landmark:') ? 'village' : 'nothing' };
      if (p.by !== 'child') return { world: w, events: [], refused: 'not-yours' };
      // Taking something down gives everything back: changing your mind costs nothing.
      const back = objectDef(p.def)?.needs ?? {};
      const bag = { ...w.bag };
      for (const [k, n] of Object.entries(back) as [Resource, number][]) bag[k] = Math.min(MAX_BAG, bag[k] + n);
      const projects = w.projects.map((pr) => ({ ...pr, items: pr.items.map((it) => (it.placedId === p.id ? { ...it, placedId: undefined } : it)) }));
      return { world: { ...w, bag, projects, placed: w.placed.filter((q) => q.id !== p.id), log: log(w, 'remove', now, p.def) }, events: [{ t: 'removed', id: p.id, def: p.def, back }] };
    }
    case 'collect': {
      const hours = Math.min(COLLECT_CAP_HOURS, (now.getTime() - Date.parse(w.collectedAt)) / 3_600_000);
      const fields = 2 + w.placed.filter((p) => p.def === 'field').length;
      const trees = 3 + w.placed.filter((p) => p.def === 'apple-tree').length;
      const res: Partial<Record<Resource, number>> = { wheat: Math.floor(hours * fields * 0.5), apple: Math.floor(hours * trees * 0.5) };
      if (!res.wheat && !res.apple) return { world: w, events: [], refused: 'nothing' };
      const bag = { ...w.bag };
      for (const [k, n] of Object.entries(res) as [Resource, number][]) bag[k] = Math.min(MAX_BAG, bag[k] + n);
      return { world: { ...w, bag, collectedAt: now.toISOString(), log: log(w, 'collect', now) }, events: [{ t: 'collected', res }] };
    }
    case 'add-wagon': {
      if (w.wagons >= 6) return { world: w, events: [], refused: 'full' };
      const miss = missing(w, { wood: 2 });
      if (miss) return { world: w, events: [], refused: 'needs', missing: miss };
      return { world: { ...w, wagons: w.wagons + 1, bag: { ...w.bag, wood: w.bag.wood - 2 }, log: log(w, 'wagon', now) }, events: [{ t: 'wagon-added', wagons: w.wagons + 1 }] };
    }
    case 'focus':
      return { world: { ...w, focus: { x: Math.max(-2000, Math.min(2000, a.x)), z: Math.max(-2000, Math.min(2000, a.z)) } }, events: [] };
    case 'visit': {
      const first = !w.visited[a.experience];
      const visited = first ? { ...w.visited, [a.experience]: now.toISOString() } : w.visited;
      return { world: { ...w, visited }, events: [{ t: 'visited', experience: a.experience, first }] };
    }
  }
}

/** Every buildable object the build menu may list, in menu order. */
export const BUILDABLE = OBJECTS.filter((o) => o.placeable && o.family !== 'nature' ? true : o.placeable && (o.id === 'tree' || o.id === 'apple-tree' || o.id === 'flower'));

export { propKey };
