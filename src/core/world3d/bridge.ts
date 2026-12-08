import type { LearnerMemory } from '../memory/schema';
import { checkOpportunity, resolveOpportunity, type Opportunity } from './opportunities';
import type { World3DState } from './state';

/**
 * The versioned contract between the world and the teaching brain
 * (directive §34).
 *
 * The renderer (today three.js; tomorrow possibly Godot, see D-086) only
 * *reports* what happened as messages. The brain answers with its own
 * messages. The world can never set what the child knows: the only message
 * that changes the knowledge model is ASSESSMENT_VALIDATED, and the brain
 * builds it itself after a deterministic check of CHILD_ANSWER_RECEIVED.
 * Any other message reaching `brainHandle` leaves `memory` untouched.
 */

export const BRIDGE_VERSION = 1;

export type WorldToBrain =
  | { v: 1; type: 'WORLD_EVENT_OCCURRED'; event: string; at: string }
  | { v: 1; type: 'OBJECT_PLACED'; id: string; def: string; at: string }
  | { v: 1; type: 'PROJECT_CREATED'; id: string; items: number; at: string }
  | { v: 1; type: 'NPC_INTERACTION'; npc: string; at: string }
  | { v: 1; type: 'LESSON_REQUESTED'; area: 'reading' | 'math'; at: string }
  | { v: 1; type: 'CHILD_ANSWER_RECEIVED'; opportunity: Opportunity; answer: number | string; tries: number; at: string }
  | { v: 1; type: 'WORLD_SAVED'; at: string };

export type BrainToWorld =
  | { v: 1; type: 'LEARNING_OPPORTUNITY_DETECTED'; opportunity: Opportunity }
  | { v: 1; type: 'ASSESSMENT_VALIDATED'; opportunity: string; skillId: string; correct: boolean; tries: number }
  | { v: 1; type: 'MASTERY_UPDATED'; skillId: string; pKnown: number; status: string }
  | { v: 1; type: 'REVIEW_SCHEDULED'; skillId: string; at: string }
  | { v: 1; type: 'OPEN_LESSON'; area: 'reading' | 'math' };

export interface BrainState {
  memory: LearnerMemory;
  world: World3DState;
}

/** Gives up to 3 tries; the third wrong answer ends as "not yet". */
export const MAX_TRIES = 3;

export function brainHandle(s: BrainState, msg: WorldToBrain, now: Date): { state: BrainState; out: BrainToWorld[] } {
  if (!msg || msg.v !== BRIDGE_VERSION) return { state: s, out: [] };
  switch (msg.type) {
    case 'CHILD_ANSWER_RECEIVED': {
      const o = msg.opportunity;
      const right = checkOpportunity(o, msg.answer);
      // `tries` is the attempt number (1 = first). A wrong answer before the last try is not
      // recorded yet: the child tries again, with Leon counting along.
      if (!right && msg.tries < MAX_TRIES) return { state: s, out: [] };
      const tries = msg.tries;
      const r = resolveOpportunity(s.memory, s.world, o, { right, tries }, now);
      const st = r.memory.skills[o.skillId];
      const out: BrainToWorld[] = [{ v: 1, type: 'ASSESSMENT_VALIDATED', opportunity: o.id, skillId: o.skillId, correct: right, tries }];
      if (st) {
        out.push({ v: 1, type: 'MASTERY_UPDATED', skillId: o.skillId, pKnown: st.pKnown, status: st.status });
        if (st.nextReviewAt) out.push({ v: 1, type: 'REVIEW_SCHEDULED', skillId: o.skillId, at: st.nextReviewAt });
      }
      return { state: r, out };
    }
    case 'LESSON_REQUESTED':
      return { state: s, out: [{ v: 1, type: 'OPEN_LESSON', area: msg.area }] };
    default:
      // Placing, building, talking, saving: the world's business. Never evidence of knowledge.
      return { state: s, out: [] };
  }
}
