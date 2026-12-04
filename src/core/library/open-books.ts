import { tr, type Locale } from '../types';
import blocked from './blocked-words.json';

/**
 * Shared-reading library: openly licensed picture books (CC BY 4.0 or public
 * domain) from African Storybook, Pratham Books / StoryWeaver and the Global
 * Digital Library, Global Storybooks and Book Dash, imported by
 * scripts/import-open-library.mjs, scripts/import-gdl.mjs and
 * scripts/import-bookdash.mjs (D-041, D-051).
 *
 * These books are NOT decodable: they are read *to* or *with* the child
 * ("On lit ensemble"), never used to assess decoding. Each one carries its
 * credits and licence, shown on its last page. Pictures are not bundled: the
 * app loads them on demand (when the parent allows it) and the book still
 * works without them.
 */

export type OpenSource = 'asp' | 'pb' | 'gpb' | 'gdl' | 'sbc' | 'bd';
export interface OpenBook {
  id: string;
  src: OpenSource;
  /** Number in the source collection (ASP/PB story number, or the GDL book id). */
  n: string;
  t: string;
  p: string[];
  /** GDL: picture file name inside the ePUB for each page. Book Dash: image file for each page. */
  im?: string[];
  /** Book Dash: a description of each page's picture (for screen readers). */
  alt?: string[];
  lv: 1 | 2 | 3 | 4;
  w: number;
  img: 'pages' | 'cover' | 'none' | 'epub' | 'files';
  by: { text: string; ill: string; tr?: string; lic: 'CC-BY-4.0' | 'CC-BY-3.0' | 'PD'; pub?: string; link?: string };
  /** Adapted (translated) by the LEON team from the source book. */
  ad?: boolean;
}

type Lang = 'en' | 'fr' | 'es' | 'pt';
const langOf = (l: Locale): Lang => l.slice(0, 2) as Lang;

const cache = new Map<Lang, OpenBook[]>();
/** All shared-reading books for a language, easiest first. Loaded on first use. */
export function openBooks(locale: Locale): OpenBook[] {
  const lang = langOf(locale);
  const hit = cache.get(lang);
  if (hit) return hit;
  let books: OpenBook[] = [];
  // Book Dash first: when a title exists twice, its copy has every page's picture and a description of it.
  if (lang === 'en') books = [...require('../../content/open-library/bd-en.json'), ...require('../../content/open-library/en.json'), ...require('../../content/open-library/gdl-en.json')];
  else if (lang === 'fr') books = [...require('../../content/open-library/bd-fr.json'), ...require('../../content/open-library/fr.json'), ...require('../../content/open-library/gdl-fr.json')];
  else if (lang === 'pt') books = [...require('../../content/open-library/pt.json'), ...require('../../content/open-library/gdl-pt.json'), ...require('../../content/open-library/bd-pt.json')];
  else books = [...require('../../content/open-library/es.json'), ...require('../../content/open-library/bd-es.json')];
  // Many GDL books are African Storybook titles too: keep the first copy (the one with page pictures).
  const seen = new Set<string>();
  const key = (b: OpenBook) => norm(b.t).replace(/[^\p{L}]/gu, '');
  books = books
    .filter((b) => !seen.has(key(b)) && !!seen.add(key(b)))
    .filter((b) => !screenText(lang, [b.t, ...b.p].join(' ')))
    .sort((a, b) => a.lv - b.lv || a.w - b.w);
  cache.set(lang, books);
  return books;
}

export function openBookById(id: string): OpenBook | undefined {
  const lang = id.split('-')[1] as Lang;
  const locale = ({ en: 'en-US', fr: 'fr-FR', es: 'es-ES', pt: 'pt-BR' } as const)[lang];
  return locale ? openBooks(locale).find((b) => b.id === id) : undefined;
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
/** The child-safety screen (same list as the import scripts). Returns the first blocked word found. */
export function screenText(lang: Lang, text: string): string | undefined {
  const list: string[] = (blocked.BLOCKED as Record<string, string[]>)[lang] ?? [];
  const t = norm(text);
  const toks = new Set(t.split(/[^\p{L}]+/u));
  return list.find((w) => (w.includes(' ') ? t.includes(w) : toks.has(w)));
}

const BANK: Record<'asp' | 'pb' | 'gpb' | 'sbc', string> = { asp: 'asp-imagebank/master/medium', pb: 'pb-imagebank/master/medium', gpb: 'pb-imagebank/master/medium', sbc: 'gsn-imagebank/master' };
const two = (i: number) => String(i).padStart(2, '0');

/** Where a page's picture comes from. Page index is 0-based; -1 = cover. */
export type PictureSource = { kind: 'url'; url: string } | { kind: 'epub'; epub: string; file: string } | null;
export function pictureFor(book: OpenBook, page: number): PictureSource {
  if (book.img === 'epub') {
    const file = page < 0 ? book.im?.find(Boolean) : book.im?.[page];
    return file ? { kind: 'epub', epub: epubUrl(book), file } : null;
  }
  if (book.img === 'files') {
    const file = page < 0 ? 'cover.jpg' : book.im?.[page];
    return file ? { kind: 'url', url: `https://raw.githubusercontent.com/bookdash/bookdash-books/gh-pages/${book.n}/${book.ad ? 'en' : book.id.split('-')[1]}/images/${file}` } : null;
  }
  if (book.img === 'none' || book.src === 'gdl' || book.src === 'bd') return null;
  const bank = BANK[book.src];
  const img = page < 0 || book.img === 'cover' ? 1 : page + 2;
  return { kind: 'url', url: `https://raw.githubusercontent.com/global-asp/${bank}/${book.n}/${two(img)}.jpg` };
}
export const epubUrl = (book: OpenBook) => `https://content.digitallibrary.io/wp-json/epub-generator/v1/book/${book.n}`;

export function sourceName(book: OpenBook): string {
  return { asp: 'African Storybook', pb: 'Pratham Books · StoryWeaver', gpb: 'Pratham Books · Global ASP', sbc: 'African Storybook · Global Storybooks', bd: 'Book Dash', gdl: book.by.pub ? `${book.by.pub} · Global Digital Library` : 'Global Digital Library' }[book.src];
}
export function sourceLink(book: OpenBook): string {
  if (book.src === 'gdl') return book.by.link ?? 'https://digitallibrary.io';
  if (book.src === 'bd') return 'https://bookdash.org';
  if (book.src === 'sbc') return 'https://globalstorybooks.net';
  return book.src === 'asp' ? 'https://africanstorybook.org' : 'https://storyweaver.org.in';
}

/** The credits line shown on a book's last page (CC BY 4.0 requires it). */
export function attribution(book: OpenBook, locale: Locale): string {
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const parts = [
    book.by.text && `${T({ en: 'Story', fr: 'Texte', es: 'Texto', pt: 'Texto' })}: ${book.by.text}`,
    book.by.ill && `${T({ en: 'Pictures', fr: 'Illustrations', es: 'Ilustraciones', pt: 'Ilustrações' })}: ${book.by.ill}`,
    book.by.tr && `${T({ en: 'Translation', fr: 'Traduction', es: 'Traducción', pt: 'Tradução' })}: ${book.by.tr}`,
    `${sourceName(book)} — ${book.by.lic === 'PD' ? T({ en: 'public domain', fr: 'domaine public', es: 'dominio público', pt: 'domínio público' }) : book.by.lic === 'CC-BY-3.0' ? 'CC BY 3.0' : 'CC BY 4.0'}`,
  ].filter(Boolean);
  if (book.ad) parts.push(T({ en: 'Adapted by LEON from the original book.', fr: 'Adapté par LEON à partir du livre original.', es: 'Adaptado por LEON a partir del libro original.', pt: 'Adaptado pelo LEON a partir do livro original.' }));
  return parts.join(' · ');
}

export const LEVELS = [1, 2, 3, 4] as const;
export function levelName(lv: number, locale: Locale): string {
  return tr(locale, {
    en: ['', 'First books', 'Short stories', 'Stories', 'Longer stories'][lv]!,
    fr: ['', 'Premiers livres', 'Petites histoires', 'Histoires', 'Histoires plus longues'][lv]!,
    es: ['', 'Primeros libros', 'Cuentos cortos', 'Cuentos', 'Cuentos más largos'][lv]!,
    pt: ['', 'Primeiros livros', 'Historinhas', 'Histórias', 'Histórias mais longas'][lv]!,
  });
}

/** The level a child is suggested to start at, from what they can already decode. */
export function suggestedLevel(masteredReadingSkills: number): 1 | 2 | 3 | 4 {
  if (masteredReadingSkills >= 30) return 4;
  if (masteredReadingSkills >= 15) return 3;
  if (masteredReadingSkills >= 5) return 2;
  return 1;
}

/**
 * Co-reading prompts for the grown-up (dialogic reading, "CROWD": Completion,
 * Recall, Open-ended, Wh-, Distancing — Whitehurst & Lonigan). One prompt a
 * page, rotating, built only from the page's own words: no invented facts.
 */
export function coReadingPrompt(book: OpenBook, page: number, locale: Locale): string {
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const text = book.p[page] ?? '';
  const last = text.replace(/[.!?»"”]+\s*$/, '').split(/\s+/).pop() ?? '';
  if (page === book.p.length - 1)
    return T({
      en: 'Recall: “What happened in this story?” Then: “What was your favourite page?”',
      fr: 'Rappel : « Qu’est-ce qui s’est passé dans cette histoire ? » Puis : « Quelle page as-tu préférée ? »',
      es: 'Recordar: «¿Qué pasó en este cuento?» Luego: «¿Cuál fue tu página favorita?»',
      pt: 'Lembrar: “O que aconteceu nesta história?” Depois: “Qual foi sua página favorita?”',
    });
  switch (page % 4) {
    case 0:
      return T({ en: 'Open: point at the picture and ask “What do you see here?” Wait, then add a word to their answer.', fr: 'Ouverte : montrez l’image et demandez « Qu’est-ce que tu vois ? » Attendez, puis ajoutez un mot à sa réponse.', es: 'Abierta: señale el dibujo y pregunte «¿Qué ves aquí?». Espere y añada una palabra a su respuesta.', pt: 'Aberta: aponte a figura e pergunte “O que você vê aqui?”. Espere e acrescente uma palavra à resposta.' });
    case 1:
      return last.length > 2
        ? T({ en: `Completion: read the page again and stop before “${last}” — let your child finish it.`, fr: `Complétion : relisez la page en vous arrêtant avant « ${last} » : laissez votre enfant finir.`, es: `Completar: relea la página y pare antes de «${last}»: deje que su hijo la termine.`, pt: `Completar: releia a página e pare antes de “${last}”: deixe a criança terminar.` })
        : T({ en: 'Wh-: ask “Who is on this page? Where are they?”', fr: 'Questions : « Qui est sur cette page ? Où sont-ils ? »', es: 'Preguntas: «¿Quién está en esta página? ¿Dónde están?»', pt: 'Perguntas: “Quem está nesta página? Onde eles estão?”' });
    case 2:
      return T({ en: 'Distancing: “Has this ever happened to you?” Link the page to your child’s day.', fr: 'Lien avec sa vie : « Ça t’est déjà arrivé ? » Reliez la page à sa journée.', es: 'Relacionar: «¿Te ha pasado algo así?» Una la página con su día.', pt: 'Relacionar: “Isso já aconteceu com você?” Ligue a página ao dia da criança.' });
    default:
      return T({ en: 'Wh-: “What do you think will happen next?” Any answer is a good answer.', fr: 'Prédire : « À ton avis, que va-t-il se passer ? » Toute réponse est bonne.', es: 'Predecir: «¿Qué crees que pasará ahora?» Toda respuesta vale.', pt: 'Prever: “O que você acha que vai acontecer?” Toda resposta vale.' });
  }
}

export function libraryCounts(): Record<Lang, number> {
  return { en: openBooks('en-US').length, fr: openBooks('fr-FR').length, es: openBooks('es-ES').length, pt: openBooks('pt-BR').length };
}
