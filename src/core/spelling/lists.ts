import type { Locale } from '../types';

/**
 * High-frequency words for spelling (D-062).
 *
 * English: the Dolch sight-word lists (E. W. Dolch, 1936/1948), pre-primer,
 * primer and first grade. The lists are in the public domain and are used
 * here as plain word lists (no published materials are copied).
 *
 * French, Spanish and Portuguese: the most common function words of each
 * language (articles, pronouns, linking words), written by LEON. They are
 * facts of the language, not a published list; no Dubois-Buyse or Manulex
 * data is used (their licences are unclear).
 */
export const DOLCH: { id: string; name: string; words: string[] }[] = [
  {
    id: 'dolch-pre-primer',
    name: 'Dolch pre-primer',
    words: 'a and away big blue can come down find for funny go help here I in is it jump little look make me my not one play red run said see the three to two up we where yellow you'.split(' '),
  },
  {
    id: 'dolch-primer',
    name: 'Dolch primer',
    words: 'all am are at ate be black brown but came did do eat four get good have he into like must new no now on our out please pretty ran ride saw say she so soon that there they this too under want was well went what white who will with yes'.split(' '),
  },
  {
    id: 'dolch-first',
    name: 'Dolch first grade',
    words: 'after again an any as ask by could every fly from give going had has her him his how just know let live may of old once open over put round some stop take thank them then think walk were when'.split(' '),
  },
];

export const COMMON_WORDS: Record<'fr' | 'es' | 'pt', string[][]> = {
  fr: [
    'le la les un une et il elle on je tu de'.split(' '),
    'est a dans sur avec pour mais qui pas ne'.split(' '),
    'nous vous ils elles mon ton son des du au aux sont ont'.split(' '),
    'très bien beaucoup aussi après avant encore toujours quand comme petit grand'.split(' '),
  ],
  es: [
    'el la los las un una y de en es yo tú'.split(' '),
    'con por para pero que no se su mi al del muy'.split(' '),
    'nosotros ellos ella hay está son tiene va casa mamá papá'.split(' '),
    'también después antes siempre cuando como grande pequeño bien mucho'.split(' '),
  ],
  pt: [
    'o a os as um uma e de em é eu tu'.split(' '),
    'com por para mas que não se seu meu ao do da'.split(' '),
    'nós eles ela tem está são vai casa mãe pai muito'.split(' '),
    'também depois antes sempre quando como grande pequeno bem'.split(' '),
  ],
};

export function frequentLists(locale: Locale): { id: string; name: string; words: string[] }[] {
  const l = locale.slice(0, 2);
  if (l === 'en') return DOLCH;
  const lists = COMMON_WORDS[l as 'fr' | 'es' | 'pt'] ?? [];
  const name = { fr: 'Mots fréquents', es: 'Palabras frecuentes', pt: 'Palavras frequentes' }[l as 'fr' | 'es' | 'pt'];
  return lists.map((words, i) => ({ id: `${l}-frequent-${i + 1}`, name: `${name} ${i + 1}`, words }));
}
