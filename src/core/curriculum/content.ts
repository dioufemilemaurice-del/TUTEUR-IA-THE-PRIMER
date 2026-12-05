import { graphemeTable } from './programme';
import { STORIES_V2 } from './stories';
import { STORIES_V3 } from './stories-v3';
import { STORIES_V4 } from './stories-v4';
import type { Locale } from '../types';

/**
 * Reusable content referenced by lessons and validated canvas actions.
 *
 * Every picture id must exist in the illustration library
 * (src/ui/illustrations). The test suite enforces this so a model can never
 * ask the canvas to draw something that does not exist.
 */

export const PICTURE_IDS = [
  'apple',
  'moon',
  'sun',
  'top',
  'mat',
  'map',
  'pan',
  'pig',
  'nest',
  'pin',
  'ant',
  'star',
  'block',
  'fish',
  'lama',
  'pineapple',
  'island',
  'melon',
  'cat',
  'dog',
  'frog',
  'bird',
  'snail',
  'boat',
  'horse',
  'cake',
  'train',
  'flower',
  'crown',
  'mouse',
  'turtle',
  'hat',
] as const;
export type PictureId = (typeof PICTURE_IDS)[number];

export interface GraphemeInfo {
  grapheme: string;
  /** IPA-ish label for specialists and parents. */
  phoneme: string;
  /**
   * Text sent to speech synthesis to approximate the isolated sound.
   * Synthetic voices cannot pronounce isolated phonemes perfectly; stop
   * consonants (t, p) get an unavoidable short vowel. Production requires
   * recorded phoneme audio (see docs/VOICE_PERSONALITY.md).
   */
  say: string;
  keyword: string;
  picture?: PictureId;
  kind: 'vowel' | 'consonant';
  continuous: boolean;
}

export const EN_GRAPHEMES: Record<string, GraphemeInfo> = {
  m: { grapheme: 'm', phoneme: '/m/', say: 'mmmm', keyword: 'moon', picture: 'moon', kind: 'consonant', continuous: true },
  a: { grapheme: 'a', phoneme: '/æ/', say: 'aah', keyword: 'apple', picture: 'apple', kind: 'vowel', continuous: true },
  s: { grapheme: 's', phoneme: '/s/', say: 'sssss', keyword: 'sun', picture: 'sun', kind: 'consonant', continuous: true },
  t: { grapheme: 't', phoneme: '/t/', say: 't', keyword: 'top', picture: 'top', kind: 'consonant', continuous: false },
  p: { grapheme: 'p', phoneme: '/p/', say: 'p', keyword: 'pig', picture: 'pig', kind: 'consonant', continuous: false },
  i: { grapheme: 'i', phoneme: '/ɪ/', say: 'ih', keyword: 'itch', picture: 'pin', kind: 'vowel', continuous: true },
  n: { grapheme: 'n', phoneme: '/n/', say: 'nnnn', keyword: 'nest', picture: 'nest', kind: 'consonant', continuous: true },
};

export const FR_GRAPHEMES: Record<string, GraphemeInfo> = {
  a: { grapheme: 'a', phoneme: '/a/', say: 'aaa', keyword: 'ananas', picture: 'pineapple', kind: 'vowel', continuous: true },
  i: { grapheme: 'i', phoneme: '/i/', say: 'iii', keyword: 'île', picture: 'island', kind: 'vowel', continuous: true },
  l: { grapheme: 'l', phoneme: '/l/', say: 'lll', keyword: 'lune', picture: 'moon', kind: 'consonant', continuous: true },
  m: { grapheme: 'm', phoneme: '/m/', say: 'mmm', keyword: 'melon', picture: 'melon', kind: 'consonant', continuous: true },
};

export interface DecodableWord {
  word: string;
  graphemes: string[];
  picture?: PictureId;
  skillId: string;
}

export const EN_WORDS: DecodableWord[] = [
  { word: 'am', graphemes: ['a', 'm'], skillId: 'en.dec.blend-mast' },
  { word: 'at', graphemes: ['a', 't'], skillId: 'en.dec.blend-mast' },
  { word: 'mat', graphemes: ['m', 'a', 't'], picture: 'mat', skillId: 'en.dec.blend-mast' },
  { word: 'sat', graphemes: ['s', 'a', 't'], skillId: 'en.dec.blend-mast' },
  { word: 'Sam', graphemes: ['S', 'a', 'm'], picture: 'ant', skillId: 'en.dec.blend-mast' },
  { word: 'map', graphemes: ['m', 'a', 'p'], picture: 'map', skillId: 'en.dec.cvc-short-a' },
  { word: 'pan', graphemes: ['p', 'a', 'n'], picture: 'pan', skillId: 'en.dec.cvc-short-a' },
  { word: 'ant', graphemes: ['a', 'n', 't'], picture: 'ant', skillId: 'en.dec.cvc-short-a' },
  { word: 'pin', graphemes: ['p', 'i', 'n'], picture: 'pin', skillId: 'en.dec.cvc-short-i' },
  { word: 'pig', graphemes: ['p', 'i', 'g'], picture: 'pig', skillId: 'en.dec.cvc-short-i' },
];

export interface StoryPage {
  text: string;
  picture: PictureId;
  /** World books: the child's own world object drawn on the page (ui/world/sprites), with `picture` as fallback. */
  sprite?: { id: string; label?: string; drawingId?: string };
}
export interface Story {
  id: string;
  locale: Locale;
  title: string;
  /** Skill that must be at least "learning" before the story unlocks. */
  requires: string;
  /** Graphemes + heart words the story is allowed to use (enforced by tests). */
  allowedGraphemes: string[];
  heartWords: string[];
  pages: StoryPage[];
  question?: { prompt: string; choices: string[]; answer: string };
}

export const STORIES: Story[] = [
  {
    id: 'sam-the-ant',
    locale: 'en-US',
    title: 'Sam the Ant',
    requires: 'en.dec.blend-mast',
    allowedGraphemes: ['m', 'a', 's', 't', 'p', 'i', 'n'],
    heartWords: ['the', 'is', 'a'],
    pages: [
      { text: 'Sam is an ant.', picture: 'ant' },
      { text: 'Sam sat in a pan.', picture: 'pan' },
      { text: 'Tim is an ant.', picture: 'ant' },
      { text: 'Tim sat in the pan.', picture: 'pan' },
      { text: 'Sam naps. Tim naps.', picture: 'moon' },
    ],
    question: { prompt: 'Where did Sam sit?', choices: ['in a pan', 'on a map', 'on a mat'], answer: 'in a pan' },
  },
  {
    id: 'sam-and-the-map',
    locale: 'en-US',
    title: 'A Map for Sam',
    requires: 'en.dec.cvc-short-a',
    allowedGraphemes: ['m', 'a', 's', 't', 'p', 'i', 'n'],
    heartWords: ['the', 'is', 'a'],
    pages: [
      { text: 'Sam is an ant.', picture: 'ant' },
      { text: 'Sam taps a map.', picture: 'map' },
      { text: 'Sam sits. Sam taps the map.', picture: 'map' },
      { text: 'Pat! Pat! Pat!', picture: 'mat' },
      { text: 'The map is a mat. Sam naps.', picture: 'map' },
    ],
    question: { prompt: 'What did Sam tap?', choices: ['a map', 'a pan', 'a pin'], answer: 'a map' },
  },
  {
    id: 'lama-ami',
    locale: 'fr-FR',
    title: 'Le lama ami',
    requires: 'fr.syl.cv',
    allowedGraphemes: ['l', 'a', 'm', 'i'],
    heartWords: ['le', 'est', 'un'],
    pages: [
      { text: 'Le lama.', picture: 'lama' },
      { text: 'Le lama est ami.', picture: 'lama' },
      { text: 'Mila a un lama.', picture: 'lama' },
    ],
  },
];

// v2 stories, all four languages.
STORIES.push(...STORIES_V2, ...STORIES_V3, ...STORIES_V4);

/** Returns words in a story text that are not decodable with its allowed set. */
export function undecodableWords(story: Story): string[] {
  const allowed = new Set(story.allowedGraphemes);
  const heart = new Set(story.heartWords.map((w) => w.toLowerCase()));
  const bad: string[] = [];
  for (const page of story.pages) {
    for (const raw of page.text.split(/\s+/)) {
      const w = raw.replace(/[^\p{L}]/gu, '').toLowerCase();
      if (!w || heart.has(w)) continue;
      // plural/verb -s is taught with s
      if (![...w].every((ch) => allowed.has(ch))) bad.push(w);
    }
  }
  return bad;
}

/** Grapheme table for any teaching language: v1 tables first, then the v2 programme. */
export function graphemesFor(locale: Locale): Record<string, GraphemeInfo> {
  const base = locale === 'en-US' ? EN_GRAPHEMES : locale === 'fr-FR' ? FR_GRAPHEMES : {};
  return { ...graphemeTable(locale), ...base };
}
