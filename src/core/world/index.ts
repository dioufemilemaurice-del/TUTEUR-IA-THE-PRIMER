import type { LearnerMemory } from '../memory/schema';
import { openWorld, repairWorld, starterWorld, type WorldEvent, type WorldState } from './engine';

/** The child's world, ready to play: created on first visit, repaired if needed, grown for a new day. */
export function worldFor(m: LearnerMemory, now: Date): { world: WorldState; events: WorldEvent[]; isNew: boolean } {
  const isNew = !m.world;
  const base = m.world ? repairWorld(m.world, now) : starterWorld(now);
  const { world, events } = openWorld(base, now);
  return { world, events, isNew };
}

export const withWorld = (m: LearnerMemory, w: WorldState): LearnerMemory => ({ ...m, world: w });
