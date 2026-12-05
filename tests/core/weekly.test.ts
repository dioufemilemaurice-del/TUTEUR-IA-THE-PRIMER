import { describe, expect, it } from 'vitest';

import { LessonSession } from '../../src/core/agent/session';
import { planSession } from '../../src/core/curriculum/engine';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';
import { weeklyReport } from '../../src/core/parent/weekly';

describe('weekly parent report', () => {
  it('says there is nothing yet when nothing was observed', async () => {
    const m = await new MemoryStore(new MemoryMap()).createLearner({ displayName: 'A', ageBand: '4-5', locale: 'es-ES' });
    const r = weeklyReport(m, new Date());
    expect(r.empty).toBe(true);
    expect(r.lessons).toBe(0);
    expect(r.started).toEqual([]);
    expect(r.tips.length).toBeGreaterThan(0);
  });

  it('counts only what a real session recorded', async () => {
    const store = new MemoryStore(new MemoryMap());
    let memory = await store.createLearner({ displayName: 'B', ageBand: '4-5', locale: 'es-ES' });
    const plan = planSession(memory, 'reading', 5);
    const s = new LessonSession({ plan, memory, store, speechAvailable: false, persist: async (m) => { memory = m; } });
    let turn = await s.start();
    let answered = 0;
    while (!turn.done && answered < 20) {
      const ex = turn.exercise!;
      turn = await s.respond({ kind: 'choice', choiceId: ex.answer });
      answered++;
    }
    const r = weeklyReport(memory, new Date());
    expect(r.empty).toBe(false);
    expect(r.lessons).toBe(1);
    expect(r.ownCorrect).toBeGreaterThan(0);
    expect(r.answered).toBe(r.ownCorrect);
    expect(r.started.length).toBeGreaterThan(0);
    expect(r.tips.join(' ')).toMatch(/Veo|robot|cuento/);
  });

  it('the monthly report reaches further back, and counts the world', async () => {
    const now = new Date(2026, 11, 30, 12);
    const m0 = await new MemoryStore(new MemoryMap()).createLearner({ displayName: 'C', ageBand: '4-5', locale: 'fr-FR' });
    const at = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();
    const m = { ...m0, world: { v: 1, seq: 1, entities: {}, discovered: [], log: [], done: [{ id: 'a', template: 'gather', skillId: 'math.count.to5', at: at(2), outcome: 'independent' as const }, { id: 'b', template: 'gather', skillId: 'math.count.to5', at: at(20), outcome: 'assisted' as const }, { id: 'c', template: 'gather', skillId: 'math.count.to5', at: at(3), outcome: 'not-yet' as const }], projects: [{ id: 'p', template: 'castle', zone: 'garden' as const, baseline: {}, counts: {}, startedAt: at(25), doneAt: at(15) }], adventures: [{ id: 'garden-book', startedAt: at(40), doneAt: at(10) }] } };
    const w = weeklyReport(m, now, 7);
    expect(w.world).toEqual({ helped: 1, alone: 1, projects: 0, chapters: 0 });
    const mo = weeklyReport(m, now, 30);
    expect(mo.days).toBe(30);
    expect(mo.world).toEqual({ helped: 2, alone: 1, projects: 1, chapters: 1 });
  });
});
