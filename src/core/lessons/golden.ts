import { EN_GRAPHEMES } from '../curriculum/content';
import type { ExerciseItem, LessonPlan } from '../agent/lesson-types';

/**
 * Golden Lessons — hand-crafted reference sessions used to validate the
 * whole stack (teacher, voice, canvas, assessment, adaptation, memory).
 */

const S = EN_GRAPHEMES;

export const GOLDEN_READING: LessonPlan = {
  id: 'golden-reading-mat',
  title: 'Moon, apple, mat',
  subject: 'reading',
  locale: 'en-US',
  skillIds: ['en.pa.initial-sound', 'en.ls.m', 'en.ls.a', 'en.pa.blend-oral', 'en.dec.blend-mast'],
  intro: [
    { type: 'clear_scene' },
    { type: 'say', pose: 'talk', text: "Today we're going to read our very first word. First, let's warm up our ears." },
  ],
  items: [
    {
      id: 'r1-first-sound',
      skillId: 'en.pa.initial-sound',
      kind: 'choice',
      prompt: `Which one starts with ${S.s!.say}?`,
      choices: [
        { id: 'moon', picture: 'moon', label: 'moon' },
        { id: 'sun', picture: 'sun', label: 'sun' },
        { id: 'apple', picture: 'apple', label: 'apple' },
      ],
      answer: 'sun',
      setup: [{ type: 'clear_scene' }],
      target: { kind: 'initial-sound', grapheme: 's', locale: 'en-US' },
    },
    {
      id: 'r2-letter-m',
      skillId: 'en.ls.m',
      kind: 'choice',
      prompt: `Tap the letter that says ${S.m!.say}.`,
      choices: [
        { id: 's', label: 's' },
        { id: 'm', label: 'm' },
        { id: 'a', label: 'a' },
      ],
      answer: 'm',
      teach: [
        { type: 'clear_scene' },
        { type: 'show_letter', id: 'letter-m', grapheme: 'm', picture: 'moon' },
        { type: 'say', pose: 'point', text: `This is the letter m. It says ${S.m!.say}, like at the start of moon.` },
      ],
      setup: [{ type: 'clear_scene' }],
      target: { kind: 'letter', grapheme: 'm', locale: 'en-US' },
    },
    {
      id: 'r3-letter-a',
      skillId: 'en.ls.a',
      kind: 'choice',
      prompt: 'What sound does this letter make? Tap the picture that starts with it.',
      choices: [
        { id: 'top', picture: 'top', label: 'top' },
        { id: 'apple', picture: 'apple', label: 'apple' },
        { id: 'sun', picture: 'sun', label: 'sun' },
      ],
      answer: 'apple',
      teach: [
        { type: 'clear_scene' },
        { type: 'show_letter', id: 'letter-a', grapheme: 'a', picture: 'apple' },
        { type: 'say', pose: 'point', text: `And this is a. It says ${S.a!.say}. Open your mouth wide: ${S.a!.say}.` },
        { type: 'say', pose: 'talk', text: "Now I'll hide the picture. Let's see if you remember." },
      ],
      setup: [{ type: 'clear_scene' }, { type: 'show_letter', id: 'letter-a', grapheme: 'a' }],
      target: { kind: 'letter', grapheme: 'a', locale: 'en-US' },
    },
    {
      id: 'r4-oral-blend',
      skillId: 'en.pa.blend-oral',
      kind: 'choice',
      prompt: `I'll say a word in robot talk. ${S.m!.say}… ${S.a!.say}… ${S.t!.say}. Which picture is it?`,
      choices: [
        { id: 'map', picture: 'map', label: 'map' },
        { id: 'mat', picture: 'mat', label: 'mat' },
        { id: 'moon', picture: 'moon', label: 'moon' },
      ],
      answer: 'mat',
      setup: [{ type: 'clear_scene' }],
      target: { kind: 'oral-blend', graphemes: ['m', 'a', 't'], locale: 'en-US' },
    },
    {
      id: 'r5-decode-mat',
      skillId: 'en.dec.blend-mast',
      kind: 'choice',
      prompt: 'Now you read it. Slide the sounds together, then tap the matching picture.',
      choices: [
        { id: 'ant', picture: 'ant', label: 'ant' },
        { id: 'map', picture: 'map', label: 'map' },
        { id: 'mat', picture: 'mat', label: 'mat' },
      ],
      answer: 'mat',
      teach: [
        { type: 'clear_scene' },
        { type: 'show_word', id: 'word-am', graphemes: ['a', 'm'], split: true },
        { type: 'say', pose: 'point', text: 'Watch me read. I say each sound, then slide them together.' },
        { type: 'blend_phonemes', wordId: 'word-am', speed: 'slow' },
        { type: 'say', pose: 'talk', text: `${S.a!.say}… ${S.m!.say}… am. That word is am, like "I am Leon".` },
      ],
      setup: [{ type: 'clear_scene' }, { type: 'show_word', id: 'word', graphemes: ['m', 'a', 't'], split: true }],
      target: { kind: 'decode', graphemes: ['m', 'a', 't'], locale: 'en-US' },
    },
    {
      id: 'r6-say-sat',
      skillId: 'en.dec.blend-mast',
      kind: 'say-word',
      prompt: 'Your turn to read out loud. Read this word to me.',
      answer: 'sat',
      setup: [{ type: 'clear_scene' }, { type: 'show_word', id: 'word', graphemes: ['s', 'a', 't'], split: false }],
      target: { kind: 'decode', graphemes: ['s', 'a', 't'], locale: 'en-US' },
      speech: {
        word: 'sat',
        fallback: {
          id: 'r6-find-sat',
          skillId: 'en.dec.blend-mast',
          kind: 'choice',
          prompt: `Find the word that says ${S.s!.say}… ${S.a!.say}… ${S.t!.say}.`,
          choices: [
            { id: 'mat', label: 'mat' },
            { id: 'sat', label: 'sat' },
            { id: 'sam', label: 'Sam' },
          ],
          answer: 'sat',
          setup: [{ type: 'clear_scene' }],
          target: { kind: 'decode', graphemes: ['s', 'a', 't'], locale: 'en-US' },
        },
      },
    },
  ],
};

const numberChoices = (...ns: number[]) => ns.map((n) => ({ id: `n${n}`, label: String(n) }));

export const GOLDEN_MATH: LessonPlan = {
  id: 'golden-math-join',
  title: 'Apples together',
  subject: 'math',
  locale: 'en-US',
  skillIds: ['math.count.to5', 'math.add.within5'],
  intro: [
    { type: 'clear_scene' },
    { type: 'say', pose: 'talk', text: "Let's play with numbers. I brought some things to count." },
  ],
  items: [
    {
      id: 'm1-count-stars',
      skillId: 'math.count.to5',
      kind: 'count',
      prompt: 'How many stars are there?',
      choices: numberChoices(3, 4, 5),
      answer: 'n4',
      setup: [
        { type: 'clear_scene' },
        { type: 'show_objects', id: 'stars', object: 'star', count: 4, group: 'center', draggable: false },
        { type: 'animate_objects', id: 'stars', animation: 'arrive' },
      ],
      target: { kind: 'count', n: 4 },
    },
    {
      id: 'm2-join-3-2',
      skillId: 'math.add.within5',
      kind: 'drag-join',
      prompt: 'Three apples, and two more arrive. Drag them into one pile. How many apples now?',
      choices: numberChoices(4, 5, 6),
      answer: 'n5',
      setup: [
        { type: 'clear_scene' },
        { type: 'show_objects', id: 'left-group', object: 'apple', count: 3, group: 'left', draggable: true },
        { type: 'show_objects', id: 'right-group', object: 'apple', count: 2, group: 'right', draggable: true },
        { type: 'animate_objects', id: 'right-group', animation: 'arrive' },
      ],
      target: { kind: 'add', a: 3, b: 2 },
    },
    {
      id: 'm3-add-2-2',
      skillId: 'math.add.within5',
      kind: 'choice',
      prompt: 'Two blocks and two more blocks. How many blocks?',
      choices: numberChoices(3, 4, 5),
      answer: 'n4',
      setup: [
        { type: 'clear_scene' },
        { type: 'show_objects', id: 'left-group', object: 'block', count: 2, group: 'left', draggable: false },
        { type: 'show_objects', id: 'right-group', object: 'block', count: 2, group: 'right', draggable: false },
      ],
      target: { kind: 'add', a: 2, b: 2 },
    },
    {
      id: 'm4-add-1-3',
      skillId: 'math.add.within5',
      kind: 'choice',
      prompt: 'No pictures this time. One, plus three more. How many?',
      choices: numberChoices(3, 4, 5),
      answer: 'n4',
      setup: [{ type: 'clear_scene' }],
      target: { kind: 'add', a: 1, b: 3 },
    },
    {
      id: 'm5-add-4-1',
      skillId: 'math.add.within5',
      kind: 'choice',
      prompt: 'Four, and one more. How many?',
      choices: numberChoices(4, 5, 6),
      answer: 'n5',
      setup: [{ type: 'clear_scene' }],
      target: { kind: 'add', a: 4, b: 1 },
    },
  ],
};

/**
 * First interactive assessment during onboarding: three quick, game-like
 * items. Results are recorded as real observations that seed the learner model.
 */
export const PLACEMENT: LessonPlan = {
  id: 'placement-v1',
  title: 'Warm-up game',
  subject: 'reading',
  locale: 'en-US',
  skillIds: ['en.pa.initial-sound', 'en.ls.m', 'math.count.to5'],
  intro: [
    { type: 'clear_scene' },
    { type: 'say', pose: 'talk', text: "Let's play a tiny warm-up game, so I know where to start. There are no wrong answers here — just do your best." },
  ],
  items: [
    { ...GOLDEN_READING.items[0]!, id: 'p1-first-sound', prompt: `Which one starts with ${S.m!.say}?`, answer: 'moon' },
    {
      id: 'p2-letter-s',
      skillId: 'en.ls.s',
      kind: 'choice',
      prompt: `Tap the letter that says ${S.s!.say}.`,
      choices: [
        { id: 't', label: 't' },
        { id: 'a', label: 'a' },
        { id: 's', label: 's' },
      ],
      answer: 's',
      setup: [{ type: 'clear_scene' }],
      target: { kind: 'letter', grapheme: 's', locale: 'en-US' },
    },
    { ...GOLDEN_MATH.items[0]!, id: 'p3-count' },
  ],
};

export const PLACEMENT_FR: LessonPlan = {
  id: 'placement-fr-v1',
  title: "Jeu d'échauffement",
  subject: 'reading',
  locale: 'fr-FR',
  skillIds: ['fr.ls.a', 'math.count.to5'],
  intro: [
    { type: 'clear_scene' },
    { type: 'say', pose: 'talk', text: 'On fait un petit jeu pour que je sache par où commencer. Fais de ton mieux, il n’y a pas de piège.' },
  ],
  items: [
    {
      id: 'p1-fr-a',
      skillId: 'fr.ls.a',
      kind: 'choice',
      prompt: 'Quelle image commence par le son de cette lettre ?',
      choices: [
        { id: 'melon', picture: 'melon' },
        { id: 'pineapple', picture: 'pineapple' },
        { id: 'moon', picture: 'moon' },
      ],
      answer: 'pineapple',
      setup: [{ type: 'clear_scene' }, { type: 'show_letter', id: 'letter', grapheme: 'a' }],
      target: { kind: 'letter', grapheme: 'a', locale: 'fr-FR' },
    },
    { ...GOLDEN_MATH.items[0]!, id: 'p2-fr-count', prompt: "Combien d'étoiles ?" },
  ],
};

export function isGoldenItem(item: ExerciseItem): boolean {
  return [...GOLDEN_READING.items, ...GOLDEN_MATH.items].some((i) => i.id === item.id);
}
