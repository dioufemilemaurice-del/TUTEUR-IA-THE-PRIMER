import type { CanvasAction } from '../canvas/actions';
import type { PictureId } from '../curriculum/content';
import type { Locale, Subject } from '../types';

export interface Choice {
  id: string;
  label?: string;
  picture?: PictureId;
}

/** Context an explanation builder needs to re-teach an item another way. */
export type ExplainTarget =
  | { kind: 'letter'; grapheme: string; locale: Locale }
  | { kind: 'initial-sound'; grapheme: string; locale: Locale }
  | { kind: 'oral-blend'; graphemes: string[]; locale: Locale }
  | { kind: 'decode'; graphemes: string[]; locale: Locale }
  | { kind: 'add'; a: number; b: number }
  | { kind: 'count'; n: number }
  | { kind: 'sub'; a: number; b: number }
  | { kind: 'number'; n: number }
  | { kind: 'heart-word'; word: string; locale: Locale };

export interface ExerciseItem {
  id: string;
  skillId: string;
  kind: 'choice' | 'count' | 'say-word' | 'drag-join';
  /** Spoken + shown prompt. Must not reveal the answer. */
  prompt: string;
  choices?: Choice[];
  answer: string;
  /** Scene actions shown before the prompt (validated like model actions). */
  setup: CanvasAction[];
  /** Optional mini-teaching shown before the item the first time. */
  teach?: CanvasAction[];
  target: ExplainTarget;
  /** For say-word items: the word to listen for, and a touch fallback. */
  speech?: { word: string; fallback: Omit<ExerciseItem, 'speech' | 'teach'> };
}

export interface LessonPlan {
  id: string;
  title: string;
  subject: Subject;
  locale: Locale;
  skillIds: string[];
  intro: CanvasAction[];
  items: ExerciseItem[];
}
