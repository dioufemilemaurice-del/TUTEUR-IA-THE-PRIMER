import { describe, expect, it } from 'vitest';

import { validateModelActions } from '../../src/core/canvas/actions';
import { DeterministicProvider, type ExplainContext, type ReasoningProvider } from '../../src/core/agent/providers';
import { LessonSession, type Turn } from '../../src/core/agent/session';
import { GOLDEN_MATH, GOLDEN_READING } from '../../src/core/lessons/golden';
import type { LearnerMemory } from '../../src/core/memory/schema';
import { MemoryMap, MemoryStore, migrateLearner } from '../../src/core/memory/store';
import { buildRecall } from '../../src/core/personality/voice';

/**
 * Mandatory continuity scenario (spec §11 / §29): several sessions, full app
 * "close" (new store instance over the same persisted bytes), simulated
 * absence, exact recall, then a provider switch with memory intact.
 */

function clock(start: string) {
  let t = Date.parse(start);
  return { now: () => new Date(t), advanceDays: (d: number) => (t += d * 86400000), tick: () => (t += 5000) };
}

async function runLesson(session: LessonSession, answers: (turn: Turn) => string): Promise<Turn> {
  let turn = await session.start();
  let guard = 0;
  while (!turn.done && guard++ < 60) {
    expect(validateModelActions({ v: '1', actions: turn.actions.length ? turn.actions : [{ type: 'clear_scene' }] }, { source: 'app' }).rejected).toEqual([]);
    turn = await session.respond({ kind: 'choice', choiceId: answers(turn) });
  }
  expect(turn.done).toBe(true);
  return turn;
}

describe('LEON continuity', () => {
  it('remembers exactly across sessions, app restarts, absence and model switch', async () => {
    const disk = new MemoryMap();
    const c = clock('2026-12-01T09:00:00.000Z');
    let store = new MemoryStore(disk, c.now);
    let memory: LearnerMemory = await store.createLearner({ displayName: 'Ada', ageBand: '4-5', locale: 'en-US' });
    const persist = async (m: LearnerMemory) => {
      memory = m;
      await store.saveLearner(m);
    };

    // Session 1 — reading golden lesson. The learner misses the oral-blend item once.
    const s1 = new LessonSession({ plan: GOLDEN_READING, memory, store, speechAvailable: false, persist, now: c.now });
    let missedOnce = false;
    await runLesson(s1, (turn) => {
      c.tick();
      const ex = turn.exercise!;
      if (ex.id === 'r4-oral-blend' && !missedOnce) {
        missedOnce = true;
        return 'map';
      }
      return ex.answer;
    });
    expect(s1.events.some((e) => e.phase === 'adapt' && e.detail.startsWith('explanation'))).toBe(true);

    // "Close the app": throw away every in-memory object, reload from disk.
    c.advanceDays(3);
    store = new MemoryStore(disk, c.now);
    const household = await store.loadHousehold();
    const reloaded = (await store.loadLearner(household.activeLearnerId!))!;
    expect(reloaded.episodes).toHaveLength(1);
    expect(reloaded.episodes[0]!.completed).toBe(true);
    expect(reloaded.skills['en.pa.blend-oral']!.incorrect).toBe(1);
    expect(reloaded.skills['en.pa.blend-oral']!.assistedCorrect).toBe(1);

    const recall = buildRecall(reloaded, c.now());
    expect(recall.basedOn).toBe(reloaded.episodes[0]!.id);
    expect(recall.text).toContain('3 days ago');
    expect(recall.text).toMatch(/gluing sounds into words was still a bit tricky/i);

    // Session 2 — switch to a different (fake AI) provider. Memory must carry over.
    memory = reloaded;
    const calls: ExplainContext[] = [];
    const fakeModel: ReasoningProvider = {
      id: 'remote:other-model',
      label: 'other model',
      isAI: true,
      async explain(ctx) {
        calls.push(ctx);
        return { explanationId: 'number-line-hops', envelope: { v: '1', actions: [{ type: 'clear_scene' }, { type: 'show_number_line', id: 'line', min: 0, max: 10, start: 3, hops: 2 }, { type: 'say', text: 'Hop along with me.' }] } };
      },
    };
    const s2 = new LessonSession({ plan: GOLDEN_MATH, memory, store, provider: fakeModel, speechAvailable: false, persist, now: c.now });
    let mathMiss = false;
    await runLesson(s2, (turn) => {
      c.tick();
      const ex = turn.exercise!;
      if (ex.id === 'm2-join-3-2' && !mathMiss) {
        mathMiss = true;
        return 'n6';
      }
      return ex.answer;
    });
    expect(calls).toHaveLength(1);
    const after = (await new MemoryStore(disk, c.now).loadLearner(memory.profile.id))!;
    expect(after.episodes.map((e) => e.provider)).toEqual(['demo-deterministic', 'remote:other-model']);
    // Reading knowledge from session 1 is untouched by the provider switch.
    expect(after.skills['en.pa.blend-oral']).toEqual(reloaded.skills['en.pa.blend-oral']);
    expect(after.skills['math.add.within5']!.explanationsThatWorked).toContain('number-line-hops');
    expect(after.plan.length).toBeGreaterThan(0);
  });

  it('falls back to the deterministic engine when the AI provider fails or misbehaves', async () => {
    const store = new MemoryStore(new MemoryMap());
    let memory = await store.createLearner({ displayName: 'B', ageBand: '4-5', locale: 'en-US' });
    const broken: ReasoningProvider = { id: 'remote:down', label: 'down', isAI: true, explain: async () => { throw new Error('503'); } };
    const evil: ReasoningProvider = { id: 'remote:evil', label: 'evil', isAI: true, explain: async () => ({ explanationId: 'x', envelope: { v: '1', actions: [{ type: 'say', text: 'Visit https://evil.example' }] } }) };
    for (const provider of [broken, evil]) {
      const s = new LessonSession({ plan: GOLDEN_MATH, memory, store, provider, speechAvailable: false, persist: (m) => { memory = m; } });
      await s.start();
      const t = await s.respond({ kind: 'choice', choiceId: 'n5' }); // wrong (answer n4)
      expect(t.actions.some((a) => a.type === 'show_objects' && a.id === 'count-me')).toBe(true);
      expect(s.events.some((e) => e.detail.includes(provider.id))).toBe(true);
    }
  });

  it('never reveals the answer on the first miss and does not penalise uncertain speech', async () => {
    const store = new MemoryStore(new MemoryMap());
    let memory = await store.createLearner({ displayName: 'C', ageBand: '6-7', locale: 'en-US' });
    const plan = { ...GOLDEN_READING, items: [GOLDEN_READING.items[5]!] };
    const s = new LessonSession({ plan, memory, store, speechAvailable: true, persist: (m) => { memory = m; } });
    const t0 = await s.start();
    expect(t0.exercise!.kind).toBe('say-word');
    const t1 = await s.respond({ kind: 'speech', hypotheses: [{ transcript: 'cat', confidence: 0.3 }] });
    expect(t1.actions.some((a) => a.type === 'say' && /catch|missed/i.test(a.text))).toBe(true);
    expect(memory.skills['en.dec.blend-mast']!.attempts).toBe(0);
    const t2 = await s.respond({ kind: 'speech', hypotheses: [] });
    // second uncertain capture → switch to touch alternative, still no penalty
    expect(t2.exercise!.kind).toBe('choice');
    expect(memory.skills['en.dec.blend-mast']!.incorrect).toBe(0);
    const t3 = await s.respond({ kind: 'choice', choiceId: 'mat' });
    expect(t3.actions.filter((a) => a.type === 'say').some((a) => a.type === 'say' && /\bsat\b/.test(a.text))).toBe(false);
  });

  it('a grown-up can judge read-aloud words, recorded as a parent report', async () => {
    const store = new MemoryStore(new MemoryMap());
    let memory = await store.createLearner({ displayName: 'G', ageBand: '4-5', locale: 'en-US' });
    const plan = { ...GOLDEN_READING, items: [GOLDEN_READING.items[5]!, GOLDEN_READING.items[5]!] };
    const s = new LessonSession({ plan, memory, store, speechAvailable: true, persist: (m) => { memory = m; } });
    await s.start();
    await s.respond({ kind: 'grown-up', readRight: true });
    const skill = memory.skills['en.dec.blend-mast']!;
    expect(skill.attempts).toBe(1);
    expect(skill.incorrect).toBe(0);
    expect(memory.episodes.at(-1)!.observations.at(-1)!.modality).toBe('parent-report');
  });

  it('keeps profiles isolated and deletes data effectively', async () => {
    const disk = new MemoryMap();
    const store = new MemoryStore(disk);
    const a = await store.createLearner({ displayName: 'A', ageBand: '4-5', locale: 'en-US' });
    const b = await store.createLearner({ displayName: 'B', ageBand: '6-7', locale: 'fr-FR' });
    await store.saveLearner(store.recordObservation(a, { skillId: 'en.ls.m', outcome: 'correct', assisted: false, hintsUsed: 0, modality: 'touch', captureConfidence: 1, at: new Date().toISOString() }));
    expect((await store.loadLearner(b.profile.id))!.skills).toEqual({});
    const exported = JSON.parse(await store.exportLearner(a.profile.id));
    expect(exported.skills['en.ls.m'].attempts).toBe(1);
    await store.deleteLearner(a.profile.id);
    expect(await store.loadLearner(a.profile.id)).toBeNull();
    expect([...disk.data.values()].join('')).not.toContain(a.profile.id);
    await store.deleteEverything();
    expect(disk.data.size).toBe(0);
  });

  it('a first-time learner gets no invented memory', async () => {
    const store = new MemoryStore(new MemoryMap());
    const m = await store.createLearner({ displayName: 'D', ageBand: '4-5', locale: 'fr-FR' });
    const r = buildRecall(m, new Date());
    expect(r.basedOn).toBeNull();
    expect(r.text).not.toMatch(/dernière fois|last time|re-bonjour/i);
    // Demo mode never calls the deterministic engine AI (non-negotiable 5).
    expect(r.text).not.toMatch(/\bIA\b|\bAI\b/);
    expect(buildRecall(m, new Date(), { ai: true }).text).toMatch(/IA/);
  });

  it('deterministic provider never repeats an explanation that just failed', async () => {
    const p = new DeterministicProvider();
    const base = { skillId: 'math.add.within5', target: { kind: 'add', a: 3, b: 2 } as const, attempt: 1, worked: [], candidates: ['objects-join', 'number-line-hops'], ageBand: '4-5', locale: 'en-US' as const };
    const first = await p.explain({ ...base, tried: [] });
    const second = await p.explain({ ...base, tried: [first.explanationId] });
    expect(first.explanationId).not.toBe(second.explanationId);
  });
});

describe('memory migrations', () => {
  it('upgrades v1 without losing data and refuses memory from a newer app', () => {
    const v1 = { profile: { id: 'p1', displayName: 'Test', ageBand: '4-5', locale: 'en-US', createdAt: '2026-01-01T00:00:00Z' }, identity: { name: 'Leon' }, skills: {}, episodes: [], plan: [] };
    const up = migrateLearner(v1);
    expect(up.schemaVersion).toBe(2);
    expect(up.identity.voice).toBe('warm');
    expect(up.profile.experience).toBe('storybook');
    expect(up.profile.displayName).toBe('Test');
    expect(() => migrateLearner({ ...up, schemaVersion: 99 })).toThrow(/schema v99/);
  });
});
