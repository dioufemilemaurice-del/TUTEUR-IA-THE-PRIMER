import { describe, expect, it } from 'vitest';

import type { LessonEpisode } from '../../src/core/memory/schema';
import { stickersFromEpisodes } from '../../src/core/rewards/stickers';

const ep = (id: string, completed: boolean, endedAt?: string, correct = 0) =>
  ({ id, lessonId: 'l', skillIds: [], startedAt: '2026-12-01T10:00:00Z', endedAt, completed, explanations: [], observations: [], summary: { independentCorrect: correct, assistedCorrect: 0, incorrect: 3, uncertain: 0, struggledWith: [] } }) as unknown as LessonEpisode;

describe('sticker album', () => {
  const pool = ['apple', 'cat', 'sun'] as const;

  it('gives one sticker per finished lesson, whatever the score', () => {
    const s = stickersFromEpisodes([ep('a', true, '2026-12-01T10:10:00Z', 0), ep('b', false), ep('c', true, '2026-12-02T10:10:00Z', 5)], pool);
    expect(s.map((x) => x.episodeId)).toEqual(['a', 'c']);
  });

  it('is deterministic: the same lesson always gives the same sticker', () => {
    const one = stickersFromEpisodes([ep('x1', true, 't')], pool)[0]!.picture;
    expect(stickersFromEpisodes([ep('x1', true, 't')], pool)[0]!.picture).toBe(one);
    expect(pool).toContain(one);
  });

  it('never invents stickers without recorded episodes', () => {
    expect(stickersFromEpisodes([], pool)).toEqual([]);
    expect(stickersFromEpisodes([ep('a', true, 't')], [])).toEqual([]);
  });
});
