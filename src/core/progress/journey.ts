import { chooseNextSkill, isUnlocked, skillsFor } from '../curriculum/engine';
import { skillTitle } from '../curriculum/skills';
import type { LearnerMemory } from '../memory/schema';
import type { SkillStatus, Subject } from '../types';

/**
 * The child's journey as short chapters instead of one 80-stone list (Duolingo's
 * path shows units; young children need even shorter horizons). Only the current
 * chapter is open in full; finished chapters fold up, later ones stay a teaser.
 * Every status comes from recorded data: nothing is marked done artificially.
 */

export interface JourneyNode {
  id: string;
  title: string;
  status: SkillStatus;
  /** The child can practise it now (prerequisites met with evidence). */
  open: boolean;
  here: boolean;
}
export interface Chapter {
  index: number;
  nodes: JourneyNode[];
  mastered: number;
  state: 'done' | 'current' | 'upcoming';
}

export function journeyView(m: LearnerMemory, subject: Subject, size = 8): { chapters: Chapter[]; hereId: string } {
  const skills = skillsFor(m.profile.locale, subject);
  const hereId = chooseNextSkill(m, subject).skillId;
  const nodes: JourneyNode[] = skills.map((s) => {
    const open = isUnlocked(m, s);
    return { id: s.id, title: skillTitle(s.id, m.profile.locale), status: m.skills[s.id]?.status ?? (open ? 'discovered' : 'locked'), open, here: s.id === hereId };
  });
  const chapters: Chapter[] = [];
  for (let i = 0; i < nodes.length; i += size) {
    const part = nodes.slice(i, i + size);
    chapters.push({ index: chapters.length, nodes: part, mastered: part.filter((n) => n.status === 'mastered' || n.status === 'review-due').length, state: 'upcoming' });
  }
  const cur = chapters.findIndex((c) => c.nodes.some((n) => n.here));
  for (const c of chapters) c.state = c.index < cur ? 'done' : c.index === cur ? 'current' : 'upcoming';
  return { chapters, hereId };
}
