import type { Story } from './content';
import { decodeSkillId, inventory, PROGRAMMES, type Programme } from './programme';

/**
 * Decodable stories for the v2 programmes, written for LEON. Each story may
 * only use letters taught up to its unit, plus listed heart words
 * (tests/core/engine.test.ts checks every page).
 */

const upTo = (p: Programme, unit: string): string[] => {
  const out = p.known.map((x) => x.g);
  for (const u of p.units) {
    out.push(...u.graphemes.map((x) => x.g));
    if (u.id === unit) break;
  }
  // Character-level check: multi-letter graphemes contribute their letters.
  return [...new Set(out.join(''))];
};

const P = (locale: string) => PROGRAMMES.find((p) => p.locale === locale)!;
const EN = P('en-US');
const FR = P('fr-FR');
const ES = P('es-ES');
const PT = P('pt-BR');

const story = (p: Programme, unit: string, s: Omit<Story, 'locale' | 'requires' | 'allowedGraphemes'>): Story => ({
  ...s,
  locale: p.locale,
  requires: decodeSkillId(p, unit),
  allowedGraphemes: upTo(p, unit),
});

export const STORIES_V2: Story[] = [
  story(EN, 'u3', {
    id: 'big-red-bus',
    title: 'The Big Red Bus',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'Sam got on a big red bus.', picture: 'map' },
      { text: 'The bus is hot.', picture: 'sun' },
      { text: 'Sam had a fan.', picture: 'sun' },
      { text: 'Sam and Dad sit on the bus. It is fun!', picture: 'map' },
    ],
    question: { prompt: 'What did Sam have?', choices: ['a fan', 'a hat', 'a cup'], answer: 'a fan' },
  }),
  story(EN, 'u5', {
    id: 'fox-in-a-box',
    title: 'Fox in a Box',
    heartWords: ['the', 'a', 'is', 'to'],
    pages: [
      { text: 'A fox sat in a box.', picture: 'block' },
      { text: 'The box had a lid. Fox hid in the box.', picture: 'block' },
      { text: 'Max the dog sat on the lid!', picture: 'block' },
      { text: 'Fox is stuck in the box. Max lets Fox get out of it.', picture: 'block' },
    ],
    question: { prompt: 'Who sat on the lid?', choices: ['Max', 'Fox', 'Sam'], answer: 'Max' },
  }),
  story(EN, 'u8', {
    id: 'fish-in-a-dish',
    title: 'Fish in a Dish',
    heartWords: ['the', 'a', 'is', 'of'],
    pages: [
      { text: 'A red fish is in a dish.', picture: 'fish' },
      { text: 'The fish can swish and flip.', picture: 'fish' },
      { text: 'Pip the cat sits and wishes.', picture: 'fish' },
      { text: 'The fish is quick! Pip gets a shell, not a fish.', picture: 'fish' },
    ],
    question: { prompt: 'What did Pip get?', choices: ['a shell', 'a fish', 'a dish'], answer: 'a shell' },
  }),
  story(EN, 'u13', {
    id: 'the-green-tree',
    title: 'The Green Tree',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'A bee sat in a green tree.', picture: 'sun' },
      { text: 'The bee had a leaf.', picture: 'sun' },
      { text: 'Sam had a seat in the tree. Sam can see the sea.', picture: 'island' },
      { text: 'The bee and Sam eat a snack.', picture: 'apple' },
    ],
    question: { prompt: 'What can Sam see?', choices: ['the sea', 'a bus', 'a fox'], answer: 'the sea' },
  }),
  story(EN, 'u17', {
    id: 'the-star-farm',
    title: 'The Star Farm',
    heartWords: ['the', 'a', 'is', 'they'],
    pages: [
      { text: 'Max has a farm.', picture: 'pig' },
      { text: 'The farm has a goat and a pig.', picture: 'pig' },
      { text: 'At dark, the goat sees a star.', picture: 'star' },
      { text: 'The pig sleeps in the barn. The goat looks at the star.', picture: 'star' },
    ],
    question: { prompt: 'What did the goat see?', choices: ['a star', 'a pig', 'a barn'], answer: 'a star' },
  }),
  story(FR, 'u5', {
    id: 'le-velo-de-leo',
    title: 'Le vélo de Léo',
    heartWords: ['le', 'un', 'est', 'sur', 'la'],
    pages: [
      { text: 'Léo a un vélo.', picture: 'sun' },
      { text: 'Le vélo est rapide.', picture: 'sun' },
      { text: 'Léo file sur la piste.', picture: 'map' },
      { text: 'Papa a vu Léo. Bravo, Léo !', picture: 'sun' },
    ],
    question: { prompt: 'Qui a vu Léo ?', choices: ['papa', 'mamie', 'Lola'], answer: 'papa' },
  }),
  story(FR, 'u9', {
    id: 'maman-et-le-mouton',
    title: 'Maman et le mouton',
    heartWords: ['le', 'un', 'avec', 'il', 'sur'],
    pages: [
      { text: 'Maman a un mouton.', picture: 'lama' },
      { text: 'Le mouton a un ruban.', picture: 'lama' },
      { text: 'Maman lave le mouton avec du savon.', picture: 'lama' },
      { text: 'Il a du savon sur le menton !', picture: 'lama' },
    ],
    question: { prompt: 'Avec quoi Maman lave le mouton ?', choices: ['du savon', 'un ruban', 'un melon'], answer: 'du savon' },
  }),
  story(ES, 'u5', {
    id: 'el-oso-de-lola',
    title: 'El oso de Lola',
    heartWords: ['el', 'un', 'es', 'de'],
    pages: [
      { text: 'Mi mamá me mima.', picture: 'sun' },
      { text: 'Lola tiene un oso.', picture: 'sun' },
      { text: 'El oso es de Lola.', picture: 'sun' },
      { text: 'Lola mima al oso. ¡Fin!', picture: 'moon' },
    ],
    question: { prompt: '¿Qué tiene Lola?', choices: ['un oso', 'un pato', 'una pala'], answer: 'un oso' },
  }),
  story(ES, 'u8', {
    id: 'el-gato-y-el-pato',
    title: 'El gato y el pato',
    heartWords: ['el', 'y', 'en', 'se'],
    pages: [
      { text: 'El gato mira al pato.', picture: 'island' },
      { text: 'El pato se va al lago.', picture: 'island' },
      { text: 'El gato no nada. El pato nada en el lago.', picture: 'island' },
      { text: '¡El gato se moja!', picture: 'island' },
    ],
    question: { prompt: '¿Quién nada en el lago?', choices: ['el pato', 'el gato', 'el oso'], answer: 'el pato' },
  }),
  story(PT, 'u6', {
    id: 'a-pipa-da-nina',
    title: 'A pipa da Nina',
    heartWords: ['a', 'o', 'uma', 'para', 'é'],
    pages: [
      { text: 'Nina tem uma pipa.', picture: 'sun' },
      { text: 'A pipa voa. A pipa sobe.', picture: 'sun' },
      { text: 'Nina ri.', picture: 'sun' },
      { text: 'A pipa voa para o sol.', picture: 'sun' },
    ],
    question: { prompt: 'O que a Nina tem?', choices: ['uma pipa', 'uma bola', 'um sapo'], answer: 'uma pipa' },
  }),
  story(PT, 'u9', {
    id: 'o-ninho',
    title: 'O ninho',
    heartWords: ['o', 'a', 'um', 'é'],
    pages: [
      { text: 'Olha o ninho!', picture: 'nest' },
      { text: 'No ninho tem um ovo.', picture: 'nest' },
      { text: 'O ovo é da galinha. A galinha cuida do ovo.', picture: 'nest' },
      { text: 'Piu! Piu!', picture: 'nest' },
    ],
    question: { prompt: 'De quem é o ovo?', choices: ['da galinha', 'do gato', 'do sapo'], answer: 'da galinha' },
  }),
];

export const STORY_COUNT_BY_LOCALE = (stories: Story[]) =>
  stories.reduce<Record<string, number>>((m, s) => ({ ...m, [s.locale]: (m[s.locale] ?? 0) + 1 }), {});

// Exported for tests: every grapheme of a programme, flattened to letters.
export const lettersOf = (p: Programme) => [...new Set(inventory(p).map((x) => x.g).join(''))];
