/**
 * WOLOF — DRAFT, NOT TAUGHT (D-021, docs/WOLOF.md).
 *
 * A starting point for the Wolof reading expert, NOT a programme: the letters
 * of the official Latin orthography used in Senegal (as we understand it),
 * grouped the way LEON's other programmes are. No word lists, no sequence and
 * no audio are included on purpose: they must be written, ordered and
 * recorded by native-speaking teachers. Nothing in the app imports this file
 * except its test, which keeps it out of every lesson.
 */
export const WOLOF_DRAFT = {
  status: 'needs-expert-review' as const,
  vowels: ['a', 'à', 'e', 'é', 'ë', 'i', 'o', 'ó', 'u'],
  /** Long vowels are written doubled (to confirm with the expert). */
  longVowels: ['aa', 'ee', 'ée', 'ii', 'oo', 'óo', 'uu'],
  consonants: ['b', 'c', 'd', 'f', 'g', 'j', 'k', 'l', 'm', 'n', 'ñ', 'ŋ', 'p', 'q', 'r', 's', 't', 'w', 'x', 'y'],
  /** Prenasalised consonants (to confirm). */
  prenasalised: ['mb', 'nd', 'nj', 'ng', 'nk', 'mp', 'nt', 'nc', 'nq'],
  questionsForExpert: [
    'Which letters first? (other LEON programmes start with frequent, easy-to-stretch sounds)',
    'Which short words are decodable early and familiar to children aged 4–7 in Senegal and the Gambia?',
    'How to handle doubled consonants and long vowels in the first year?',
    'Which "heart words" (frequent words to learn by sight) to teach first?',
    'Regional variants to accept when a child reads aloud?',
  ],
};
