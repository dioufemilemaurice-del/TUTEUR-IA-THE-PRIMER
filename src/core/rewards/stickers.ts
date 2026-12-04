import type { LessonEpisode } from '../memory/schema';

/**
 * Sticker album — a gentle reward used by reference kids apps (collectibles in
 * Khan Academy Kids, items for your monster in Teach Your Monster), shaped by
 * LEON's rules (docs/DECISIONS.md D-016):
 * - one sticker per FINISHED lesson, whatever the score: effort, not accuracy;
 * - derived only from recorded episodes, so it needs no new data and can't drift;
 * - never lost, no streaks, no timers, nothing to buy.
 */
export interface Sticker<P extends string = string> {
  episodeId: string;
  picture: P;
  earnedAt: string;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Stickers earned, oldest first. `pool` is the list of drawable pictures. */
export function stickersFromEpisodes<P extends string>(episodes: readonly LessonEpisode[], pool: readonly P[]): Sticker<P>[] {
  if (pool.length === 0) return [];
  return episodes
    .filter((e) => e.completed && e.endedAt)
    .map((e) => ({ episodeId: e.id, picture: pool[hash(e.id) % pool.length]!, earnedAt: e.endedAt! }));
}

/** The sticker a given finished lesson gives (same rule as the album). */
export function stickerFor<P extends string>(episodeId: string, pool: readonly P[]): P | null {
  return pool.length ? pool[hash(episodeId) % pool.length]! : null;
}
