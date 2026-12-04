import { describe, expect, it } from 'vitest';

import type { LearnerMemory, LessonEpisode } from '../../src/core/memory/schema';
import { addTenMinutes, dailyTime, minutesToday } from '../../src/core/parent/time';

const ep = (start: string, end?: string, lastObs?: string): LessonEpisode =>
  ({ id: start, lessonId: 'x', skillIds: [], startedAt: start, endedAt: end, completed: !!end, explanations: [], observations: lastObs ? [{ at: lastObs }] : [], summary: {} }) as unknown as LessonEpisode;
const mem = (episodes: LessonEpisode[]) => ({ episodes }) as unknown as LearnerMemory;

describe('daily time', () => {
  const now = new Date(2026, 11, 4, 18, 0);
  const at = (h: number, m: number, day = 4) => new Date(2026, 11, day, h, m).toISOString();

  it('counts only today’s lessons, caps a forgotten open lesson, uses the last answer when unfinished', () => {
    const m = mem([ep(at(9, 0), at(9, 8)), ep(at(10, 0), undefined, at(10, 5)), ep(at(11, 0), at(15, 0)), ep(at(9, 0, 3), at(9, 50, 3))]);
    expect(minutesToday(m, now)).toBe(8 + 5 + 30);
  });

  it('is off unless a grown-up sets it, and extra time only lasts for the day', () => {
    const m = mem([ep(at(9, 0), at(9, 16))]);
    expect(dailyTime(m, {}, now).restNow).toBe(false);
    expect(dailyTime(m, { dailyMinutes: 15 }, now).restNow).toBe(true);
    const extra = addTenMinutes({}, now);
    expect(dailyTime(m, { dailyMinutes: 15, extraToday: extra }, now)).toEqual({ limit: 25, used: 16, restNow: false });
    expect(addTenMinutes({ extraToday: extra }, now).minutes).toBe(20);
    const tomorrow = new Date(2026, 11, 5, 9, 0);
    expect(dailyTime(mem([]), { dailyMinutes: 15, extraToday: extra }, tomorrow).limit).toBe(15);
  });
});
