import type { CanvasAction } from '../canvas/actions';
import { graphemesFor, type GraphemeInfo } from '../curriculum/content';
import { tr, type Locale } from '../types';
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
  'take-away',
  'number-path',
  'look-say-spell',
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

/** Strategies tried for target kinds whose skills list none. */
export const DEFAULT_STRATEGIES: Partial<Record<ExplainTarget['kind'], ExplanationId[]>> = {
  sub: ['take-away', 'number-path'],
  number: ['number-path'],
  'heart-word': ['look-say-spell'],
};

export function resolveExplanation(id: string): ExplanationId | null {
  if ((IMPLEMENTED_EXPLANATIONS as readonly string[]).includes(id)) return id as ExplanationId;
  return ALIASES[id] ?? null;
}

const g = (locale: Locale, grapheme: string): GraphemeInfo | undefined => graphemesFor(locale)[grapheme.toLowerCase()];

export function buildExplanation(explanation: ExplanationId, target: ExplainTarget, ctxLocale: Locale = 'en-US'): CanvasAction[] | null {
  const locale: Locale = 'locale' in target ? target.locale : ctxLocale;
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  switch (explanation) {
    case 'keyword-picture': {
      if (target.kind !== 'letter' && target.kind !== 'initial-sound') return null;
      const info = g(locale, target.grapheme);
      if (!info) return null;
      return [
        { type: 'clear_scene' },
        { type: 'show_letter', id: 'explain-letter', grapheme: info.grapheme, ...(info.picture ? { picture: info.picture } : {}) },
        {
          type: 'say',
          pose: 'point',
          text: T({
            en: `Look. ${info.keyword} starts with ${info.say}. ${info.say}… ${info.keyword}. This letter makes that sound.`,
            fr: `Regarde. ${info.keyword} commence par ${info.say}. ${info.say}… ${info.keyword}.`,
            es: `Mira. ${info.keyword} empieza con ${info.say}. ${info.say}… ${info.keyword}. Esta letra hace ese sonido.`,
            pt: `Olha. ${info.keyword} começa com ${info.say}. ${info.say}… ${info.keyword}. Esta letra faz esse som.`,
          }),
        },
      ];
    }
    case 'stretch-the-sound': {
      if (target.kind !== 'letter' && target.kind !== 'initial-sound') return null;
      const info = g(locale, target.grapheme);
      if (!info) return null;
      const stretched = info.continuous ? `${info.say}${info.say.slice(-1).repeat(3)}` : `${info.say}, ${info.say}, ${info.say}`;
      return [
        { type: 'clear_scene' },
        { type: 'show_letter', id: 'explain-letter', grapheme: info.grapheme },
        {
          type: 'say',
          pose: 'talk',
          text: T({
            en: `Listen while I stretch it: ${stretched}. Say it with me, nice and slow.`,
            fr: `Écoute bien comme je l'étire : ${stretched}. Dis-le avec moi, doucement.`,
            es: `Escucha cómo lo estiro: ${stretched}. Dilo conmigo, despacito.`,
            pt: `Escute como eu estico: ${stretched}. Fale comigo, bem devagar.`,
          }),
        },
      ];
    }
    case 'sound-slide': {
      if (target.kind !== 'decode' && target.kind !== 'oral-blend') return null;
      const sounds = target.graphemes.map((x) => g(locale, x)?.say ?? x);
      return [
        { type: 'clear_scene' },
        { type: 'show_word', id: 'explain-word', graphemes: target.graphemes, split: true },
        { type: 'say', pose: 'point', text: T({ en: 'We slide the sounds together, without stopping.', fr: "On fait glisser les sons, sans s'arrêter.", es: 'Deslizamos los sonidos juntos, sin parar.', pt: 'Deslizamos os sons juntos, sem parar.' }) },
        { type: 'blend_phonemes', wordId: 'explain-word', speed: 'slow' },
        { type: 'say', pose: 'encourage', text: `${sounds.join('… ')}. ${T({ en: 'Now faster in your head. Your turn.', fr: 'Maintenant, à toi.', es: 'Ahora más rápido en tu cabeza. Te toca.', pt: 'Agora mais rápido na sua cabeça. Sua vez.' })}` },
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
        text: T({ en: 'One sound at a time, left to right. Then glue them together.', fr: 'Un son à la fois, de gauche à droite.', es: 'Un sonido cada vez, de izquierda a derecha. Luego los pegamos.', pt: 'Um som de cada vez, da esquerda para a direita. Depois juntamos.' }),
      });
      return actions;
    }
    case 'objects-join': {
      if (target.kind !== 'add' || target.a + target.b > 10) return null;
      return [
        { type: 'clear_scene' },
        { type: 'show_objects', id: 'left-group', object: 'apple', count: target.a, group: 'left', draggable: false },
        { type: 'show_objects', id: 'right-group', object: 'apple', count: target.b, group: 'right', draggable: false },
        { type: 'say', pose: 'point', text: T({ en: `Here are ${target.a} apples, and here are ${target.b} more.`, fr: `Voici ${target.a} pommes, et encore ${target.b}.`, es: `Aquí hay ${target.a} manzanas, y aquí ${target.b} más.`, pt: `Aqui tem ${target.a} maçãs, e aqui mais ${target.b}.` }) },
        { type: 'group_objects', ids: ['left-group', 'right-group'], into: 'all-apples' },
        { type: 'animate_objects', id: 'all-apples', animation: 'count' },
        { type: 'say', pose: 'encourage', text: T({ en: 'Now they are all together. Touch each apple once and count them.', fr: 'Maintenant, elles sont toutes ensemble. Touche chaque pomme une fois et compte.', es: 'Ahora están todas juntas. Toca cada manzana una vez y cuéntalas.', pt: 'Agora estão todas juntas. Toque cada maçã uma vez e conte.' }) },
      ];
    }
    case 'number-line-hops': {
      if (target.kind !== 'add' || target.b > 10 || target.a + target.b > 20) return null;
      const max = Math.max(10, target.a + target.b);
      return [
        { type: 'clear_scene' },
        { type: 'show_number_line', id: 'line', min: 0, max, start: target.a, hops: target.b },
        { type: 'say', pose: 'point', text: T({ en: `Let's try a number path. We start on ${target.a}. Then we hop ${target.b} times. Watch where we land.`, fr: `Essayons un chemin de nombres. On part de ${target.a}. Puis on fait ${target.b} sauts. Regarde où on arrive.`, es: `Probemos un camino de números. Empezamos en el ${target.a}. Luego damos ${target.b} saltos. Mira dónde caemos.`, pt: `Vamos tentar um caminho de números. Começamos no ${target.a}. Depois damos ${target.b} pulos. Veja onde a gente para.` }) },
      ];
    }
    case 'count-on': {
      if (target.kind !== 'add') return null;
      const big = Math.max(target.a, target.b);
      const small = Math.min(target.a, target.b);
      if (small > 10) return null;
      return [
        { type: 'clear_scene' },
        { type: 'show_objects', id: 'more', object: 'block', count: small, group: 'right', draggable: false },
        { type: 'say', pose: 'think', text: T({ en: `A trick: keep ${big} in your head. Then count on, one for each block.`, fr: `Une astuce : garde ${big} dans ta tête. Puis continue à compter, un pour chaque cube.`, es: `Un truco: guarda el ${big} en tu cabeza. Luego sigue contando, uno por cada bloque.`, pt: `Um truque: guarde o ${big} na cabeça. Depois continue contando, um para cada bloco.` }) },
        { type: 'animate_objects', id: 'more', animation: 'count' },
      ];
    }
    case 'touch-each-once': {
      if (target.kind !== 'count') return null;
      return [
        { type: 'clear_scene' },
        { type: 'show_objects', id: 'count-me', object: 'star', count: target.n, group: 'center', draggable: false },
        { type: 'animate_objects', id: 'count-me', animation: 'count' },
        { type: 'say', pose: 'point', text: T({ en: 'Touch each star once, and say one number for each touch. The last number tells how many.', fr: 'Touche chaque étoile une fois, et dis un nombre à chaque fois. Le dernier nombre dit combien il y en a.', es: 'Toca cada estrella una vez y di un número cada vez. El último número dice cuántas hay.', pt: 'Toque cada estrela uma vez e diga um número a cada toque. O último número diz quantas são.' }) },
      ];
    }
    case 'take-away': {
      if (target.kind !== 'sub' || target.a > 10) return null;
      return [
        { type: 'clear_scene' },
        { type: 'show_objects', id: 'all', object: 'apple', count: target.a, group: 'center', draggable: false },
        { type: 'say', pose: 'point', text: T({ en: `Here are ${target.a} apples. Cover ${target.b} with your fingers. Count the ones you can still see.`, fr: `Voici ${target.a} pommes. Cache ${target.b} pommes avec tes doigts. Compte celles que tu vois encore.`, es: `Aquí hay ${target.a} manzanas. Tapa ${target.b} con tus dedos. Cuenta las que todavía ves.`, pt: `Aqui tem ${target.a} maçãs. Cubra ${target.b} com os dedos. Conte as que você ainda vê.` }) },
      ];
    }
    case 'number-path': {
      if (target.kind !== 'sub' && target.kind !== 'number' && target.kind !== 'add') return null;
      if (target.kind === 'add') {
        if (target.a % 10 !== 0 || target.b % 10 !== 0 || target.b < 20) return null;
        // Count by tens, stopping one jump before the answer.
        const steps: number[] = [];
        for (let v = target.a; v < target.a + target.b; v += 10) steps.push(v);
        return [
          { type: 'clear_scene' },
          { type: 'say', pose: 'point', text: T({ en: `Adding tens is like counting by tens. ${steps.join(', ')}… What comes next?`, fr: `Ajouter des dizaines, c’est compter de 10 en 10. ${steps.join(', ')}… Et ensuite ?`, es: `Sumar decenas es contar de 10 en 10. ${steps.join(', ')}… ¿Y después?`, pt: `Somar dezenas é contar de 10 em 10. ${steps.join(', ')}… E depois?` }) },
        ];
      }
      if (target.kind === 'sub') {
        return [
          { type: 'clear_scene' },
          { type: 'show_number_line', id: 'line', min: 0, max: Math.max(10, target.a), start: target.a, hops: 0 },
          { type: 'say', pose: 'point', text: T({ en: `Start on ${target.a}. Hop back ${target.b} times, towards zero. Where do you land?`, fr: `Pars de ${target.a}. Recule de ${target.b} sauts, vers zéro. Où arrives-tu ?`, es: `Empieza en el ${target.a}. Salta ${target.b} veces hacia atrás, hacia el cero. ¿Dónde caes?`, pt: `Comece no ${target.a}. Pule ${target.b} vezes para trás, em direção ao zero. Onde você para?` }) },
        ];
      }
      const lo = Math.max(0, Math.floor(target.n / 10) * 10);
      return [
        { type: 'clear_scene' },
        { type: 'show_number_line', id: 'line', min: lo, max: lo + 10, start: lo, hops: 0 },
        { type: 'say', pose: 'point', text: T({ en: `Here is a piece of the number path, from ${lo} to ${lo + 10}. Each step is one more. Use it to find your number.`, fr: `Voici un morceau du chemin des nombres, de ${lo} à ${lo + 10}. Chaque pas, c’est un de plus. Sers-t’en pour trouver.`, es: `Aquí tienes un trozo del camino de números, del ${lo} al ${lo + 10}. Cada paso es uno más. Úsalo para encontrarlo.`, pt: `Aqui está um pedaço do caminho dos números, do ${lo} ao ${lo + 10}. Cada passo é um a mais. Use para encontrar.` }) },
      ];
    }
    case 'look-say-spell': {
      if (target.kind !== 'heart-word') return null;
      // Models with the same set of letters spoken one by one, without showing which choice it is.
      const letters = [...target.word.toLowerCase()].join(', ');
      return [
        { type: 'clear_scene' },
        { type: 'say', pose: 'talk', text: T({ en: `This word is spelled ${letters}. Look for those letters, in that order.`, fr: `Ce mot s’écrit ${letters}. Cherche ces lettres, dans cet ordre.`, es: `Esta palabra se escribe ${letters}. Busca esas letras, en ese orden.`, pt: `Essa palavra se escreve ${letters}. Procure essas letras, nessa ordem.` }) },
      ];
    }
  }
}
