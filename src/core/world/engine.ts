import { hasKind, is, kind, recipe, SAND_SHAPES, stationOf, SUPPLIES, ZONES, zoneExists, type ZoneId } from './catalog';

/**
 * Living World Engine (docs/WORLD_ENGINE.md, D-073).
 *
 * The child's world is plain data: entities with a stable id, a kind, a place
 * and a little state. Every change goes through `act`, which validates the
 * action against the kinds' traits and returns a new world plus events (for
 * animation, sound and Leon's lines). Pure and deterministic: it runs offline,
 * is unit-tested, and the same action on the same world always gives the same
 * result.
 *
 * Kindness rules (non-negotiable 7):
 * - Nothing dies, rots or is lost while the child is away. A new day makes
 *   plants grow one step on their own; watering only adds a step.
 * - Supplies never run out. There is no scarcity and nothing to buy.
 * - Things the child made are only removed when the child removes them.
 */

export const WORLD_VERSION = 1;
export const BASKET_SIZE = 12;
export const MAX_ENTITIES = 400;
export const MAX_LOG = 120;

export interface Entity {
  id: string;
  kind: string;
  zone: ZoneId;
  /** Slot on the zone's ground, or null when inside something (see `in`). */
  slot: number | null;
  /** 'basket' (the child's hands) or the id of the container holding it. */
  in?: string;
  stage?: number;
  wateredOn?: string;
  harvestedOn?: string;
  label?: string;
  /** For books: the id of the story in LearnerMemory.myBooks. */
  storyId?: string;
  /** For framed drawings: the id of the drawing in LearnerMemory.drawings. */
  drawingId?: string;
  by: 'child' | 'leon';
  at: string;
}

export interface WorldState {
  v: number;
  seq: number;
  entities: Record<string, Entity>;
  /** Day key of the last time the world was opened (for gentle growth). */
  lastDay?: string;
  /** Kinds the child has made or grown at least once (discoveries). */
  discovered: string[];
  log: { at: string; t: string; d: string }[];
  /** Speak & Build projects, started or finished (core/world/build.ts). */
  projects?: ProjectState[];
  /** Adventure chapters, begun or finished (core/world/adventures.ts). */
  adventures?: AdventureState[];
  /** Missions finished in the world, newest last (core/world/missions.ts). */
  done?: MissionRecord[];
}

export interface AdventureState {
  id: string;
  startedAt: string;
  doneAt?: string;
  /** The keepsake Leon gave at the end, if there was room for it. */
  keepsakeId?: string;
}

export interface ProjectState {
  id: string;
  template: string;
  zone: ZoneId;
  /** How many of each kind stood on the ground of the zone when the project began. */
  baseline: Record<string, number>;
  /** Step targets fixed when the project began (adapted to the child). */
  counts: Record<string, number>;
  startedAt: string;
  doneAt?: string;
  /** Sign text and book id, when the project asked for them. */
  signId?: string;
  storyId?: string;
}

export interface MissionRecord {
  id: string;
  template: string;
  skillId: string;
  at: string;
  outcome: 'independent' | 'assisted' | 'not-yet';
}

export type WorldAction =
  | { t: 'take-supply'; kind: string; zone: ZoneId }
  | { t: 'plant'; id: string; zone: ZoneId; slot: number }
  | { t: 'water'; id: string }
  | { t: 'harvest'; id: string }
  | { t: 'pick'; id: string }
  | { t: 'place'; id: string; zone: ZoneId; slot: number }
  | { t: 'move'; id: string; slot: number }
  | { t: 'put'; ids: string[]; into: string }
  | { t: 'take-out'; id: string }
  | { t: 'travel'; id: string; to: ZoneId }
  | { t: 'craft'; recipe: string; zone: ZoneId }
  | { t: 'write'; id: string; text: string }
  | { t: 'shelve'; id: string; shelf: string }
  | { t: 'add-book'; storyId: string; title: string }
  | { t: 'draw'; zone: ZoneId; slot: number; shape: string }
  | { t: 'hang'; drawingId: string; zone: ZoneId; slot: number }
  | { t: 'perform'; stage: string }
  | { t: 'remove'; id: string };

export type WorldEvent =
  | { e: 'created'; id: string; kind: string }
  | { e: 'planted'; id: string; kind: string }
  | { e: 'grew'; id: string; stage: number; grown: boolean }
  | { e: 'harvested'; id: string; kind: string; count: number }
  | { e: 'moved'; id: string }
  | { e: 'put'; into: string; count: number }
  | { e: 'travelled'; id: string; to: ZoneId; carried: number }
  | { e: 'crafted'; id: string; kind: string }
  | { e: 'written'; id: string; text: string }
  | { e: 'shelved'; id: string }
  | { e: 'removed'; id: string }
  | { e: 'drawn'; id: string; shape: string }
  | { e: 'performed'; id: string; kinds: string[] }
  | { e: 'discovered'; kind: string };

export type ActResult = { ok: true; world: WorldState; events: WorldEvent[] } | { ok: false; reason: Refusal };

/** Why an action can't happen, in words the UI turns into a gentle line (never an error sound). */
export type Refusal =
  | 'unknown'
  | 'basket-full'
  | 'not-in-basket'
  | 'slot-taken'
  | 'wrong-place'
  | 'not-ready'
  | 'already-today'
  | 'too-full'
  | 'missing-ingredients'
  | 'no-workbench'
  | 'no-station'
  | 'nothing-on-stage'
  | 'cannot'
  | 'world-full'
  | 'bad-text';

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ── Queries ────────────────────────────────────────────────────────────────

export const basketOf = (w: WorldState) => Object.values(w.entities).filter((e) => e.in === 'basket');
export const inside = (w: WorldState, id: string) => Object.values(w.entities).filter((e) => e.in === id);
export const onGround = (w: WorldState, zone: ZoneId) => Object.values(w.entities).filter((e) => e.zone === zone && e.slot !== null && !e.in);
export const at = (w: WorldState, zone: ZoneId, slot: number) => onGround(w, zone).find((e) => e.slot === slot);
export const countKind = (es: Entity[], k?: string) => es.filter((e) => !k || e.kind === k).length;
export const isGrown = (e: Entity) => is(e.kind, 'plant') && (e.stage ?? 0) >= (kind(e.kind).stages ?? 1) - 1;
export function freeSlot(w: WorldState, zone: ZoneId): number | null {
  const n = ZONES.find((z) => z.id === zone)!.slots;
  for (let s = 0; s < n; s++) if (!at(w, zone, s)) return s;
  return null;
}
const slotCount = (zone: ZoneId) => ZONES.find((z) => z.id === zone)!.slots;

// ── The starter world ──────────────────────────────────────────────────────

export function starterWorld(now: Date): WorldState {
  const t = now.toISOString();
  const e = (id: string, k: string, zone: ZoneId, slot: number, more: Partial<Entity> = {}): Entity => ({ id, kind: k, zone, slot, by: 'leon', at: t, ...more });
  const list = [
    e('w1', 'apple-tree', 'garden', 1, { stage: 3 }),
    e('w2', 'flower-plant', 'garden', 6, { stage: 1 }),
    e('w3', 'sign', 'garden', 4, { label: '' }),
    e('w4', 'basket', 'garden', 9),
    e('w5', 'workbench', 'workshop', 5),
    e('w6', 'wood-pile', 'workshop', 0),
    e('w7', 'shelf', 'library', 5),
    e('w8', 'boat', 'harbour', 7),
  ];
  const w: WorldState = { v: WORLD_VERSION, seq: 9, entities: Object.fromEntries(list.map((x) => [x.id, x])), lastDay: dayKey(now), discovered: [], log: [], projects: [], done: [] };
  return withTerritories(w, now);
}

/** What each territory starts with. Stable ids so they are added exactly once. */
const TERRITORY_STARTERS: { id: string; kind: string; zone: ZoneId; slot: number }[] = [
  { id: 'w9', kind: 'toy-chest', zone: 'house', slot: 5 },
  { id: 'w10', kind: 'bed', zone: 'house', slot: 0 },
  { id: 'w11', kind: 'stall', zone: 'village', slot: 5 },
  { id: 'w12', kind: 'oven', zone: 'village', slot: 2 },
  { id: 'w13', kind: 'pine-tree', zone: 'forest', slot: 1 },
  { id: 'w14', kind: 'berry-bush', zone: 'forest', slot: 6 },
  { id: 'w15', kind: 'log', zone: 'forest', slot: 9 },
  { id: 'w16', kind: 'stage-floor', zone: 'stage', slot: 5 },
  { id: 'w17', kind: 'sand-pile', zone: 'beach', slot: 2 },
];

/**
 * Opens the newer territories in a world made before they existed (v0.12).
 * Adds only what is missing, never moves or removes the child's things: if a
 * starter's spot is taken, it goes to the first free spot of its zone.
 */
export function withTerritories(w: WorldState, now: Date): WorldState {
  let entities = w.entities;
  for (const st of TERRITORY_STARTERS) {
    if (entities[st.id] || Object.values(entities).some((e) => e.kind === st.kind && e.zone === st.zone)) continue;
    const taken = (s: number) => Object.values(entities).some((e) => e.zone === st.zone && e.slot === s && !e.in);
    let slot: number | null = taken(st.slot) ? null : st.slot;
    if (slot === null) for (let s = 0; s < slotCount(st.zone); s++) if (!taken(s)) { slot = s; break; }
    if (slot === null) continue;
    entities = { ...entities, [st.id]: { id: st.id, kind: st.kind, zone: st.zone, slot, by: 'leon', at: now.toISOString() } };
  }
  if (entities === w.entities) return w;
  return { ...w, entities, seq: Math.max(w.seq, 18) };
}

// ── Time: a new day only ever adds ─────────────────────────────────────────

/** Called when the world opens. On a new day each growing plant grows one step. Never removes anything. */
export function openWorld(w: WorldState, now: Date): { world: WorldState; events: WorldEvent[] } {
  const today = dayKey(now);
  if (w.lastDay === today) return { world: w, events: [] };
  const entities = { ...w.entities };
  const events: WorldEvent[] = [];
  for (const e of Object.values(entities)) {
    if (is(e.kind, 'plant') && !isGrown(e)) {
      const stage = (e.stage ?? 0) + 1;
      entities[e.id] = { ...e, stage };
      events.push({ e: 'grew', id: e.id, stage, grown: isGrown({ ...e, stage }) });
    }
  }
  return { world: { ...w, entities, lastDay: today }, events };
}

// ── Actions ────────────────────────────────────────────────────────────────

const no = (reason: Refusal): ActResult => ({ ok: false, reason });

function create(w: WorldState, k: string, place: Pick<Entity, 'zone' | 'slot' | 'in'>, now: Date, more: Partial<Entity> = {}): { w: WorldState; id: string } {
  const id = `e${w.seq}`;
  const ent: Entity = { id, kind: k, by: 'child', at: now.toISOString(), ...place, ...more };
  return { w: { ...w, seq: w.seq + 1, entities: { ...w.entities, [id]: ent } }, id };
}

function discover(w: WorldState, k: string, events: WorldEvent[]): WorldState {
  if (w.discovered.includes(k)) return w;
  events.push({ e: 'discovered', kind: k });
  return { ...w, discovered: [...w.discovered, k] };
}

function logged(w: WorldState, a: WorldAction, now: Date, d = ''): WorldState {
  return { ...w, log: [...w.log, { at: now.toISOString(), t: a.t, d }].slice(-MAX_LOG) };
}

const groundOk = (w: WorldState, k: string, zone: ZoneId, slot: number) => {
  if (!zoneExists(zone) || slot < 0 || slot >= slotCount(zone) || at(w, zone, slot)) return 'slot-taken' as const;
  const zs = kind(k).zones;
  if (zs && !zs.includes(zone)) return 'wrong-place' as const;
  return null;
};

/** A sign may say up to 3 short words, letters only (the UI offers only words the child can read). */
export const signTextOk = (s: string) => /^[\p{L}' ]{1,24}$/u.test(s.trim()) && s.trim().split(/\s+/).length <= 3;

export function act(w0: WorldState, a: WorldAction, now: Date): ActResult {
  let w = w0;
  const events: WorldEvent[] = [];
  const get = (id: string) => w.entities[id];
  const basketFree = () => BASKET_SIZE - basketOf(w).length;
  const total = Object.keys(w.entities).length;

  switch (a.t) {
    case 'take-supply': {
      if (!SUPPLIES.some((s) => s.kind === a.kind && s.zone === a.zone)) return no('cannot');
      if (basketFree() < 1) return no('basket-full');
      if (total >= MAX_ENTITIES) return no('world-full');
      const r = create(w, a.kind, { zone: a.zone, slot: null, in: 'basket' }, now, a.kind === 'sign' ? { label: '' } : {});
      w = r.w;
      events.push({ e: 'created', id: r.id, kind: a.kind });
      break;
    }
    case 'plant': {
      const s = get(a.id);
      if (!s || s.in !== 'basket') return no('not-in-basket');
      if (!is(s.kind, 'seed')) return no('cannot');
      const becomes = kind(s.kind).becomes!;
      const bad = groundOk(w, becomes, a.zone, a.slot);
      if (bad) return no(bad);
      const entities = { ...w.entities };
      delete entities[s.id];
      w = { ...w, entities };
      const r = create(w, becomes, { zone: a.zone, slot: a.slot }, now, { stage: 0, wateredOn: dayKey(now) });
      w = r.w;
      events.push({ e: 'planted', id: r.id, kind: becomes });
      break;
    }
    case 'water': {
      const p = get(a.id);
      if (!p || !is(p.kind, 'plant')) return no('cannot');
      if (isGrown(p)) return no('not-ready');
      if (p.wateredOn === dayKey(now)) return no('already-today');
      const stage = (p.stage ?? 0) + 1;
      const next = { ...p, stage, wateredOn: dayKey(now) };
      w = { ...w, entities: { ...w.entities, [p.id]: next } };
      events.push({ e: 'grew', id: p.id, stage, grown: isGrown(next) });
      if (isGrown(next)) w = discover(w, p.kind, events);
      break;
    }
    case 'harvest': {
      const p = get(a.id);
      if (!p || !is(p.kind, 'producer')) return no('cannot');
      if (is(p.kind, 'plant') && !isGrown(p)) return no('not-ready');
      if (is(p.kind, 'plant') && p.harvestedOn === dayKey(now)) return no('already-today');
      const prod = kind(p.kind).produces!;
      const n = Math.min(prod.count, basketFree(), MAX_ENTITIES - total);
      if (n < 1) return no('basket-full');
      for (let i = 0; i < n; i++) w = create(w, prod.kind, { zone: p.zone, slot: null, in: 'basket' }, now).w;
      w = { ...w, entities: { ...w.entities, [p.id]: { ...w.entities[p.id]!, harvestedOn: is(p.kind, 'plant') ? dayKey(now) : undefined } } };
      events.push({ e: 'harvested', id: p.id, kind: prod.kind, count: n });
      w = discover(w, prod.kind, events);
      break;
    }
    case 'pick': {
      const e = get(a.id);
      if (!e || !is(e.kind, 'carriable') || e.in === 'basket') return no('cannot');
      if (basketFree() < 1) return no('basket-full');
      if (is(e.kind, 'container') && inside(w, e.id).length) {
        // A full basket or crate is carried with what's inside (it stays inside it).
        if (e.in && e.in !== 'basket') return no('cannot');
      }
      w = { ...w, entities: { ...w.entities, [e.id]: { ...e, slot: null, in: 'basket' } } };
      events.push({ e: 'moved', id: e.id });
      break;
    }
    case 'place': {
      const e = get(a.id);
      if (!e || e.in !== 'basket') return no('not-in-basket');
      const bad = groundOk(w, e.kind, a.zone, a.slot);
      if (bad) return no(bad);
      const moved = { ...e, zone: a.zone, slot: a.slot, in: undefined };
      const entities = { ...w.entities, [e.id]: moved };
      // Whatever is inside a container travels with it.
      for (const c of inside(w, e.id)) entities[c.id] = { ...c, zone: a.zone };
      w = { ...w, entities };
      events.push({ e: 'moved', id: e.id });
      break;
    }
    case 'move': {
      const e = get(a.id);
      if (!e || e.slot === null || is(e.kind, 'fixed')) return no('cannot');
      const bad = groundOk(w, e.kind, e.zone, a.slot);
      if (bad) return no(bad);
      w = { ...w, entities: { ...w.entities, [e.id]: { ...e, slot: a.slot } } };
      events.push({ e: 'moved', id: e.id });
      break;
    }
    case 'put': {
      const c = get(a.into);
      if (!c || !is(c.kind, 'container')) return no('cannot');
      const items = a.ids.map(get);
      if (!items.length || items.some((x) => !x || x.in !== 'basket' || x.id === c.id)) return no('not-in-basket');
      if (items.some((x) => is(x!.kind, 'container') && !is(c.kind, 'vehicle'))) return no('cannot');
      if (is(c.kind, 'shelf') && items.some((x) => !is(x!.kind, 'book'))) return no('wrong-place');
      if (inside(w, c.id).length + items.length > (kind(c.kind).capacity ?? 0)) return no('too-full');
      const entities = { ...w.entities };
      for (const x of items) {
        entities[x!.id] = { ...x!, zone: c.zone, slot: null, in: c.id };
        for (const y of inside(w, x!.id)) entities[y.id] = { ...y, zone: c.zone };
      }
      w = { ...w, entities };
      events.push({ e: 'put', into: c.id, count: items.length });
      break;
    }
    case 'take-out': {
      const e = get(a.id);
      if (!e || !e.in || e.in === 'basket') return no('cannot');
      if (basketFree() < 1) return no('basket-full');
      w = { ...w, entities: { ...w.entities, [e.id]: { ...e, in: 'basket' } } };
      events.push({ e: 'moved', id: e.id });
      break;
    }
    case 'travel': {
      const v = get(a.id);
      if (!v || !is(v.kind, 'vehicle') || v.in) return no('cannot');
      if (is(v.kind, 'fixed')) return no('cannot');
      if (!(kind(v.kind).routes ?? []).includes(a.to) || v.zone === a.to) return no('wrong-place');
      const slot = freeSlot(w, a.to);
      if (slot === null) return no('slot-taken');
      const entities = { ...w.entities, [v.id]: { ...v, zone: a.to, slot } };
      const carried = inside(w, v.id);
      const deep = (id: string) => {
        for (const c of inside(w, id)) {
          entities[c.id] = { ...c, zone: a.to };
          deep(c.id);
        }
      };
      deep(v.id);
      w = { ...w, entities };
      events.push({ e: 'travelled', id: v.id, to: a.to, carried: carried.length });
      break;
    }
    case 'craft': {
      const r = recipe(a.recipe);
      if (!r) return no('cannot');
      const station = stationOf(r);
      if (!onGround(w, a.zone).some((e) => e.kind === station)) return no(station === 'workbench' ? 'no-workbench' : 'no-station');
      const bag = basketOf(w);
      const use: string[] = [];
      for (const need of r.needs) {
        const have = bag.filter((e) => e.kind === need.kind && !use.includes(e.id) && !inside(w, e.id).length).slice(0, need.count);
        if (have.length < need.count) return no('missing-ingredients');
        use.push(...have.map((e) => e.id));
      }
      const entities = { ...w.entities };
      for (const id of use) delete entities[id];
      w = { ...w, entities };
      const c = create(w, r.makes, { zone: a.zone, slot: null, in: 'basket' }, now);
      w = c.w;
      events.push({ e: 'crafted', id: c.id, kind: r.makes });
      w = discover(w, r.makes, events);
      break;
    }
    case 'write': {
      const s = get(a.id);
      if (!s || !is(s.kind, 'sign')) return no('cannot');
      if (!signTextOk(a.text)) return no('bad-text');
      w = { ...w, entities: { ...w.entities, [s.id]: { ...s, label: a.text.trim() } } };
      events.push({ e: 'written', id: s.id, text: a.text.trim() });
      break;
    }
    case 'add-book': {
      if (total >= MAX_ENTITIES) return no('world-full');
      if (Object.values(w.entities).some((e) => e.storyId === a.storyId)) return no('cannot');
      const shelf = onGround(w, 'library').find((e) => is(e.kind, 'shelf') && inside(w, e.id).length < (kind(e.kind).capacity ?? 0));
      const c = shelf
        ? create(w, 'book', { zone: 'library', slot: null, in: shelf.id }, now, { storyId: a.storyId, label: a.title.slice(0, 60) })
        : create(w, 'book', { zone: 'library', slot: freeSlot(w, 'library') }, now, { storyId: a.storyId, label: a.title.slice(0, 60) });
      if (!shelf && c.w.entities[c.id]!.slot === null) return no('world-full');
      w = c.w;
      events.push({ e: 'created', id: c.id, kind: 'book' }, { e: 'shelved', id: c.id });
      w = discover(w, 'book', events);
      break;
    }
    case 'shelve': {
      return act(w, { t: 'put', ids: [a.id], into: a.shelf }, now);
    }
    case 'draw': {
      // Tracing a shape in the sand: free play, never assessed.
      if (!(SAND_SHAPES as readonly string[]).includes(a.shape)) return no('cannot');
      if (total >= MAX_ENTITIES) return no('world-full');
      const bad = groundOk(w, 'sand-drawing', a.zone, a.slot);
      if (bad) return no(bad);
      const c = create(w, 'sand-drawing', { zone: a.zone, slot: a.slot }, now, { label: a.shape });
      w = c.w;
      events.push({ e: 'drawn', id: c.id, shape: a.shape });
      w = discover(w, 'sand-drawing', events);
      break;
    }
    case 'hang': {
      // A drawing the child made (in "Draw") hangs in the world, framed. Once per drawing.
      if (!/^[\w-]{1,64}$/.test(a.drawingId)) return no('cannot');
      if (Object.values(w.entities).some((e) => e.drawingId === a.drawingId)) return no('cannot');
      if (total >= MAX_ENTITIES) return no('world-full');
      const bad = groundOk(w, 'picture', a.zone, a.slot);
      if (bad) return no(bad);
      const c = create(w, 'picture', { zone: a.zone, slot: a.slot }, now, { drawingId: a.drawingId });
      w = c.w;
      events.push({ e: 'created', id: c.id, kind: 'picture' });
      w = discover(w, 'picture', events);
      break;
    }
    case 'perform': {
      const st = get(a.stage);
      if (!st || !is(st.kind, 'stage')) return no('cannot');
      const show = inside(w, st.id);
      if (!show.length) return no('nothing-on-stage');
      events.push({ e: 'performed', id: st.id, kinds: show.map((x) => x.kind) });
      return { ok: true, world: logged(w, a, now, show.map((x) => x.kind).join(',')), events };
    }
    case 'remove': {
      const e = get(a.id);
      if (!e || ((is(e.kind, 'fixed') || is(e.kind, 'vehicle') || is(e.kind, 'station')) && e.by === 'leon')) return no('cannot');
      const content = inside(w, e.id);
      if (content.length > basketFree() - (e.in === 'basket' ? -1 : 0)) return no('basket-full');
      const entities = { ...w.entities };
      delete entities[e.id];
      for (const c of content) entities[c.id] = { ...c, in: 'basket', slot: null };
      w = { ...w, entities };
      events.push({ e: 'removed', id: e.id });
      break;
    }
  }
  return { ok: true, world: logged(w, a, now, 'id' in a ? String(a.id) : 'shape' in a ? a.shape : 'recipe' in a ? a.recipe : ''), events };
}

// ── Validation & repair (load-time safety net) ─────────────────────────────

/** Lists problems in a stored world. An empty list means the world is consistent. */
export function validateWorld(w: WorldState): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const [id, e] of Object.entries(w.entities)) {
    if (id !== e.id) out.push(`${id}: id mismatch`);
    if (!hasKind(e.kind)) out.push(`${id}: unknown kind ${e.kind}`);
    if (!zoneExists(e.zone)) out.push(`${id}: unknown zone`);
    if (e.in && e.in !== 'basket' && !w.entities[e.in]) out.push(`${id}: inside missing ${e.in}`);
    if (!e.in && e.slot === null) out.push(`${id}: nowhere`);
    if (!e.in && e.slot !== null) {
      const key = `${e.zone}:${e.slot}`;
      if (seen.has(key)) out.push(`${id}: slot clash ${key}`);
      seen.add(key);
    }
  }
  if (basketOf(w).length > BASKET_SIZE) out.push('basket over capacity');
  return out;
}

/** Repairs a world read from storage. Keeps every object it can; only drops kinds this app doesn't know. */
export function repairWorld(raw: unknown, now: Date): WorldState {
  const w = raw as Partial<WorldState> | undefined;
  if (!w || typeof w !== 'object' || !w.entities || typeof w.entities !== 'object') return starterWorld(now);
  const base: WorldState = { projects: Array.isArray(w.projects) ? w.projects : [], adventures: Array.isArray(w.adventures) ? w.adventures.filter((a) => a && typeof a.id === 'string' && typeof a.startedAt === 'string').slice(-40) : [], done: Array.isArray(w.done) ? w.done.slice(-60) : [], v: WORLD_VERSION, seq: Math.max(1, Number(w.seq) || 1), entities: {}, lastDay: w.lastDay, discovered: Array.isArray(w.discovered) ? w.discovered.filter(hasKind) : [], log: Array.isArray(w.log) ? w.log.slice(-MAX_LOG) : [] };
  let maxN = 0;
  for (const [id, e] of Object.entries(w.entities)) {
    if (!e || !hasKind(e.kind)) continue;
    base.entities[id] = { ...e, id, zone: zoneExists(e.zone) ? e.zone : 'garden' };
    const n = Number(id.replace(/^\D+/, ''));
    if (Number.isFinite(n)) maxN = Math.max(maxN, n);
  }
  base.seq = Math.max(base.seq, maxN + 1);
  // (Territories are added after the repair below.)
  const taken = new Set<string>();
  for (const e of Object.values(base.entities)) {
    if (e.in && e.in !== 'basket' && !base.entities[e.in]) e.in = undefined;
    if (!e.in) {
      const key = `${e.zone}:${e.slot}`;
      if (e.slot === null || taken.has(key)) {
        // Put it on the first free slot of its zone, else back in the basket.
        let free: number | null = null;
        for (let s = 0; s < slotCount(e.zone); s++) if (!taken.has(`${e.zone}:${s}`)) { free = s; break; }
        if (free === null) { e.slot = null; e.in = 'basket'; } else e.slot = free;
      }
      if (!e.in) taken.add(`${e.zone}:${e.slot}`);
    }
  }
  return withTerritories(base, now);
}

// ── Helpers used by missions and projects ──────────────────────────────────

/** A friend's thank-you gift: into the basket, or onto the first free ground slot of the zone. */
export function gift(w: WorldState, k: string, zone: ZoneId, now: Date): { world: WorldState; id: string | null } {
  if (Object.keys(w.entities).length >= MAX_ENTITIES) return { world: w, id: null };
  if (basketOf(w).length < BASKET_SIZE) {
    const r = create(w, k, { zone, slot: null, in: 'basket' }, now, { by: 'leon' });
    return { world: r.w, id: r.id };
  }
  const slot = freeSlot(w, zone);
  if (slot === null) return { world: w, id: null };
  const r = create(w, k, { zone, slot }, now, { by: 'leon' });
  return { world: r.w, id: r.id };
}

/** Items handed to a friend leave the world (they were renewable: picked, harvested or from the supplies). */
export function giveAway(w: WorldState, ids: string[]): WorldState {
  const entities = { ...w.entities };
  for (const id of ids) if (entities[id]?.in === 'basket' && entities[id]!.kind !== 'book' && !inside(w, id).length) delete entities[id];
  return { ...w, entities };
}
