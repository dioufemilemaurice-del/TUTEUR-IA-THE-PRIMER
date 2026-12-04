import { describe, expect, it } from 'vitest';

import { logEvent, MAX_EVENTS, metrics, type AppEvent } from '../../src/core/analytics/events';
import { planForSkill, planReview, reviewCandidates } from '../../src/core/curriculum/engine';
import { dailyPlan, daysAway, garden } from '../../src/core/daily/ritual';
import type { LearnerMemory, LessonEpisode } from '../../src/core/memory/schema';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';
import { leonReact } from '../../src/core/personality/states';
import { canDo, lessonSummary } from '../../src/core/progress/cando';
import { LOCALES } from '../../src/core/types';

const NOW = new Date(2026, 11, 10, 17, 0); // a Thursday
const at = (dayOffset: number, h = 10) => new Date(2026, 11, 10 + dayOffset, h, 0).toISOString();

async function newLearner(locale: 'en-US' | 'fr-FR' = 'en-US') {
  const store = new MemoryStore(new MemoryMap(), () => NOW);
  return { store, m: await store.createLearner({ displayName: 'Ada', ageBand: '4-5', locale }) };
}
const obs = (skillId: string, outcome: 'correct' | 'incorrect', when: string, assisted = false) => ({ skillId, outcome, assisted, hintsUsed: 0, modality: 'touch' as const, captureConfidence: 1, at: when });
const episode = (id: string, lessonId: string, skillIds: string[], when: string, observations: ReturnType<typeof obs>[] = []): LessonEpisode =>
  ({ id, lessonId, skillIds, startedAt: when, endedAt: when, completed: true, explanations: [], observations, summary: { independentCorrect: 0, assistedCorrect: 0, incorrect: 0, uncertain: 0, struggledWith: [], succeededWith: [] }, provider: 'demo-deterministic' }) as LessonEpisode;

describe('daily ritual', () => {
  it('a newcomer gets reading + numbers (no warm-up yet) and a clear next step', async () => {
    const { m } = await newLearner();
    const d = dailyPlan(m, NOW);
    expect(d.steps.map((s) => s.kind)).toEqual(['reading', 'numbers']);
    expect(d.next?.kind).toBe('reading');
    expect(d.complete).toBe(false);
  });

  it('adds a warm-up from real review needs and ticks steps from today’s finished lessons only', async () => {
    const { store, m: m0 } = await newLearner();
    let m = m0;
    for (let i = 0; i < 6; i++) m = store.recordObservation(m, obs('en.ls.m', 'correct', at(-12)));
    m = store.recordObservation(m, obs('math.count.to5', 'incorrect', at(-1)));
    expect(reviewCandidates(m, NOW)).toContain('en.ls.m');
    m = { ...m, episodes: [episode('a', 'practice-x', ['en.ls.s'], at(0, 9)), episode('b', 'practice-y', ['math.count.to5'], at(-1))] };
    const d = dailyPlan(m, NOW);
    expect(d.steps[0]!.kind).toBe('warmup');
    expect(d.steps.find((s) => s.kind === 'reading')!.done).toBe(true);
    expect(d.steps.find((s) => s.kind === 'numbers')!.done).toBe(false); // yesterday does not count
    expect(d.next?.kind).toBe('warmup');
    m = { ...m, episodes: [...m.episodes, episode('c', 'review-1', ['en.ls.m'], at(0, 10)), episode('d', 'practice-z', ['math.count.to5'], at(0, 11))] };
    expect(dailyPlan(m, NOW).complete).toBe(true);
  });

  it('the warm-up plan is real retrieval practice of those skills, and a newcomer has none', async () => {
    const { store, m: m0 } = await newLearner();
    expect(planReview(m0, NOW, 1)).toBeNull();
    let m = m0;
    for (let i = 0; i < 6; i++) m = store.recordObservation(m, obs('en.ls.m', 'correct', at(-12)));
    const p = planReview(m, NOW, 1)!;
    expect(p.id.startsWith('review-')).toBe(true);
    expect(p.items.length).toBeGreaterThan(0);
    expect(p.items.every((i) => i.skillId === 'en.ls.m')).toBe(true);
  });

  it('a skill can be practised from the journey only once it is open', async () => {
    const { m } = await newLearner();
    expect(planForSkill(m, 'math.place.tens-ones', 1)).toBeNull();
    expect(planForSkill(m, 'math.count.to5', 1)!.items.length).toBeGreaterThan(0);
  });
});

describe('garden (no streak to lose)', () => {
  it('counts learning days this week, never resets the total, and missing days costs nothing', async () => {
    const { m: m0 } = await newLearner();
    const m: LearnerMemory = { ...m0, episodes: [episode('a', 'x', ['en.ls.m'], at(-3)), episode('b', 'x', ['en.ls.m'], at(-1)), episode('c', 'x', ['en.ls.m'], at(-20))], storyLog: [{ storyId: 's', at: at(0) }] };
    const g = garden(m, NOW);
    expect(g.week).toEqual([true, false, true, true, null, null, null]); // Mon 7 … Thu 10, then future
    expect(g.thisWeek).toBe(3);
    expect(g.total).toBe(4);
    expect(daysAway(m, NOW)).toBe(0);
    const later = new Date(2026, 11, 20, 9, 0);
    expect(daysAway(m, later)).toBe(10);
    expect(garden(m, later).total).toBe(4);
  });
});

describe('can-do and lesson summary', () => {
  it('turns skills into concrete statements in every language', () => {
    for (const l of LOCALES) {
      expect(canDo(`${l.slice(0, 2)}.dec.u2`, l).length).toBeGreaterThan(10);
      expect(canDo('math.doubles.to10', l)).toMatch(/10/);
    }
    expect(canDo('en.dec.u1', 'en-US')).toMatch(/You can read words like \w+/);
  });

  it('summarises from recorded answers; mastery only from real evidence', async () => {
    const { store, m: before } = await newLearner();
    let after = before;
    for (let i = 0; i < 6; i++) after = store.recordObservation(after, obs('en.ls.m', 'correct', at(0)));
    const list = [obs('en.ls.m', 'correct', at(0)), obs('en.ls.s', 'incorrect', at(0)), obs('en.ls.s', 'correct', at(0), true)];
    after = { ...after, episodes: [episode('e1', 'practice', ['en.ls.m'], at(0), list)] };
    const s = lessonSummary(before, after, 'e1');
    expect(s).toMatchObject({ answered: 3, firstTry: 1, newlyMastered: ['en.ls.m'], sparks: 6 });
    expect(s.growing).toEqual(['en.ls.s']);
  });
});

describe('Leon’s states', () => {
  it('greets, welcomes back without guilt, and does not repeat a poke line', () => {
    for (const l of LOCALES) {
      const back = leonReact({ type: 'welcome-back', days: 9, name: 'Ada' }, l).line!;
      expect(back).not.toMatch(/miss|manqu|extrañ|saudade|sad|triste|9/i);
      expect(leonReact({ type: 'goodbye' }, l).pose).toBe('wave');
    }
    const a = leonReact({ type: 'poke' }, 'en-US', 0).line;
    for (let s = 0; s < 10; s++) expect(leonReact({ type: 'poke' }, 'en-US', s, a).line).not.toBe(a);
  });
});

describe('on-device analytics', () => {
  it('computes activation, completion, retention days and the central metric without inventing data', async () => {
    const { store, m: m0 } = await newLearner();
    expect(metrics([], m0, NOW)).toMatchObject({ activated: false, completionRate: null, retention: { d1: null, d7: null, d30: null }, realLearningDays28: 0 });
    const id = m0.profile.id;
    let ev: AppEvent[] = [];
    ev = logEvent(ev, { e: 'app_open', at: at(-8), l: id });
    ev = logEvent(ev, { e: 'onboarding_done', at: at(-8), l: id });
    ev = logEvent(ev, { e: 'activity_start', at: new Date(Date.parse(at(-8)) + 30_000).toISOString(), l: id, k: 'reading' });
    ev = logEvent(ev, { e: 'activity_done', at: at(-8), l: id, k: 'reading' });
    ev = logEvent(ev, { e: 'activity_start', at: at(-7), l: id, k: 'numbers' });
    ev = logEvent(ev, { e: 'activity_abandon', at: at(-7), l: id, k: 'numbers' });
    ev = logEvent(ev, { e: 'app_open', at: at(-7), l: id });
    ev = logEvent(ev, { e: 'app_open', at: at(-1), l: id });
    let m = store.recordObservation(m0, obs('en.ls.m', 'correct', at(-1)));
    m = { ...m, episodes: [episode('e', 'x', ['en.ls.m'], at(-1), [obs('en.ls.m', 'correct', at(-1))]), episode('f', 'x', ['en.ls.m'], at(-2), [obs('en.ls.m', 'correct', at(-2), true)])] };
    const r = metrics(ev, m, NOW);
    expect(r.activated).toBe(true);
    expect(r.secondsToFirstActivity).toBe(30);
    expect(r.completionRate).toBe(0.5);
    expect(r.abandonsByKind).toEqual({ numbers: 1 });
    expect(r.retention).toEqual({ d1: true, d7: true, d30: null });
    expect(r.realLearningDays28).toBe(1); // the assisted-only day does not count
    expect(logEvent(Array.from({ length: MAX_EVENTS }, () => ev[0]!), ev[1]!)).toHaveLength(MAX_EVENTS);
  });
});

describe('journey chapters', () => {
  it('opens only the chapter where the child is, from real data', async () => {
    const { journeyView } = await import('../../src/core/progress/journey');
    const { m } = await newLearner();
    const v = journeyView(m, 'reading');
    expect(v.chapters.length).toBeGreaterThan(5);
    expect(v.chapters[0]!.state).toBe('current');
    expect(v.chapters[0]!.nodes.filter((n) => n.here)).toHaveLength(1);
    expect(v.chapters.slice(1).every((c) => c.state === 'upcoming' && c.mastered === 0)).toBe(true);
    expect(v.chapters.flatMap((c) => c.nodes).filter((n) => n.status === 'mastered')).toHaveLength(0);
  });
});
