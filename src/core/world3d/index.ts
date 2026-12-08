import type { LearnerMemory } from '../memory/schema';
import { newWorld3D, repairWorld3D, type World3DState } from './state';

export * from './terrain';
export * from './objects';
export * from './state';
export * from './sim';
export * from './opportunities';
export * from './experiences';
export * from './compose';
export * from './bridge';

/** A stable seed per learner, so each child has their own land, the same on every device they sync. */
export function seedFor(learnerId: string): number {
  let h = 2166136261;
  for (const c of learnerId) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** The child's 3D world from their record (created on first visit, repaired on load). */
export function openWorld3D(m: LearnerMemory, now: Date): World3DState {
  const seed = seedFor(m.profile.id ?? 'leon');
  return m.world3d ? repairWorld3D(m.world3d, now, seed) : newWorld3D(seed, now);
}
