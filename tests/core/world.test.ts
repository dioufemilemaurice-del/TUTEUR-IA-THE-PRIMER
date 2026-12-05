import { describe, expect, it } from 'vitest';

import { KINDS, RECIPES, SUPPLIES, ZONES, kind, stationOf, stationZone } from '../../src/core/world/catalog';
import { act, basketOf, BASKET_SIZE, inside, onGround, openWorld, repairWorld, starterWorld, validateWorld, withTerritories, type WorldState } from '../../src/core/world/engine';
import { TEMPLATES, childN, projectSteps, settleProjects, startProject, suggestIdeas, understandIdea } from '../../src/core/world/build';
import { capabilities, evidenceLadder, readableKinds, recordWorldUse, signWords } from '../../src/core/world/knowledge';
import { checkMission, finishMission, missionLine, nextMission, obtainable } from '../../src/core/world/missions';
import { setInterest, THEME_PROJECT, themeOf } from '../../src/core/world/themes';
import { worldBook } from '../../src/core/world/story';
import { poseFor } from '../../src/core/world/lines';
import { plantFirstFlower } from '../../src/core/world/first';
import { activeAdventure, ADVENTURES, beginAdventure, buildTemplate, chapterStepText, chapterView, nextAdventure, settleAdventure, stepDone } from '../../src/core/world/adventures';
import { worldFor } from '../../src/core/world';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';
import type { LearnerMemory } from '../../src/core/memory/schema';
import { LOCALES } from '../../src/core/types';
import { SKILLS } from '../../src/core/curriculum/skills';

const NOW = new Date(2026, 11, 10, 17, 0);
const later = (days: number) => new Date(2026, 11, 10 + days, 17, 0);

async function learner(locale: 'en-US' | 'fr-FR' | 'es-ES' | 'pt-BR' = 'en-US'): Promise<LearnerMemory> {
  const store = new MemoryStore(new MemoryMap(), () => NOW);
  return store.createLearner({ displayName: 'Ada', ageBand: '4-5', locale });
}
function must(r: ReturnType<typeof act>): WorldState {
  if (!r.ok) throw new Error(`refused: ${r.reason}`);
  return r.world;
}
const take = (w: WorldState, k: string, zone: (typeof ZONES)[number]['id'] = 'garden') => must(act(w, { t: 'take-supply', kind: k, zone }, NOW));
const lastIn = (w: WorldState, k: string) => basketOf(w).filter((e) => e.kind === k).at(-1)!;

describe('world catalogue', () => {
  it('every recipe, supply, seed and producer refers to real kinds', () => {
    for (const r of RECIPES) {
      expect(() => kind(r.makes)).not.toThrow();
      for (const n of r.needs) expect(() => kind(n.kind)).not.toThrow();
    }
    for (const s of SUPPLIES) expect(() => kind(s.kind)).not.toThrow();
    for (const k of KINDS) {
      if (k.becomes) expect(kind(k.becomes).traits).toContain('plant');
      if (k.produces) expect(() => kind(k.produces!.kind)).not.toThrow();
    }
  });
  it('names exist in the four languages', () => {
    for (const k of KINDS) for (const l of ['en', 'fr', 'es', 'pt'] as const) expect(k.name[l].length).toBeGreaterThan(1);
  });
});

describe('world engine', () => {
  it('the starter world is valid', () => {
    expect(validateWorld(starterWorld(NOW))).toEqual([]);
  });

  it('plant → water → grow → harvest → count in the basket', () => {
    let w = take(starterWorld(NOW), 'apple-seed');
    const seed = lastIn(w, 'apple-seed');
    w = must(act(w, { t: 'plant', id: seed.id, zone: 'garden', slot: 2 }, NOW));
    const tree = onGround(w, 'garden').find((e) => e.slot === 2)!;
    expect(tree.kind).toBe('apple-tree');
    // Watered when planted: watering again today is gently refused, not an error.
    expect(act(w, { t: 'water', id: tree.id }, NOW)).toEqual({ ok: false, reason: 'already-today' });
    expect(act(w, { t: 'harvest', id: tree.id }, NOW)).toEqual({ ok: false, reason: 'not-ready' });
    // Days pass: the tree grows on its own, one step per new day, never dies.
    w = openWorld(w, later(1)).world;
    w = must(act(w, { t: 'water', id: tree.id }, later(1)));
    w = openWorld(w, later(2)).world;
    expect(w.entities[tree.id]!.stage).toBe(3);
    const r = act(w, { t: 'harvest', id: tree.id }, later(2));
    expect(r.ok).toBe(true);
    w = must(r);
    expect(basketOf(w).filter((e) => e.kind === 'apple')).toHaveLength(5);
    expect(w.discovered).toContain('apple');
    // Harvesting again the same day is refused; the next day there is fruit again.
    expect(act(w, { t: 'harvest', id: tree.id }, later(2))).toMatchObject({ ok: false });
  });

  it('a long absence never removes or harms anything', () => {
    const w0 = starterWorld(NOW);
    const { world } = openWorld(w0, later(90));
    expect(Object.keys(world.entities).sort()).toEqual(Object.keys(w0.entities).sort());
    for (const e of Object.values(world.entities)) expect(e.stage ?? 0).toBeGreaterThanOrEqual(w0.entities[e.id]!.stage ?? 0);
  });

  it('the basket has a size and says so', () => {
    let w = starterWorld(NOW);
    for (let i = 0; i < BASKET_SIZE; i++) w = take(w, 'apple-seed');
    expect(act(w, { t: 'take-supply', kind: 'apple-seed', zone: 'garden' }, NOW)).toEqual({ ok: false, reason: 'basket-full' });
  });

  it('crafting uses ingredients and makes a new thing; missing ingredients are refused', () => {
    let w = must(act(starterWorld(NOW), { t: 'harvest', id: 'w6' }, NOW)); // 6 planks
    expect(act(w, { t: 'craft', recipe: 'bench', zone: 'garden' }, NOW)).toEqual({ ok: false, reason: 'no-workbench' });
    w = must(act(w, { t: 'craft', recipe: 'bench', zone: 'workshop' }, NOW));
    expect(basketOf(w).filter((e) => e.kind === 'wood')).toHaveLength(3);
    expect(basketOf(w).some((e) => e.kind === 'bench')).toBe(true);
    w = must(act(w, { t: 'craft', recipe: 'bench', zone: 'workshop' }, NOW));
    expect(act(w, { t: 'craft', recipe: 'bench', zone: 'workshop' }, NOW)).toEqual({ ok: false, reason: 'missing-ingredients' });
  });

  it('containers respect capacity; a cart carries its load to another place', () => {
    let w = must(act(starterWorld(NOW), { t: 'harvest', id: 'w6' }, NOW));
    w = must(act(w, { t: 'harvest', id: 'w6' }, NOW)); // 12 planks, basket full
    expect(act(w, { t: 'harvest', id: 'w6' }, NOW)).toEqual({ ok: false, reason: 'basket-full' });
    w = must(act(w, { t: 'craft', recipe: 'wheel', zone: 'workshop' }, NOW));
    w = must(act(w, { t: 'craft', recipe: 'wheel', zone: 'workshop' }, NOW));
    w = must(act(w, { t: 'craft', recipe: 'cart', zone: 'workshop' }, NOW));
    const cart = lastIn(w, 'cart');
    w = must(act(w, { t: 'place', id: cart.id, zone: 'workshop', slot: 3 }, NOW));
    const planks = basketOf(w).filter((e) => e.kind === 'wood').map((e) => e.id);
    w = must(act(w, { t: 'put', ids: planks, into: cart.id }, NOW));
    expect(inside(w, cart.id)).toHaveLength(planks.length);
    w = must(act(w, { t: 'travel', id: cart.id, to: 'garden' }, NOW));
    expect(w.entities[cart.id]!.zone).toBe('garden');
    expect(inside(w, cart.id).every((e) => e.zone === 'garden')).toBe(true);
    expect(validateWorld(w)).toEqual([]);
  });

  it('things can only be placed where they belong', () => {
    const w = take(starterWorld(NOW), 'apple-seed');
    expect(act(w, { t: 'plant', id: lastIn(w, 'apple-seed').id, zone: 'library', slot: 0 }, NOW)).toEqual({ ok: false, reason: 'wrong-place' });
    expect(act(w, { t: 'plant', id: lastIn(w, 'apple-seed').id, zone: 'garden', slot: 1 }, NOW)).toEqual({ ok: false, reason: 'slot-taken' });
  });

  it('signs take short words only', () => {
    let w = starterWorld(NOW);
    w = must(act(w, { t: 'write', id: 'w3', text: 'sam' }, NOW));
    expect(w.entities.w3!.label).toBe('sam');
    expect(act(w, { t: 'write', id: 'w3', text: '<script>' }, NOW)).toEqual({ ok: false, reason: 'bad-text' });
    expect(act(w, { t: 'write', id: 'w3', text: 'a b c d' }, NOW)).toEqual({ ok: false, reason: 'bad-text' });
  });

  it('repair keeps what it can from a damaged save', () => {
    const w = starterWorld(NOW);
    const broken = JSON.parse(JSON.stringify(w));
    broken.entities.w2.slot = 1; // clash with the apple tree
    broken.entities.zz = { id: 'zz', kind: 'unicorn-from-the-future', zone: 'garden', slot: 3, by: 'child', at: '' };
    broken.entities.w9 = { id: 'w9', kind: 'apple', zone: 'garden', slot: null, in: 'gone', by: 'child', at: '' };
    const fixed = repairWorld(broken, NOW);
    expect(validateWorld(fixed)).toEqual([]);
    expect(fixed.entities.zz).toBeUndefined();
    expect(fixed.entities.w2).toBeDefined();
    expect(repairWorld(null, NOW).entities.w1).toBeDefined();
    expect(fixed.seq).toBeGreaterThan(9);
  });

  it('is deterministic: the same actions give the same world', () => {
    const run = () => {
      let w = take(starterWorld(NOW), 'flower-seed');
      w = must(act(w, { t: 'plant', id: lastIn(w, 'flower-seed').id, zone: 'garden', slot: 0 }, NOW));
      return w;
    };
    expect(run()).toEqual(run());
  });

  it('world state survives saving and loading the learner', async () => {
    const store = new MemoryStore(new MemoryMap(), () => NOW);
    const m = await store.createLearner({ displayName: 'Ada', ageBand: '4-5', locale: 'en-US' });
    const w = take(worldFor(m, NOW).world, 'dino');
    await store.saveLearner({ ...m, world: w });
    const back = await store.loadLearner(m.profile.id);
    expect(back!.world).toEqual(w);
    expect(worldFor(back!, NOW).isNew).toBe(false);
  });
});

describe('knowledge to action', () => {
  it('a newcomer counts small numbers; skills widen what Leon asks', async () => {
    const m = await learner();
    expect(capabilities(m).countUpTo).toBe(5);
    const m2 = { ...m, skills: { ...m.skills, 'math.count.to10': { ...m.skills['math.count.to10']!, status: 'mastered' as const, attempts: 9 } } };
    expect(capabilities(m2).countUpTo).toBe(10);
  });

  it('signs are never locked: non-readers get shared-writing words', async () => {
    const s = signWords(await learner('fr-FR'));
    expect(s.shared).toBe(true);
    expect(s.words.length).toBeGreaterThan(2);
  });

  it('using a skill in the world is recorded as world evidence (assisted after a retry)', async () => {
    const m = await learner();
    const a = recordWorldUse(m, { skillId: 'math.count.to5', missionId: 'x', template: 'gather', tries: 1, right: true, at: NOW });
    expect(a.skills['math.count.to5']!.independentCorrect).toBe(1);
    expect(evidenceLadder(a, 'math.count.to5')).toContain('used-in-world');
    const b = recordWorldUse(m, { skillId: 'math.count.to5', missionId: 'y', template: 'gather', tries: 2, right: true, at: NOW });
    expect(b.skills['math.count.to5']!.assistedCorrect).toBe(1);
    expect(b.skills['math.count.to5']!.independentCorrect).toBe(0);
    expect(evidenceLadder(b, 'math.count.to5')).not.toContain('used-in-world');
    const c = recordWorldUse(m, { skillId: 'not.a.skill', missionId: 'z', template: 'gather', tries: 1, right: true, at: NOW });
    expect(c).toBe(m);
  });
});

describe('missions', () => {
  it('a newcomer gets a feasible counting mission, sized to them, with a reason', async () => {
    const m = await learner();
    const w = starterWorld(NOW);
    const ms = nextMission(m, w, NOW, { canHear: true, seed: 7 })!;
    expect(ms.template).toBe('gather');
    expect(ms.n!).toBeGreaterThanOrEqual(2);
    expect(ms.n!).toBeLessThanOrEqual(5);
    expect(obtainable(w, ms.item, ms.n!)).toBe(true);
    expect(['first-step', 'learning', 'review', 'use-it']).toContain(ms.reason);
    for (const l of LOCALES) expect(missionLine(ms, l)).toMatch(/\d/);
  });

  it('interests change the objects, not the skill', async () => {
    const m = await learner();
    const dino = setInterest(m, 'dinosaurs', 'learner', NOW);
    expect(themeOf(dino)).toBe('dinosaurs');
    const a = nextMission(m, starterWorld(NOW), NOW, { canHear: true, seed: 3 })!;
    const b = nextMission(dino, starterWorld(NOW), NOW, { canHear: true, seed: 3 })!;
    expect(a.skillId).toBe(b.skillId);
    expect(a.item).not.toBe(b.item);
    expect(b.item).toMatch(/dino/);
  });

  it('checks are deterministic and finishing gives a real reward', async () => {
    const m = await learner();
    let w = starterWorld(NOW);
    const ms = nextMission(m, w, NOW, { canHear: false, seed: 11, only: 'gather' })!;
    expect(checkMission(ms, { given: ms.n! - 1 })).toBe(false);
    expect(checkMission(ms, { given: ms.n! })).toBe(true);
    w = must(act(w, { t: 'harvest', id: 'w1' }, NOW));
    const given = basketOf(w).filter((e) => e.kind === ms.item).slice(0, ms.n!).map((e) => e.id);
    const before = basketOf(w).length;
    const r = finishMission(m, w, ms, { right: true, tries: 1, givenIds: given }, NOW);
    expect(basketOf(r.world).length).toBe(before - given.length + 1);
    expect(r.giftId).not.toBeNull();
    expect(r.world.done!.at(-1)!.outcome).toBe('independent');
    expect(r.memory.episodes.at(-1)!.provider).toBe('world');
    // Not yet: nothing taken away, nothing given, no penalty beyond the honest observation.
    const nr = finishMission(m, w, ms, { right: false, tries: 2, givenIds: given }, NOW);
    expect(basketOf(nr.world).length).toBe(before);
    expect(nr.giftId).toBeNull();
    // The pilot summary carries world counts only (no items, words or dates).
    const { pilotSummary } = await import('../../src/core/analytics/pilot');
    const sum = pilotSummary([], { ...r.memory, world: r.world }, NOW, '0.11.0');
    expect(sum.world).toEqual({ missions: 1, independent: 1, assisted: 0, notYet: 0, projectsDone: 0, skillsUsedInWorld: 1 });
  });

  it('does not repeat the same mission back to back', async () => {
    const m = await learner();
    let w = starterWorld(NOW);
    const ms = nextMission(m, w, NOW, { canHear: true, seed: 1 })!;
    w = finishMission(m, w, ms, { right: true, tries: 1, givenIds: [] }, NOW).world;
    const again = nextMission(m, w, NOW, { canHear: true, seed: 1 });
    expect(again === null || again.template !== ms.template || again.skillId !== ms.skillId).toBe(true);
  });

  it('is reproducible with a seed', async () => {
    const m = await learner();
    expect(nextMission(m, starterWorld(NOW), NOW, { canHear: true, seed: 42 })).toEqual(nextMission(m, starterWorld(NOW), NOW, { canHear: true, seed: 42 }));
  });
});

describe('speak & build', () => {
  it('understands ideas in four languages', () => {
    expect(understandIdea('Léon, je veux construire un parc de dinosaures')[0]!.template.id).toBe('dino-park');
    expect(understandIdea('I want to build a castle')[0]!.template.id).toBe('castle');
    expect(understandIdea('quiero hacer un cohete')[0]!.template.id).toBe('rocket');
    expect(understandIdea('quero um barco pirata')[0]!.template.id).toBe('sea-trip');
    expect(understandIdea('Je veux écrire une histoire')[0]!.template.id).toBe('story-book');
  });

  it('is honest when it does not understand', async () => {
    expect(understandIdea('je veux un ordinateur quantique')).toEqual([]);
    expect(suggestIdeas(setInterest(await learner(), 'space', 'learner', NOW))[0]!.theme).toBe('space');
  });

  it('a project is sized to the child and progresses from the world itself', async () => {
    const m = await learner();
    let w = starterWorld(NOW);
    const s = startProject(m, w, 'dino-park', NOW)!;
    w = s.world;
    expect(childN(m, { maxN: 4 } as never)).toBe(3);
    let steps = projectSteps(w, s.project);
    expect(steps.map((x) => x.done)).toEqual([false, false, false, false]);
    // Three dinosaurs placed in the garden complete step 2.
    for (const slot of [0, 2, 3]) {
      w = take(w, 'dino');
      w = must(act(w, { t: 'place', id: lastIn(w, 'dino').id, zone: 'garden', slot }, NOW));
    }
    steps = projectSteps(w, s.project);
    expect(steps[1]).toMatchObject({ have: 3, need: 3, done: true });
    // Fences and a bench from the workshop, then a sign.
    w = must(act(w, { t: 'harvest', id: 'w6' }, NOW));
    w = must(act(w, { t: 'harvest', id: 'w6' }, NOW));
    for (let i = 0; i < 3; i++) w = must(act(w, { t: 'craft', recipe: 'fence', zone: 'workshop' }, NOW));
    w = must(act(w, { t: 'craft', recipe: 'bench', zone: 'workshop' }, NOW));
    for (const k of ['fence', 'fence', 'fence', 'bench']) {
      const slot = [5, 7, 8, 10, 11].find((x) => !onGround(w, 'garden').some((e) => e.slot === x))!;
      w = must(act(w, { t: 'place', id: lastIn(w, k).id, zone: 'garden', slot }, NOW));
    }
    w = must(act(w, { t: 'write', id: 'w3', text: 'Rex' }, NOW));
    const done = settleProjects(w, NOW);
    expect(done.finished).toEqual([s.project.id]);
    expect(done.world.projects![0]!.doneAt).toBeDefined();
    // Starting the same template again returns the open one, not a duplicate.
    expect(startProject(m, s.world, 'dino-park', NOW)!.project.id).toBe(s.project.id);
  });

  it('a book about my world tells only what is really there', async () => {
    let w = starterWorld(NOW);
    expect(worldBook(w, 'fr-FR', NOW, { teacherName: 'Léon' })).not.toBeNull();
    w = must(act(w, { t: 'write', id: 'w3', text: 'ami' }, NOW));
    const b = worldBook(w, 'fr-FR', NOW, { teacherName: 'Léon' })!;
    const text = b.pages.map((p) => p.text).join(' ');
    expect(text).toContain('1 pommier');
    expect(text).toContain('« ami »');
    expect(text).not.toMatch(/dinosaure|fusée/);
    w = must(act(w, { t: 'add-book', storyId: b.id, title: b.title }, NOW));
    const shelf = onGround(w, 'library').find((e) => e.kind === 'shelf')!;
    expect(inside(w, shelf.id).map((e) => e.storyId)).toEqual([b.id]);
    expect(act(w, { t: 'add-book', storyId: b.id, title: b.title }, NOW)).toMatchObject({ ok: false });
  });
});

/** Every skill practised and mastered: everything unlocked (for mission coverage). */
function expert(m: LearnerMemory): LearnerMemory {
  const base = Object.values(m.skills)[0]!;
  const skills = Object.fromEntries(SKILLS.map((d) => [d.id, { ...base, ...m.skills[d.id], skillId: d.id, status: 'mastered' as const, attempts: 6, independentCorrect: 5, pKnown: 0.97 }]));
  return { ...m, skills };
}

describe('territories (v0.12)', () => {
  it('a new world has all nine places, each with something to do', () => {
    const w = starterWorld(NOW);
    expect(validateWorld(w)).toEqual([]);
    for (const z of ZONES) expect(onGround(w, z.id).length + SUPPLIES.filter((s) => s.zone === z.id).length).toBeGreaterThan(0);
    for (const k of ['toy-chest', 'bed', 'stall', 'oven', 'pine-tree', 'berry-bush', 'stage-floor', 'sand-pile']) expect(Object.values(w.entities).some((e) => e.kind === k)).toBe(true);
  });

  it('an older world gains the new places without losing or moving anything', () => {
    const old = starterWorld(NOW);
    const entities = Object.fromEntries(Object.entries(old.entities).filter(([, e]) => ['garden', 'workshop', 'library', 'harbour'].includes(e.zone)));
    const before: WorldState = { ...old, entities, seq: 9 };
    const after = repairWorld(JSON.parse(JSON.stringify(before)), NOW);
    expect(validateWorld(after)).toEqual([]);
    for (const [id, e] of Object.entries(before.entities)) expect(after.entities[id]).toEqual(e);
    expect(Object.values(after.entities).some((e) => e.kind === 'oven')).toBe(true);
    expect(after.seq).toBeGreaterThanOrEqual(18);
    // Idempotent.
    expect(withTerritories(after, NOW)).toBe(after);
  });

  it('a starter whose spot is taken goes to a free spot, never over the child’s thing', () => {
    const base = starterWorld(NOW);
    const entities = Object.fromEntries(Object.entries(base.entities).filter(([, e]) => e.kind !== 'oven'));
    entities.mine = { id: 'mine', kind: 'sign', zone: 'village', slot: 2, by: 'child', at: '' };
    const w = withTerritories({ ...base, entities }, NOW);
    const oven = Object.values(w.entities).find((e) => e.kind === 'oven')!;
    expect(oven.slot).not.toBe(2);
    expect(w.entities.mine!.slot).toBe(2);
    expect(validateWorld(w)).toEqual([]);
  });

  it('recipes are made at their station, in its place', () => {
    for (const r of RECIPES) expect(kind(stationOf(r)).traits).toContain('station');
    let w = starterWorld(NOW);
    for (let i = 0; i < 3; i++) w = take(w, 'wheat-seed');
    const wheat = RECIPES.find((r) => r.makes === 'bread')!;
    expect(stationZone(stationOf(wheat))).toBe('village');
    // Bread needs wheat: grow it first.
    const spot = [...Array(12).keys()].find((x) => !onGround(w, 'garden').some((e) => e.slot === x))!;
    w = must(act(w, { t: 'plant', id: lastIn(w, 'wheat-seed').id, zone: 'garden', slot: spot }, NOW));
    for (let d = 1; d <= 3; d++) w = openWorld(w, later(d)).world;
    const plant = onGround(w, 'garden').find((e) => e.kind === 'wheat-plant')!;
    w = must(act(w, { t: 'harvest', id: plant.id }, later(3)));
    expect(basketOf(w).filter((e) => e.kind === 'wheat').length).toBeGreaterThanOrEqual(wheat.needs.find((n) => n.kind === 'wheat')!.count);
    const r1 = act(w, { t: 'craft', recipe: wheat.id, zone: 'workshop' }, later(3));
    expect(r1.ok ? null : r1.reason).toBe('no-station');
    w = must(act(w, { t: 'craft', recipe: wheat.id, zone: 'village' }, later(3)));
    expect(basketOf(w).some((e) => e.kind === 'bread')).toBe(true);
  });

  it('stations Leon put down cannot be removed', () => {
    const w = starterWorld(NOW);
    const oven = Object.values(w.entities).find((e) => e.kind === 'oven')!;
    const r = act(w, { t: 'remove', id: oven.id }, NOW);
    expect(r.ok).toBe(false);
  });

  it('drawing in the sand: known shapes only, on a free spot', () => {
    let w = starterWorld(NOW);
    const free = [...Array(12).keys()].find((s) => !onGround(w, 'beach').some((e) => e.slot === s))!;
    w = must(act(w, { t: 'draw', zone: 'beach', slot: free, shape: 'star' }, NOW));
    const d = onGround(w, 'beach').find((e) => e.kind === 'sand-drawing')!;
    expect(d.label).toBe('star');
    expect(act(w, { t: 'draw', zone: 'beach', slot: free, shape: 'star' }, NOW).ok).toBe(false);
    expect(act(w, { t: 'draw', zone: 'beach', slot: (free + 1) % 12, shape: '<script>' }, NOW).ok).toBe(false);
    expect(act(w, { t: 'draw', zone: 'garden', slot: 11, shape: 'star' }, NOW).ok).toBe(false);
  });

  it('a child’s drawing hangs once, in the house', () => {
    let w = starterWorld(NOW);
    const free = [...Array(12).keys()].find((s) => !onGround(w, 'house').some((e) => e.slot === s))!;
    w = must(act(w, { t: 'hang', drawingId: 'drawing-abc', zone: 'house', slot: free }, NOW));
    expect(onGround(w, 'house').find((e) => e.kind === 'picture')!.drawingId).toBe('drawing-abc');
    expect(act(w, { t: 'hang', drawingId: 'drawing-abc', zone: 'house', slot: (free + 1) % 12 }, NOW).ok).toBe(false);
    expect(act(w, { t: 'hang', drawingId: '../../etc', zone: 'house', slot: (free + 1) % 12 }, NOW).ok).toBe(false);
  });

  it('a show needs something on the stage', () => {
    let w = starterWorld(NOW);
    const stage = Object.values(w.entities).find((e) => e.kind === 'stage-floor')!;
    const r0 = act(w, { t: 'perform', stage: stage.id }, NOW);
    expect(r0.ok ? null : r0.reason).toBe('nothing-on-stage');
    w = take(w, 'drum', 'stage');
    w = must(act(w, { t: 'put', ids: [lastIn(w, 'drum').id], into: stage.id }, NOW));
    const r = act(w, { t: 'perform', stage: stage.id }, NOW);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.events[0]).toMatchObject({ e: 'performed', kinds: ['drum'] });
  });
});

describe('territory missions', () => {
  it('a newcomer reads nothing yet; a reader gets objects whose names they can decode', async () => {
    const m = await learner('fr-FR');
    expect(readableKinds(m)).toEqual([]);
    const r = readableKinds(expert(m));
    expect(r.length).toBeGreaterThan(3);
    for (const x of r) expect(x.word).toMatch(/^\p{L}+$/u);
  });

  it('the order card shows a word and asks for a picture (the word is never in the spoken line)', async () => {
    const m = expert(await learner('fr-FR'));
    const ms = nextMission(m, starterWorld(NOW), NOW, { canHear: true, seed: 3, only: 'order' })!;
    expect(ms.friend).toBe('bao');
    expect(ms.choices).toContain(ms.answer);
    expect(new Set(ms.choices).size).toBe(ms.choices!.length);
    expect(missionLine(ms, 'fr-FR')).not.toContain(ms.words![0]);
    expect(checkMission(ms, { given: 0, choice: ms.answer })).toBe(true);
    expect(checkMission(ms, { given: 0, choice: ms.choices!.find((c) => c !== ms.answer) })).toBe(false);
  });

  it('forest and beach missions use the right skills and have the answer among the choices', async () => {
    const m = expert(await learner());
    const w = starterWorld(NOW);
    for (const [only, skill] of [['make-ten', 'math.bonds.to10'], ['doubles', 'math.doubles.to10'], ['skip-count', 'math.skip.']] as const) {
      for (const seed of [1, 2, 3, 4, 5]) {
        const ms = nextMission(m, w, NOW, { canHear: true, seed, only })!;
        expect(ms.template).toBe(only);
        expect(ms.skillId.startsWith(skill)).toBe(true);
        expect(ms.choices).toContain(ms.answer);
        if (only === 'make-ten') expect(ms.a! + (ms.answer as number)).toBe(10);
        if (only === 'doubles') expect(ms.answer).toBe(2 * ms.a!);
        if (only === 'skip-count') expect(ms.answer).toBe(ms.a! * ms.b!);
        for (const l of LOCALES) expect(missionLine(ms, l).length).toBeGreaterThan(10);
      }
    }
  });

  it('new missions are reproducible with a seed', async () => {
    const m = expert(await learner());
    const w = starterWorld(NOW);
    const a = nextMission(m, w, NOW, { canHear: true, seed: 42 });
    const b = nextMission(m, w, NOW, { canHear: true, seed: 42 });
    expect(a).toEqual(b);
  });
});

describe('adventure chapters', () => {
  const ep = (math: boolean, endedAt: Date) => ({ id: `ep${endedAt.getTime()}${math}`, lessonId: 'l', skillIds: [math ? 'math.count.to5' : 'read.fr.unit1'], startedAt: endedAt.toISOString(), endedAt: endedAt.toISOString(), completed: true, explanations: [], observations: [], summary: { independentCorrect: 1, assistedCorrect: 0, incorrect: 0, uncertain: 0, struggledWith: [] } }) as never;

  it('chapters come one at a time, in order, and begin once', () => {
    const b = beginAdventure(starterWorld(NOW), NOW);
    expect(b.state!.id).toBe(ADVENTURES[0]!.id);
    expect(beginAdventure(b.world, later(1)).world).toBe(b.world);
  });

  it('only what happened after the chapter began counts; a not-yet never ticks a step', async () => {
    const m0 = await learner();
    const w0 = beginAdventure(starterWorld(NOW), NOW).world;
    const m = { ...m0, episodes: [ep(false, later(-1))] };
    const w = { ...w0, done: [{ id: 'x', template: 'gather', skillId: 'math.count.to5', at: later(1).toISOString(), outcome: 'not-yet' as const }] };
    expect(chapterView(m, w, activeAdventure(w)!)!.done).toEqual([false, false, false, false, false]);
    expect(settleAdventure(m, w, later(1)).finished).toBeNull();
  });

  it('the reference chapter ends with a conclusion and a keepsake, then the next begins', async () => {
    const m0 = await learner();
    let w = beginAdventure(starterWorld(NOW), NOW).world;
    const m = { ...m0, episodes: [ep(false, later(1)), ep(true, later(1))] };
    w = { ...w, done: [{ id: 'x', template: 'gather', skillId: 'math.count.to5', at: later(1).toISOString(), outcome: 'assisted' }] };
    w = { ...w, projects: [{ id: 'p1', template: 'flower-garden', zone: 'garden', baseline: {}, counts: {}, startedAt: later(1).toISOString(), doneAt: later(2).toISOString() }] };
    const v = chapterView(m, w, activeAdventure(w)!)!;
    expect(v.current).toBe(4); // the book is missing
    w = must(act(w, { t: 'add-book', storyId: 'mybook-1', title: 'Mon jardin' }, later(2)));
    const s = settleAdventure(m, w, later(2));
    expect(s.finished!.id).toBe('garden-book');
    const st = s.world.adventures!.find((a) => a.id === 'garden-book')!;
    expect(st.doneAt).toBeDefined();
    expect(s.world.entities[st.keepsakeId!]!.kind).toBe('trophy');
    expect(validateWorld(s.world)).toEqual([]);
    // Settling again changes nothing; the next chapter is proposed.
    expect(settleAdventure(m, s.world, later(3)).finished).toBeNull();
    expect(beginAdventure(s.world, later(3)).state!.id).toBe(ADVENTURES[1]!.id);
  });

  it('things made count from the log, so giving them away later does not undo the step', async () => {
    const m = await learner();
    let w = starterWorld(NOW);
    const st = { id: 'big-show', startedAt: NOW.toISOString() };
    const step = { t: 'make' as const, kind: 'puppet', count: 1, zone: 'workshop' as const };
    expect(stepDone(m, w, st, step)).toBe(false);
    w = must(act(w, { t: 'harvest', id: 'w6' }, NOW));
    w = { ...w, entities: { ...w.entities, f1: { id: 'f1', kind: 'flower', zone: 'garden', slot: null, in: 'basket', by: 'child', at: NOW.toISOString() } } };
    w = must(act(w, { t: 'craft', recipe: 'puppet', zone: 'workshop' }, later(1)));
    expect(stepDone(m, w, st, step)).toBe(true);
    const puppet = lastIn(w, 'puppet');
    const entities = { ...w.entities };
    delete entities[puppet.id];
    expect(stepDone(m, { ...w, entities }, st, step)).toBe(true);
  });

  it('chapter state survives repair; junk is dropped; when all are finished, the world stays open', () => {
    const w = starterWorld(NOW);
    const all = { ...w, adventures: [...ADVENTURES.map((a) => ({ id: a.id, startedAt: NOW.toISOString(), doneAt: NOW.toISOString() })), { nope: 1 } as never] };
    const r = repairWorld(JSON.parse(JSON.stringify(all)), NOW);
    expect(r.adventures!.length).toBe(ADVENTURES.length);
    expect(nextAdventure(r)).toBeNull();
    expect(beginAdventure(r, NOW).state).toBeNull();
    for (const a of ADVENTURES) for (const l of LOCALES) {
      expect(a.title[l.slice(0, 2) as 'en']).toBeTruthy();
      for (const s of a.steps) expect(chapterStepText(s, l).length).toBeGreaterThan(5);
      if (a.steps.some((s) => s.t === 'build')) for (const s of a.steps) if (s.t === 'build') expect(s.template === 'theme' || TEMPLATES.some((t) => t.id === s.template)).toBe(true);
    }
  });
});

describe('illustrated world book', () => {
  it('pages show the child’s real things: sand drawings, framed drawings, shows, chapters', () => {
    let w = starterWorld(NOW);
    const free = (z: 'beach' | 'house') => [...Array(12).keys()].find((s) => !onGround(w, z).some((e) => e.slot === s))!;
    w = must(act(w, { t: 'draw', zone: 'beach', slot: free('beach'), shape: 'heart' }, NOW));
    w = must(act(w, { t: 'hang', drawingId: 'drawing-1', zone: 'house', slot: free('house') }, NOW));
    const stage = Object.values(w.entities).find((e) => e.kind === 'stage-floor')!;
    w = take(w, 'hat', 'stage');
    w = must(act(w, { t: 'put', ids: [lastIn(w, 'hat').id], into: stage.id }, NOW));
    w = must(act(w, { t: 'perform', stage: stage.id }, NOW));
    w = { ...w, adventures: [{ id: 'big-show', startedAt: NOW.toISOString(), doneAt: NOW.toISOString() }] };
    const b = worldBook(w, 'fr-FR', NOW, { teacherName: 'Léon' })!;
    const text = b.pages.map((p) => p.text).join(' ');
    expect(text).toContain('un cœur dans le sable');
    expect(text).toContain('chapeau');
    expect(text).toContain('Le grand spectacle');
    expect(b.pages.find((p) => p.sprite?.id === 'picture')!.sprite!.drawingId).toBe('drawing-1');
    expect(b.pages.every((p) => p.picture)).toBe(true);
    expect(b.pages.length).toBeLessThanOrEqual(11);
  });
});

describe('deep personalisation (§18)', () => {
  it('two children at the same level get different big projects and book titles', async () => {
    const a = setInterest(await learner('fr-FR'), 'dinosaurs', 'learner', NOW);
    const b = setInterest(await learner('fr-FR'), 'space', 'learner', NOW);
    expect(buildTemplate(a, 'theme')).toBe('dino-park');
    expect(buildTemplate(b, 'theme')).toBe('rocket');
    for (const t of Object.values(THEME_PROJECT)) expect(TEMPLATES.some((x) => x.id === t)).toBe(true);
    let w = starterWorld(NOW);
    w = must(act(w, { t: 'write', id: 'w3', text: 'ami' }, NOW));
    expect(worldBook(w, 'fr-FR', NOW, { teacherName: 'Léon', theme: 'dinosaurs' })!.title).toBe('Le journal de mon parc');
    expect(worldBook(w, 'fr-FR', NOW, { teacherName: 'Léon', theme: 'castles' })!.title).toBe('L’histoire de mon royaume');
  });
});

describe('Leon reacts', () => {
  it('celebrates discoveries and shows, thinks on a refusal, never scolds', () => {
    expect(poseFor([{ e: 'performed', id: 'x', kinds: ['drum'] }])).toBe('celebrate');
    expect(poseFor([{ e: 'crafted', id: 'x', kind: 'fence' }])).toBe('encourage');
    expect(poseFor([], true)).toBe('think');
    expect(poseFor([])).toBe('idle');
  });
});

describe('first creation', () => {
  it('plants a first flower that stays and grows', () => {
    const r = plantFirstFlower(starterWorld(NOW), NOW)!;
    const e = r.world.entities[r.id]!;
    expect(e.kind).toBe('flower-plant');
    expect(e.by).toBe('child');
    expect(validateWorld(r.world)).toEqual([]);
    const next = openWorld(r.world, later(1)).world;
    expect(next.entities[r.id]!.stage).toBeGreaterThan(e.stage ?? 0);
  });
});
