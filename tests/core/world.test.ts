import { describe, expect, it } from 'vitest';

import { KINDS, RECIPES, SUPPLIES, kind } from '../../src/core/world/catalog';
import { act, basketOf, BASKET_SIZE, inside, onGround, openWorld, repairWorld, starterWorld, validateWorld, type WorldState } from '../../src/core/world/engine';
import { childN, projectSteps, settleProjects, startProject, suggestIdeas, understandIdea } from '../../src/core/world/build';
import { capabilities, evidenceLadder, recordWorldUse, signWords } from '../../src/core/world/knowledge';
import { checkMission, finishMission, missionLine, nextMission, obtainable } from '../../src/core/world/missions';
import { setInterest, themeOf } from '../../src/core/world/themes';
import { worldBook } from '../../src/core/world/story';
import { worldFor } from '../../src/core/world';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';
import type { LearnerMemory } from '../../src/core/memory/schema';
import { LOCALES } from '../../src/core/types';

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
const take = (w: WorldState, k: string, zone: 'garden' | 'workshop' | 'harbour' = 'garden') => must(act(w, { t: 'take-supply', kind: k, zone }, NOW));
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
