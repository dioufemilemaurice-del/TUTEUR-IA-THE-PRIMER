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
    expect(d.steps.map((s) => s.kind)).toEqual(['reading', 'numbers', 'play']);
    expect(d.steps[2]!.play?.kind).toBe('game'); // no letter met yet → a game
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

describe('play step', () => {
  it('alternates tracing the newest letter met and a game, and is optional', async () => {
    const { playOfTheDay } = await import('../../src/core/daily/ritual');
    const { store, m: m0 } = await newLearner();
    const m = store.recordObservation(m0, obs('en.ls.m', 'correct', at(0)));
    const kinds = [0, 1, 2, 3].map((d) => playOfTheDay(m, new Date(2026, 11, 10 + d, 12)));
    expect(kinds.filter((k) => k.kind === 'trace')).toHaveLength(2);
    expect(kinds.find((k) => k.kind === 'trace')!.id).toBe('m');
    const done = { ...m, playLog: [{ kind: 'game' as const, id: 'shape-hunt', at: at(0) }], episodes: [episode('a', 'x', ['en.ls.m'], at(0)), episode('b', 'x', ['math.count.to5'], at(0))] };
    const d = dailyPlan(done, NOW);
    expect(d.steps.find((s) => s.kind === 'play')!.done).toBe(true);
    expect(dailyPlan({ ...done, playLog: [] }, NOW).complete).toBe(d.complete); // play is a reward, not a duty
    expect(d.steps.filter((s) => s.kind !== 'play' && s.kind !== 'story').every((s) => s.done)).toBe(d.complete);
  });
});

describe('adaptive length and chapter medals', () => {
  it('shortens lessons after two early stops and returns to usual after two finished', async () => {
    const { lessonLength, fitPlan, planSession } = await import('../../src/core/curriculum/engine');
    const { m: m0 } = await newLearner();
    const o = [obs('en.ls.m', 'correct', at(-1))];
    const stopped = (id: string, d: number) => ({ ...episode(id, 'x', ['en.ls.m'], at(d), o), completed: false });
    let m = { ...m0, episodes: [episode('a', 'x', ['en.ls.m'], at(-3), o), stopped('b', -2), stopped('c', -1)] };
    expect(lessonLength(m, NOW).max).toBe(3);
    const plan = planSession({ ...m, episodes: [...m.episodes, episode('g', 'golden-reading-1', [], at(-5))] }, 'math', 3);
    expect(fitPlan(plan, m, NOW).items.length).toBeLessThanOrEqual(3);
    m = { ...m, episodes: [...m.episodes, episode('d', 'x', ['en.ls.m'], at(0), o), episode('e', 'x', ['en.ls.m'], at(0), o)] };
    expect(lessonLength(m, NOW).max).toBe(5);
  });

  it('awards a chapter medal only when every skill of the chapter is mastered', async () => {
    const { chapterMedals, newMedals, journeyView } = await import('../../src/core/progress/journey');
    const { store, m: m0 } = await newLearner();
    let m = m0;
    const first = journeyView(m, 'math').chapters[0]!.nodes.map((n) => n.id);
    for (const id of first.slice(0, -1)) for (let i = 0; i < 8; i++) m = store.recordObservation(m, obs(id, 'correct', at(0)));
    expect(chapterMedals(m, 'math')).toEqual([]);
    const before = m;
    for (let i = 0; i < 8; i++) m = store.recordObservation(m, obs(first.at(-1)!, 'correct', at(0)));
    expect(chapterMedals(m, 'math')).toEqual([0]);
    expect(newMedals(before, m)).toEqual([{ subject: 'math', chapter: 0 }]);
  });
});

describe('daily reminder wording', () => {
  it('invites the grown-up without guilt, streaks or loss, in every language', async () => {
    const { allReminderTexts, formatTime, REMINDER_TIMES } = await import('../../src/core/parent/reminder');
    for (const l of LOCALES) {
      for (const t of allReminderTexts(l)) {
        expect(t.title.length).toBeGreaterThan(5);
        expect(`${t.title} ${t.body}`).not.toMatch(/miss|manqu|perd|lost|streak|série|racha|sequência|sad|triste|don’t forget|n’oublie|!{2}/i);
      }
    }
    expect(REMINDER_TIMES.map(formatTime)).toContain('18:00');
  });
});

describe('pilot summary', () => {
  it('holds only whitelisted aggregates: no name, id, answers or dates', async () => {
    const { pilotSummary } = await import('../../src/core/analytics/pilot');
    const { store, m: m0 } = await newLearner();
    const m = { ...store.recordObservation(m0, obs('en.ls.m', 'correct', at(-1))), episodes: [episode('e', 'x', ['en.ls.m'], at(-1), [obs('en.ls.m', 'correct', at(-1))])] };
    const ev: AppEvent[] = [{ e: 'app_open', at: at(-9), l: m.profile.id }, { e: 'onboarding_done', at: at(-9), l: m.profile.id }];
    const s = pilotSummary(ev, m, NOW, '0.6.0', { asks: 4, at: at(0) });
    const json = JSON.stringify(s);
    expect(json).not.toContain('Ada');
    expect(json).not.toContain(m.profile.id);
    expect(json).not.toMatch(/en\.ls|20\d\d-\d\d-\d\d/);
    expect(s.survey).toEqual({ asks: 4 });
    expect(s.weeksSinceFirstOpen).toBe(1);
    expect(Object.keys(s)).toHaveLength(21);
    expect(Object.keys(s.world).sort()).toEqual(['assisted', 'independent', 'missions', 'notYet', 'projectsDone', 'skillsUsedInWorld']);
  });
});
