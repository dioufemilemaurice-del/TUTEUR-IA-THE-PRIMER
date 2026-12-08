import { describe, expect, it } from 'vitest';
import {
  act3d, animalPose, brainHandle, BUILDABLE, canPlace, CHUNK, chunkOf, composeProject, EXPERIENCES, experienceProgress, footprint, GEN_VERSION, generator, groundAt, LOOP_LENGTH, loopPoint, makeChunk, markBuilt, newWorld3D, nextGoal, NPCS, npcPose,
  objectDef, OBJECTS, occupancy, openWorld3D, opportunities, opportunityLine, projectDone3d, projectNeeds, propsIn, repairWorld3D, resolveOpportunity, seedFor, trackTiles, trainPose, trainStops, understand3d, VILLAGE, villageDay, WATER, DAY_MS, type World3DState,
} from '../../src/core/world3d';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';
import type { LearnerMemory } from '../../src/core/memory/schema';
import { SKILLS } from '../../src/core/curriculum/skills';
import { evidenceLadder, recordWorldUse } from '../../src/core/world/knowledge';

const NOW = new Date(2026, 11, 10, 17, 0);
async function learner(locale: 'en-US' | 'fr-FR' = 'fr-FR'): Promise<LearnerMemory> {
  const store = new MemoryStore(new MemoryMap(), () => NOW);
  return store.createLearner({ displayName: 'Awa', ageBand: '6-7', locale });
}
function expert(m: LearnerMemory): LearnerMemory {
  const base = Object.values(m.skills)[0]!;
  const skills = Object.fromEntries(SKILLS.map((d) => [d.id, { ...base, ...m.skills[d.id], skillId: d.id, status: 'mastered' as const, attempts: 6, independentCorrect: 5, pKnown: 0.97 }]));
  return { ...m, skills };
}
const W = (seed = 42) => newWorld3D(seed, NOW);
function ok(r: ReturnType<typeof act3d>): World3DState {
  if (r.refused) throw new Error(`refused: ${r.refused}`);
  return r.world;
}
/** A free flat spot in the village for a def, found by scanning. */
function freeSpot(w: World3DState, def: string): { x: number; z: number } {
  const occ = occupancy(w);
  for (let r = 0; r < 14; r++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (!canPlace(w, def, x, z, 0, occ)) return { x, z };
  throw new Error('no spot');
}

describe('procedural terrain (v1)', () => {
  it('is deterministic per seed and differs between seeds', () => {
    const a = makeChunk(7, 3, -2);
    const b = makeChunk(7, 3, -2);
    expect(Array.from(a.heights)).toEqual(Array.from(b.heights));
    expect(a.props).toEqual(b.props);
    const c = makeChunk(8, 3, -2);
    expect(Array.from(c.heights)).not.toEqual(Array.from(a.heights));
  });
  it('chunks join without seams', () => {
    const a = makeChunk(3, 0, 0);
    const b = makeChunk(3, 1, 0);
    for (let j = 0; j <= CHUNK; j++) expect(a.heights[j * (CHUNK + 1) + CHUNK]).toBeCloseTo(b.heights[j * (CHUNK + 1)]!, 6);
  });
  it('has flat village ground, water, and several biomes far out', () => {
    const g = generator(11);
    for (const [x, z] of [[0, 0], [5, -5], [-8, 6]]) expect(g.height(x!, z!)).toBeCloseTo(1.6, 5);
    const seen = new Set<string>();
    let water = 0;
    for (let x = -200; x <= 200; x += 4) for (let z = -200; z <= 200; z += 4) {
      seen.add(g.biome(x, z));
      if (g.height(x, z) < WATER) water++;
    }
    for (const b of ['village', 'meadow', 'forest', 'water']) expect(seen.has(b)).toBe(true);
    expect(seen.size).toBeGreaterThanOrEqual(5);
    expect(water).toBeGreaterThan(20);
  });
  it('keeps the generator version per world, so an update never reshapes old land', () => {
    const w = W();
    expect(w.gen).toBe(GEN_VERSION);
    expect(repairWorld3D({ ...w, gen: 1 }, NOW).gen).toBe(1);
    expect(generator(5, 99).version).toBe(1); // unknown version falls back, never throws
  });
  it('is practically endless: far chunks generate quickly and with nature', () => {
    const t = Date.now();
    let props = 0;
    for (let i = 0; i < 25; i++) props += makeChunk(9, 400 + i, -300).props.length;
    expect(props).toBeGreaterThan(10);
    expect(Date.now() - t).toBeLessThan(2000);
    expect(chunkOf(-1, 17)).toEqual({ cx: -1, cz: 1 });
  });
});

describe('universal objects and the village', () => {
  it('every object is complete and buildable things say what they need', () => {
    for (const o of OBJECTS) {
      expect(o.name.fr && o.name.en && o.name.es && o.name.pt).toBeTruthy();
      expect(o.size[0] * o.size[1]).toBeGreaterThan(0);
      if (o.actions.includes('build')) expect(o.needs).toBeTruthy();
    }
    expect(BUILDABLE.length).toBeGreaterThan(20);
  });
  it('the village has a house, farm, station, library, workshop and market, none on the track or overlapping', () => {
    const ids = VILLAGE.map((l) => l.id);
    for (const id of ['home', 'farm-barn', 'station', 'library', 'workshop', 'market']) expect(ids).toContain(id);
    const track = trackTiles();
    const seen = new Set<string>();
    for (const l of VILLAGE) {
      const [w, d] = footprint(objectDef(l.def)!, l.rot);
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
        const k = `${l.x + i},${l.z + j}`;
        expect(track.has(k), `${l.id} on the track at ${k}`).toBe(false);
        expect(seen.has(k), `${l.id} overlaps at ${k}`).toBe(false);
        seen.add(k);
      }
    }
  });
});

describe('building (Minecraft engine)', () => {
  it('gathers wood from a real tree, which stays gone; apple trees keep standing', () => {
    let w = W(5);
    let tree, apple;
    for (let cx = -6; cx <= 6 && (!tree || !apple); cx++) for (let cz = -6; cz <= 6; cz++) {
      const ps = propsIn(w, cx, cz);
      tree ??= ps.find((p) => p.kind === 'tree' || p.kind === 'pine');
      apple ??= ps.find((p) => p.kind === 'apple-tree');
    }
    expect(tree && apple).toBeTruthy();
    const before = w.bag.wood;
    w = ok(act3d(w, { t: 'gather', key: tree!.key }, NOW));
    expect(w.bag.wood).toBe(before + 2);
    expect(act3d(w, { t: 'gather', key: tree!.key }, NOW).refused).toBe('nothing');
    w = ok(act3d(w, { t: 'gather', key: apple!.key }, NOW));
    w = ok(act3d(w, { t: 'gather', key: apple!.key }, NOW));
    expect(w.bag.apple).toBe(6);
  });
  it('places on free flat land, refuses the track, the village, water and missing materials, and gives back on removal', () => {
    let w = W();
    const s = freeSpot(w, 'fence');
    w = ok(act3d(w, { t: 'place', def: 'fence', x: s.x, z: s.z, rot: 0 }, NOW));
    expect(w.bag.wood).toBe(5);
    expect(act3d(w, { t: 'place', def: 'fence', x: s.x, z: s.z, rot: 0 }, NOW).refused).toBe('occupied');
    const st = VILLAGE.find((l) => l.id === 'station')!;
    expect(act3d(w, { t: 'place', def: 'bench', x: st.x, z: st.z, rot: 0 }, NOW).refused).toBe('village');
    const p = loopPoint(0.3);
    expect(act3d(w, { t: 'place', def: 'bench', x: Math.floor(p.x), z: Math.floor(p.z), rot: 0 }, NOW).refused).toBe('track');
    const r = act3d(w, { t: 'place', def: 'house', x: freeSpot(w, 'house').x, z: freeSpot(w, 'house').z, rot: 0 }, NOW);
    expect(r.refused).toBe('needs');
    expect(r.missing).toEqual({ wood: 1 });
    const id = w.placed[0]!.id;
    w = ok(act3d(w, { t: 'remove', id }, NOW));
    expect(w.bag.wood).toBe(6);
    // Water: scan for a water tile near the village.
    const g = generator(w.seed);
    let wx = 0, wz = 0;
    outer: for (let x = -120; x < 120; x++) for (let z = -120; z < 120; z++) if (g.height(x, z) < -0.3 && g.height(x + 1, z + 1) < -0.3) { wx = x; wz = z; break outer; }
    expect(act3d(w, { t: 'place', def: 'bench', x: wx, z: wz, rot: 0 }, NOW).refused).toBe('water');
  });
  it('some builds open with learning (the more you learn, the more you can do)', () => {
    const w = { ...W(), bag: { wood: 20, stone: 20, apple: 0, flower: 0, wheat: 0 } };
    const s = freeSpot(w, 'windmill');
    expect(act3d(w, { t: 'place', def: 'windmill', x: s.x, z: s.z, rot: 0 }, NOW).refused).toBe('locked');
    expect(act3d(w, { t: 'place', def: 'windmill', x: s.x, z: s.z, rot: 0 }, NOW, { add10: true }).refused).toBeUndefined();
  });
  it('production accumulates while away, capped, never lost', () => {
    let w = W();
    const later = new Date(NOW.getTime() + 2 * 3_600_000);
    w = ok(act3d(w, { t: 'collect' }, later));
    expect(w.bag.apple).toBe(3);
    expect(w.bag.wheat).toBe(2);
    const much = new Date(NOW.getTime() + 100 * 3_600_000);
    expect(ok(act3d(W(), { t: 'collect' }, much)).bag.apple).toBe(12);
  });
  it('survives save, reload and corruption', () => {
    let w = W();
    w = ok(act3d(w, { t: 'place', def: 'fence', ...freeSpot(w, 'fence'), rot: 0 }, NOW));
    const back = repairWorld3D(JSON.parse(JSON.stringify(w)), NOW);
    expect(back).toEqual(w);
    const broken = repairWorld3D({ seed: 3, placed: [{ id: 'x', def: 'nope', x: 0, z: 0 }, null], bag: { wood: -4 } }, NOW);
    expect(broken.placed).toEqual([]);
    expect(broken.bag.wood).toBe(6);
    expect(repairWorld3D('garbage', NOW, 77).seed).toBe(77);
  });
  it('each child has their own land, the same on every device', async () => {
    const m = await learner();
    expect(openWorld3D(m, NOW).seed).toBe(seedFor(m.profile.id));
    expect(seedFor('a')).not.toBe(seedFor('b'));
  });
});

describe('living village (GTA engine)', () => {
  it('inhabitants follow their routines and walk between places', () => {
    const pip = NPCS.find((n) => n.id === 'pip')!;
    const day0 = Math.floor(NOW.getTime() / DAY_MS) * DAY_MS;
    const atBarn = npcPose(pip, day0 + 0.1 * DAY_MS);
    expect(atBarn.walking).toBe(false);
    expect(atBarn.at).toBe('farm-barn');
    const walking = npcPose(pip, day0 + 0.28 * DAY_MS + 2000);
    expect(walking.walking).toBe(true);
    const there = npcPose(pip, day0 + 0.4 * DAY_MS);
    expect(there.at).toBe('farm-field-1');
    for (const n of NPCS) for (let k = 0; k < 50; k++) {
      const p = npcPose(n, day0 + k * 23_000);
      expect(Number.isFinite(p.x) && Number.isFinite(p.z)).toBe(true);
      expect(Math.hypot(p.x, p.z)).toBeLessThan(14);
    }
  });
  it('the train runs its loop, stops at the station, and stops at a station the child builds', () => {
    const w = W();
    expect(trainStops(w)).toHaveLength(1);
    const p0 = trainPose(w, 1000);
    expect(p0.stoppedAt).toBe('landmark:station');
    expect(p0.cars).toHaveLength(2);
    const moving = trainPose(w, 20_000);
    expect(moving.stoppedAt).toBeUndefined();
    // A station on the far side of the loop.
    const far = loopPoint(0.75);
    let w2: World3DState = { ...w, bag: { ...w.bag, wood: 10, stone: 10 } };
    const occ = occupancy(w2);
    let placed = false;
    for (let dx = -5; dx <= 5 && !placed; dx++) for (let dz = -5; dz <= 5 && !placed; dz++) {
      const x = Math.round(far.x) + dx, z = Math.round(far.z) + dz;
      if (!canPlace(w2, 'station', x, z, 0, occ)) {
        w2 = ok(act3d(w2, { t: 'place', def: 'station', x, z, rot: 0 }, NOW));
        placed = true;
      }
    }
    expect(placed).toBe(true);
    expect(trainStops(w2)).toHaveLength(2);
    const lap = LOOP_LENGTH / 3 + 8 * 2;
    const stops = new Set<string>();
    for (let s = 0; s < lap; s += 1) { const st = trainPose(w2, s * 1000).stoppedAt; if (st) stops.add(st); }
    expect(stops.size).toBe(2);
    w2 = ok(act3d({ ...w2, bag: { ...w2.bag, wood: 2 } }, { t: 'add-wagon' }, NOW));
    expect(trainPose(w2, 0).cars).toHaveLength(3);
  });
  it('animals stay near home and never need care', () => {
    for (let t = 0; t < 600_000; t += 7000) {
      const a = animalPose('cow1', 4, 4, t);
      expect(Math.hypot(a.x - 4.5, a.z - 4.5)).toBeLessThan(2.1);
    }
  });
});

describe('knowledge to action in 3D', () => {
  it('situations come from the world and the child: counting for a beginner, more for an expert', async () => {
    const m = await learner();
    const w = { ...W(), bag: { ...W().bag, apple: 6 } };
    const ops = opportunities(m, w, NOW);
    expect(ops.length).toBeGreaterThan(0);
    expect(ops.every((o) => !o.skillId.startsWith('math.groups'))).toBe(true);
    const ex = opportunities(expert(m), w, NOW);
    expect(new Set(ex.map((o) => o.kind)).size).toBe(ex.length);
    const all = new Set<string>();
    for (let d = 0; d < 30; d++) for (const o of opportunities(expert(m), w, new Date(NOW.getTime() + d * DAY_MS))) all.add(o.kind);
    for (const k of ['deliver', 'wagons', 'tables', 'compare', 'left']) expect(all.has(k)).toBe(true);
  });
  it('no apples, no delivery: a situation is never invented', async () => {
    const m = await learner();
    const w = { ...W(), bag: { ...W().bag, apple: 0 }, collectedAt: NOW.toISOString() };
    expect(opportunities(m, w, NOW).some((o) => o.kind === 'deliver')).toBe(false);
  });
  it('the brain alone decides: right first time is independent, a third miss is "not yet", the world cannot set mastery', async () => {
    const m = await learner();
    const w = { ...W(), bag: { ...W().bag, apple: 8 } };
    const o = opportunities(m, w, NOW).find((x) => x.kind === 'deliver')!;
    expect(o).toBeTruthy();
    // World messages never touch the knowledge model.
    for (const msg of [{ v: 1, type: 'OBJECT_PLACED', id: 'p1', def: 'fence', at: NOW.toISOString() }, { v: 1, type: 'WORLD_EVENT_OCCURRED', event: 'mastered:everything', at: NOW.toISOString() }] as const) {
      const r = brainHandle({ memory: m, world: w }, msg, NOW);
      expect(r.state.memory).toBe(m);
    }
    const first = brainHandle({ memory: m, world: w }, { v: 1, type: 'CHILD_ANSWER_RECEIVED', opportunity: o, answer: o.answer, tries: 1, at: NOW.toISOString() }, NOW);
    expect(first.out[0]).toMatchObject({ type: 'ASSESSMENT_VALIDATED', correct: true, tries: 1 });
    expect(first.state.world.bag.apple).toBe(8 - o.n! + 0);
    const obs = first.state.memory.episodes.at(-1)!.observations;
    expect(obs.at(-1)).toMatchObject({ outcome: 'correct', assisted: false, context: 'world' });
    // A wrong first try records nothing yet.
    const wrong = brainHandle({ memory: m, world: w }, { v: 1, type: 'CHILD_ANSWER_RECEIVED', opportunity: o, answer: -1, tries: 1, at: NOW.toISOString() }, NOW);
    expect(wrong.out).toEqual([]);
    const third = brainHandle({ memory: m, world: w }, { v: 1, type: 'CHILD_ANSWER_RECEIVED', opportunity: o, answer: -1, tries: 3, at: NOW.toISOString() }, NOW);
    expect(third.out[0]).toMatchObject({ correct: false });
    expect(third.state.world.bag.apple).toBe(8); // "not yet" takes nothing away
    expect(third.state.world.resolved.at(-1)!.outcome).toBe('not-yet');
    // Done today: the same situation does not come back the same village day.
    expect(opportunities(m, first.state.world, NOW).some((x) => x.id === o.id)).toBe(false);
  });
  it('the book word is spoken, never written in the request', async () => {
    const m = expert(await learner());
    let o;
    for (let d = 0; d < 40 && !o; d++) o = opportunities(m, W(), new Date(NOW.getTime() + d * DAY_MS)).find((x) => x.kind === 'book');
    expect(o).toBeTruthy();
    expect(opportunityLine(o!, 'fr-FR')).not.toContain(o!.word!);
    expect(opportunityLine(o!, 'fr-FR', true)).toContain(o!.word!);
    expect(o!.choices).toContain(o!.word);
  });
  it('retention is verified only by a second success on their own a week later', async () => {
    let m = await learner();
    m = recordWorldUse(m, { skillId: 'math.count.to5', missionId: 'a', template: 't', tries: 1, right: true, at: NOW });
    expect(evidenceLadder(m, 'math.count.to5')).not.toContain('retained');
    m = recordWorldUse(m, { skillId: 'math.count.to5', missionId: 'b', template: 't', tries: 2, right: true, at: new Date(NOW.getTime() + 9 * 86_400_000) });
    expect(evidenceLadder(m, 'math.count.to5')).not.toContain('retained'); // assisted does not count
    m = recordWorldUse(m, { skillId: 'math.count.to5', missionId: 'c', template: 't', tries: 1, right: true, at: new Date(NOW.getTime() + 10 * 86_400_000) });
    expect(evidenceLadder(m, 'math.count.to5')).toContain('retained');
  });
  it('village days turn over every 20 minutes', () => {
    expect(villageDay(new Date(NOW.getTime() + DAY_MS))).toBe(villageDay(NOW) + 1);
    const m0 = resolveOpportunity;
    expect(typeof m0).toBe('function');
  });
});

describe('experiences (Roblox engine)', () => {
  it('shares one world: every experience refers to real objects, characters and places', () => {
    const npcIds = new Set(NPCS.map((n) => n.id));
    for (const e of EXPERIENCES) {
      for (const o of e.objects) expect(objectDef(o), `${e.id}: ${o}`).toBeTruthy();
      for (const n of e.npcs) expect(npcIds.has(n)).toBe(true);
      expect(VILLAGE.some((l) => l.id === e.home)).toBe(true);
      expect(e.goals.length).toBeGreaterThan(0);
    }
    expect(EXPERIENCES.length).toBeGreaterThanOrEqual(8);
  });
  it('goals are facts about the world', () => {
    let w = { ...W(), bag: { wood: 30, stone: 30, apple: 0, flower: 0, wheat: 0 } };
    expect(experienceProgress(w).find((x) => x.id === 'railway')!.done).toEqual([]);
    w = ok(act3d(w, { t: 'add-wagon' }, NOW));
    expect(experienceProgress(w).find((x) => x.id === 'railway')!.done).toContain('wagon');
    expect(nextGoal(w)).toBeTruthy();
  });
});

describe('Speak & Build 3D', () => {
  it('level 1: a known idea becomes a project laid out on free land', () => {
    const w = W();
    const plan = understand3d('Je veux un zoo');
    expect(plan.understood).toBe(true);
    const p = composeProject(w, plan, 'fr-FR', NOW)!;
    expect(p.title).toBe('Un petit zoo');
    expect(p.items.filter((i) => i.def === 'fence')).toHaveLength(8);
    const occ = occupancy(w);
    const seen = new Set<string>();
    for (const it of p.items) {
      expect(canPlace(w, it.def, it.x, it.z, it.rot, occ)).toBeNull();
      const [wd, dp] = footprint(objectDef(it.def)!, it.rot);
      for (let j = 0; j < dp; j++) for (let i = 0; i < wd; i++) {
        const k = `${it.x + i},${it.z + j}`;
        expect(seen.has(k)).toBe(false);
        seen.add(k);
      }
    }
  });
  it('level 2: new combinations with numbers and a place', () => {
    const plan = understand3d('trois maisons et une fontaine près de la rivière');
    expect(plan.items).toEqual(expect.arrayContaining([{ def: 'house', n: 3 }, { def: 'fountain', n: 1 }]));
    expect(plan.near).toBe('water');
    const w = W(42);
    const p = composeProject(w, plan, 'fr-FR', NOW)!;
    expect(p.source).toBe('composed');
    expect(p.items.filter((i) => i.def === 'house')).toHaveLength(3);
    const g = generator(w.seed);
    const near = p.items.some((it) => {
      for (let dx = -10; dx <= 10; dx++) for (let dz = -10; dz <= 10; dz++) if (g.height(it.x + dx, it.z + dz) < WATER) return true;
      return false;
    });
    expect(near).toBe(true);
    expect(projectNeeds(w, p)).toMatchObject({ wood: expect.any(Number) });
    const en = understand3d('I want 2 cows and a barn next to the farm');
    expect(en.items).toEqual(expect.arrayContaining([{ def: 'cow', n: 2 }, { def: 'barn', n: 1 }]));
    expect(en.near).toBe('farm');
  });
  it('building a ghost completes the project; unknown ideas are not guessed', () => {
    let w: World3DState = { ...W(), bag: { wood: 40, stone: 40, apple: 0, flower: 10, wheat: 10 } };
    const p = composeProject(w, understand3d('deux bancs'), 'fr-FR', NOW)!;
    w = { ...w, projects: [p] };
    for (const it of p.items) {
      const r = act3d(w, { t: 'place', def: it.def, x: it.x, z: it.z, rot: it.rot }, NOW);
      w = markBuilt(ok(r), (r.events[0] as { id: string }).id);
    }
    expect(projectDone3d(w.projects[0]!)).toBe(true);
    expect(understand3d('je veux un vaisseau intergalactique quantique').understood).toBe(false);
    expect(composeProject(w, understand3d('blabla'), 'fr-FR', NOW)).toBeNull();
  });
  it('the ground under a composed build is real ground', () => {
    const w = W(3);
    const p = composeProject(w, understand3d('une maison près de la forêt'), 'fr-FR', NOW)!;
    expect(p.items).toHaveLength(1);
    expect(groundAt(w.seed, p.items[0]!.x, p.items[0]!.z)).toBeGreaterThan(WATER);
  });
});
