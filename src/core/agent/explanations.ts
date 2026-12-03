import type { CanvasAction } from '../canvas/actions';
import { EN_GRAPHEMES, FR_GRAPHEMES, type GraphemeInfo } from '../curriculum/content';
import type { ExplainTarget } from './lesson-types';

/**
 * Deterministic alternative explanations — "I do" models that re-teach a
 * concept another way WITHOUT revealing the answer of the item in progress
 * (for decoding we model with the item's own sounds but stop short of naming
 * the matching picture; for arithmetic we show the structure and let the
 * learner count the result).
 */

export const IMPLEMENTED_EXPLANATIONS = [
  'keyword-picture',
  'stretch-the-sound',
  'sound-slide',
  'build-the-word',
  'objects-join',
  'number-line-hops',
  'count-on',
  'touch-each-once',
] as const;
export type ExplanationId = (typeof IMPLEMENTED_EXPLANATIONS)[number];

const ALIASES: Record<string, ExplanationId> = {
  'mouth-shape': 'stretch-the-sound',
  'sound-motion': 'stretch-the-sound',
  'slide-sounds-together': 'sound-slide',
  'continuous-blending': 'sound-slide',
  'glisse-les-sons': 'sound-slide',
  'son-continu': 'stretch-the-sound',
  'ten-frame': 'objects-join',
  'move-when-counted': 'touch-each-once',
  'vowel-contrast': 'stretch-the-sound',
  'syllabe-par-syllabe': 'sound-slide',
};

export function resolveExplanation(id: string): ExplanationId | null {
  if ((IMPLEMENTED_EXPLANATIONS as readonly string[]).includes(id)) return id as ExplanationId;
  return ALIASES[id] ?? null;
}

const g = (locale: string, grapheme: string): GraphemeInfo | undefined =>
  (locale === 'fr-FR' ? FR_GRAPHEMES : EN_GRAPHEMES)[grapheme.toLowerCase()];

const fr = (t: ExplainTarget) => 'locale' in t && t.locale === 'fr-FR';

export function buildExplanation(explanation: ExplanationId, target: ExplainTarget): CanvasAction[] | null {
  switch (explanation) {
    case 'keyword-picture': {
      if (target.kind !== 'letter' && target.kind !== 'initial-sound') return null;
      const info = g(target.locale, target.grapheme);
      if (!info) return null;
      return [
        { type: 'clear_scene' },
        { type: 'show_letter', id: 'explain-letter', grapheme: info.grapheme, picture: info.picture },
        {
          type: 'say',
          pose: 'point',
          text: fr(target)
            ? `Regarde. ${info.keyword} commence par ${info.say}. ${info.say}… ${info.keyword}.`
            : `Look. ${info.keyword} starts with ${info.say}. ${info.say}… ${info.keyword}. This letter makes that sound.`,
        },
      ];
    }
    case 'stretch-the-sound': {
      if (target.kind !== 'letter' && target.kind !== 'initial-sound') return null;
      const info = g(target.locale, target.grapheme);
      if (!info) return null;
      const stretched = info.continuous ? `${info.say}${info.say.slice(-1).repeat(3)}` : `${info.say}, ${info.say}, ${info.say}`;
      return [
        { type: 'clear_scene' },
        { type: 'show_letter', id: 'explain-letter', grapheme: info.grapheme },
        {
          type: 'say',
          pose: 'talk',
          text: fr(target)
            ? `Écoute bien comme je l'étire : ${stretched}. Dis-le avec moi, doucement.`
            : `Listen while I stretch it: ${stretched}. Say it with me, nice and slow.`,
        },
      ];
    }
    case 'sound-slide': {
      if (target.kind !== 'decode' && target.kind !== 'oral-blend') return null;
      const sounds = target.graphemes.map((x) => g(target.locale, x)?.say ?? x);
      return [
        { type: 'clear_scene' },
        { type: 'show_word', id: 'explain-word', graphemes: target.graphemes, split: true },
        { type: 'say', pose: 'point', text: fr(target) ? 'On fait glisser les sons, sans s\'arrêter.' : 'We slide the sounds together, without stopping.' },
        { type: 'blend_phonemes', wordId: 'explain-word', speed: 'slow' },
        { type: 'say', pose: 'encourage', text: fr(target) ? `${sounds.join('… ')}. Maintenant, à toi.` : `${sounds.join('… ')}. Now faster in your head. Your turn.` },
      ];
    }
    case 'build-the-word': {
      if (target.kind !== 'decode') return null;
      const actions: CanvasAction[] = [{ type: 'clear_scene' }, { type: 'show_word', id: 'explain-word', graphemes: target.graphemes, split: true }];
      target.graphemes.forEach((_, index) => {
        actions.push({ type: 'highlight_grapheme', wordId: 'explain-word', index });
      });
      actions.push({
        type: 'say',
        pose: 'point',
        text: fr(target) ? 'Un son à la fois, de gauche à droite.' : 'One sound at a time, left to right. Then glue them together.',
      });
      return actions;
    }
    case 'objects-join': {
      if (target.kind !== 'add') return null;
      return [
        { type: 'clear_scene' },
        { type: 'show_objects', id: 'left-group', object: 'apple', count: target.a, group: 'left', draggable: false },
        { type: 'show_objects', id: 'right-group', object: 'apple', count: target.b, group: 'right', draggable: false },
        { type: 'say', pose: 'point', text: `Here are ${target.a} apples, and here are ${target.b} more.` },
        { type: 'group_objects', ids: ['left-group', 'right-group'], into: 'all-apples' },
        { type: 'animate_objects', id: 'all-apples', animation: 'count' },
        { type: 'say', pose: 'encourage', text: 'Now they are all together. Touch each apple once and count them.' },
      ];
    }
    case 'number-line-hops': {
      if (target.kind !== 'add') return null;
      const max = Math.max(10, target.a + target.b);
      return [
        { type: 'clear_scene' },
        { type: 'show_number_line', id: 'line', min: 0, max, start: target.a, hops: target.b },
        {
          type: 'say',
          pose: 'point',
          text: `Let's try a number path. We start on ${target.a}. Then we hop ${target.b} times. Watch where we land.`,
        },
      ];
    }
    case 'count-on': {
      if (target.kind !== 'add') return null;
      const big = Math.max(target.a, target.b);
      const small = Math.min(target.a, target.b);
      return [
        { type: 'clear_scene' },
        { type: 'show_objects', id: 'more', object: 'block', count: small, group: 'right', draggable: false },
        { type: 'say', pose: 'think', text: `A trick: keep ${big} in your head. Then count on, one for each block.` },
        { type: 'animate_objects', id: 'more', animation: 'count' },
      ];
    }
    case 'touch-each-once': {
      if (target.kind !== 'count') return null;
      return [
        { type: 'clear_scene' },
        { type: 'show_objects', id: 'count-me', object: 'star', count: target.n, group: 'center', draggable: false },
        { type: 'animate_objects', id: 'count-me', animation: 'count' },
        { type: 'say', pose: 'point', text: 'Touch each star once, and say one number for each touch. The last number tells how many.' },
      ];
    }
  }
}
