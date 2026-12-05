import type { Locale } from '../types';
import type { PictureId, Story } from './content';
import { allowedFor, decodeSkillId, inventory, PROGRAMMES, segment, type Programme } from './programme';

/**
 * Generated decodable mini-books (D-042). For every reading unit of every
 * programme, LEON builds up to BOOKS_PER_UNIT short books from a hand-tagged
 * lexicon and sentence frames written for LEON. A sentence is kept only if
 * every word is a heart word already met or splits into graphemes already
 * taught (the same rule as the hand-written stories), so each book is
 * readable at exactly its unit. Generation is deterministic (seeded), runs on
 * the device in a few milliseconds and adds nothing to the download.
 *
 * Honest limits: these books are practice texts with a simple arc (meet,
 * describe, act, end), not literature; the hand-written and open-library
 * books carry the stories. Spanish, Portuguese and French frames need review
 * by a native-speaking reading specialist, like the programmes themselves.
 */

export const BOOKS_PER_UNIT = 80;

type G = 'm' | 'f';
interface Noun {
  w: string;
  g?: G;
  /** Can act (animals, people). */
  a?: boolean;
  pic?: PictureId;
}
interface Lex {
  names: { w: string; g: G }[];
  nouns: Noun[];
  /** Adjectives that fit objects and animals (colour, size, texture). */
  adjs: { m: string; f: string }[];
  /** How a child feels at the end of a book. */
  happy: { m: string; f: string }[];
  /** Verb as used after the subject (3rd person singular, or base form after "can" in English). */
  verbs: string[];
  art: { def: Record<G, string>; ind: Record<G, string>; on: Record<G, string> };
  frames: {
    has: string;
    is: string;
    hasAdj?: string;
    acts: string;
    onTop: string;
    withName: string;
    ends: string[];
    title: string[];
    question: string;
  };
}

const n = (w: string, extra: Partial<Noun> = {}): Noun => ({ w, ...extra });
const m = (w: string, extra: Partial<Noun> = {}): Noun => ({ w, g: 'm', ...extra });
const f = (w: string, extra: Partial<Noun> = {}): Noun => ({ w, g: 'f', ...extra });
const both = (s: string) => ({ m: s, f: s });

const LEX: Record<'en' | 'fr' | 'es' | 'pt', Lex> = {
  en: {
    names: ['Sam', 'Tim', 'Pam', 'Nat', 'Dan', 'Meg', 'Ben', 'Kim', 'Max', 'Liz', 'Gus', 'Jen', 'Rob', 'Ted', 'Dot', 'Kit', 'Bess', 'Jack', 'Beth', 'Seth'].map((w, i) => ({ w, g: i % 2 ? 'f' : 'm' })),
    nouns: [
      n('cat', { a: true, pic: 'cat' }), n('dog', { a: true, pic: 'dog' }), n('pig', { a: true, pic: 'pig' }), n('rat', { a: true, pic: 'mouse' }), n('hen', { a: true, pic: 'bird' }), n('fox', { a: true }), n('duck', { a: true, pic: 'bird' }), n('yak', { a: true }), n('bug', { a: true, pic: 'ant' }), n('moth', { a: true }), n('chick', { a: true, pic: 'bird' }), n('fish', { a: true, pic: 'fish' }), n('pup', { a: true, pic: 'dog' }), n('ant', { a: true, pic: 'ant' }), n('frog', { a: true, pic: 'frog' }),
      n('sheep', { a: true }), n('bee', { a: true }), n('seal', { a: true, pic: 'fish' }), n('goat', { a: true }), n('snail', { a: true, pic: 'snail' }), n('shark', { a: true, pic: 'fish' }), n('bird', { a: true, pic: 'bird' }), n('toad', { a: true, pic: 'frog' }), n('hamster', { a: true, pic: 'mouse' }),
      n('cap', { pic: 'hat' }), n('pan', { pic: 'pan' }), n('pot', { pic: 'pan' }), n('mop'), n('hat', { pic: 'hat' }), n('cup'), n('mug'), n('nut'), n('hut'), n('bed'), n('rug', { pic: 'mat' }), n('fan'), n('fig'), n('bag'), n('bus', { pic: 'train' }), n('net'), n('pen'), n('bun', { pic: 'cake' }), n('log'), n('lamp'), n('sock'), n('rock'), n('jam'), n('jet'), n('jug'), n('web'), n('wig'), n('van', { pic: 'train' }), n('box', { pic: 'block' }), n('quilt'), n('bell'), n('doll'), n('ship', { pic: 'boat' }), n('shell'), n('dish'), n('chest', { pic: 'block' }), n('bench'), n('ring', { pic: 'crown' }), n('tent'), n('map', { pic: 'map' }), n('mat', { pic: 'mat' }), n('pin', { pic: 'pin' }), n('nest', { pic: 'nest' }), n('top', { pic: 'top' }), n('melon', { pic: 'melon' }), n('drum'), n('sled'), n('kite'),
      n('tree', { pic: 'flower' }), n('boat', { pic: 'boat' }), n('coat'), n('moon', { pic: 'moon' }), n('spoon'), n('book'), n('star', { pic: 'star' }), n('car', { pic: 'train' }), n('train', { pic: 'train' }), n('cake', { pic: 'cake' }), n('crown', { pic: 'crown' }), n('flower', { pic: 'flower' }), n('pail'), n('leaf', { pic: 'flower' }), n('bowl'), n('scarf'), n('fork'),
    ],
    adjs: ['big', 'red', 'hot', 'wet', 'pink', 'soft', 'long', 'thick', 'black', 'green', 'clean', 'cool', 'dark', 'short', 'small', 'bright'].map(both),
    happy: ['glad', 'happy'].map(both),
    verbs: ['sit', 'nap', 'hop', 'dig', 'run', 'hug', 'jog', 'swim', 'kick', 'sing', 'dash', 'fetch', 'jump', 'rest', 'nod', 'spin', 'sniff', 'munch', 'sleep', 'read', 'eat', 'float', 'zoom', 'swing', 'play', 'paint', 'clap'],
    art: { def: { m: 'the', f: 'the' }, ind: { m: 'a', f: 'a' }, on: { m: 'on the', f: 'on the' } },
    frames: {
      has: '{N} has {ind} {n}.',
      is: 'The {n} is {adj2}.',
      hasAdj: '{N} has {ind} {adj} {n}.',
      acts: 'The {a} can {v}.',
      onTop: 'The {n} is {on} {n2}.',
      withName: '{N} and the {a} {v}.',
      ends: ['It is fun!', '{N} is {Nadj}.', '{N} and the {a} rest.', 'The end.'],
      title: ['{N} and the {a}', 'The {adj} {n}', '{N} has {ind} {n}', '{N}'],
      question: 'What does {N} have?',
    },
  },
  fr: {
    names: [
      { w: 'Lila', g: 'f' }, { w: 'Rémi', g: 'm' }, { w: 'Léo', g: 'm' }, { w: 'Mila', g: 'f' }, { w: 'Malo', g: 'm' }, { w: 'Nina', g: 'f' }, { w: 'Sami', g: 'm' }, { w: 'Lou', g: 'f' }, { w: 'Tom', g: 'm' }, { w: 'Lina', g: 'f' }, { w: 'Mona', g: 'f' }, { w: 'Timéo', g: 'm' }, { w: 'Sonia', g: 'f' }, { w: 'Bilal', g: 'm' }, { w: 'Jade', g: 'f' }, { w: 'Noé', g: 'm' },
    ],
    nouns: [
      m('lama', { a: true, pic: 'lama' }), m('rat', { a: true, pic: 'mouse' }), m('cheval', { a: true, pic: 'horse' }), m('chat', { a: true, pic: 'cat' }), m('zébu', { a: true }), m('loup', { a: true, pic: 'dog' }), m('mouton', { a: true }), m('cochon', { a: true, pic: 'pig' }), m('dragon', { a: true }), m('lapin', { a: true }), m('oiseau', { a: true, pic: 'bird' }), m('chameau', { a: true, pic: 'horse' }), m('dauphin', { a: true, pic: 'fish' }), m('requin', { a: true, pic: 'fish' }), m('phoque', { a: true, pic: 'fish' }), m('canard', { a: true, pic: 'bird' }), m('robot', { a: true }), m('bébé', { a: true }),
      f('tortue', { a: true, pic: 'turtle' }), f('mule', { a: true, pic: 'horse' }), f('limace', { a: true, pic: 'snail' }), f('biche', { a: true }), f('souris', { a: true, pic: 'mouse' }), f('poule', { a: true, pic: 'bird' }),
      m('lit'), m('mur'), m('sirop'), m('tapis', { pic: 'mat' }), m('vélo'), m('dé', { pic: 'block' }), m('domino', { pic: 'block' }), m('radis'), m('bol'), m('café'), m('cube', { pic: 'block' }), m('melon', { pic: 'melon' }), m('savon'), m('ballon'), m('bouton'), m('sapin', { pic: 'flower' }), m('bateau', { pic: 'boat' }), m('chapeau', { pic: 'hat' }), m('jardin', { pic: 'flower' }), m('panier'), m('tambour'), m('nid', { pic: 'nest' }),
      f('lune', { pic: 'moon' }), f('moto', { pic: 'train' }), f('tomate', { pic: 'apple' }), f('salade'), f('poupée'), f('jupe'), f('robe'), f('bulle'), f('chemise'), f('carotte'), f('soupe'), f('roue'), f('boule'), f('loupe'), f('pomme', { pic: 'apple' }), f('banane'), f('voiture', { pic: 'train' }), f('poire', { pic: 'apple' }), f('fraise'), f('chaise'), f('photo'), f('cabane'), f('valise'), f('couronne', { pic: 'crown' }), f('tarte', { pic: 'cake' }),
    ],
    adjs: [
      { m: 'petit', f: 'petite' }, { m: 'joli', f: 'jolie' }, { m: 'rouge', f: 'rouge' }, { m: 'vert', f: 'verte' }, { m: 'mouillé', f: 'mouillée' }, { m: 'rond', f: 'ronde' }, { m: 'doré', f: 'dorée' }, { m: 'bleu', f: 'bleue' }, { m: 'propre', f: 'propre' }, { m: 'lourd', f: 'lourde' },
    ],
    happy: [{ m: 'ravi', f: 'ravie' }, { m: 'content', f: 'contente' }, { m: 'joyeux', f: 'joyeuse' }],
    verbs: ['dort', 'rit', 'lit', 'file', 'saute', 'nage', 'mange', 'danse', 'chante', 'joue', 'roule', 'tourne', 'vole', 'tape', 'dîne', 'boude', 'arrive', 'court'],
    art: { def: { m: 'le', f: 'la' }, ind: { m: 'un', f: 'une' }, on: { m: 'sur le', f: 'sur la' } },
    frames: {
      has: '{N} a {ind} {n}.',
      is: '{Def} {n} est {adj2}.',
      hasAdj: '{N} a {ind} {n} {adj}.',
      acts: '{Def} {a} {v}.',
      onTop: '{Def} {n} est {on} {n2}.',
      withName: '{N} {v} avec {def} {a}.',
      ends: ['{N} est {Nadj} !', 'Il fait beau.', 'Fini !', '{N} rit.'],
      title: ['{N} et {def} {a}', '{Def} {n} {adj}', '{N}'],
      question: 'Qu’est-ce que {N} a ?',
    },
  },
  es: {
    names: [
      { w: 'Ema', g: 'f' }, { w: 'Pepe', g: 'm' }, { w: 'Lupe', g: 'f' }, { w: 'Memo', g: 'm' }, { w: 'Lola', g: 'f' }, { w: 'Tito', g: 'm' }, { w: 'Sofi', g: 'f' }, { w: 'Dani', g: 'm' }, { w: 'Nico', g: 'm' }, { w: 'Rosa', g: 'f' }, { w: 'Beto', g: 'm' }, { w: 'Mimí', g: 'f' }, { w: 'Toño', g: 'm' }, { w: 'Paula', g: 'f' }, { w: 'Jacobo', g: 'm' }, { w: 'Chela', g: 'f' },
    ],
    nouns: [
      m('oso', { a: true }), m('sapo', { a: true, pic: 'frog' }), m('lobo', { a: true, pic: 'dog' }), m('pato', { a: true, pic: 'bird' }), m('gato', { a: true, pic: 'cat' }), m('toro', { a: true }), m('mono', { a: true }), m('perro', { a: true, pic: 'dog' }), m('burro', { a: true, pic: 'horse' }), m('ratón', { a: true, pic: 'mouse' }), m('conejo', { a: true }), m('caballo', { a: true, pic: 'horse' }), m('pollito', { a: true, pic: 'bird' }), m('pez', { a: true, pic: 'fish' }), m('bebé', { a: true }),
      f('foca', { a: true, pic: 'fish' }), f('vaca', { a: true }), f('rana', { a: true, pic: 'frog' }), f('oveja', { a: true }), f('jirafa', { a: true }), f('gallina', { a: true, pic: 'bird' }), f('tortuga', { a: true, pic: 'turtle' }), f('llama', { a: true, pic: 'lama' }), f('abeja', { a: true }),
      m('mapa', { pic: 'map' }), m('palo'), m('nido', { pic: 'nest' }), m('sol', { pic: 'sun' }), m('pan', { pic: 'cake' }), m('dado', { pic: 'block' }), m('queso'), m('globo'), m('barco', { pic: 'boat' }), m('tren', { pic: 'train' }), m('coche', { pic: 'train' }), m('pastel', { pic: 'cake' }), m('melón', { pic: 'melon' }), m('sombrero', { pic: 'hat' }), m('libro'), m('vaso'),
      f('moto', { pic: 'train' }), f('mesa'), f('sopa'), f('pala'), f('luna', { pic: 'moon' }), f('lupa'), f('tapa'), f('pelota'), f('nube'), f('cama'), f('casa'), f('taza'), f('llave'), f('silla'), f('manzana', { pic: 'apple' }), f('piña', { pic: 'pineapple' }), f('corona', { pic: 'crown' }), f('flor', { pic: 'flower' }), f('isla', { pic: 'island' }), f('estrella', { pic: 'star' }), f('maleta'), f('cometa'),
    ],
    adjs: [
      { m: 'lindo', f: 'linda' }, { m: 'alto', f: 'alta' }, { m: 'bonito', f: 'bonita' }, { m: 'rojo', f: 'roja' }, { m: 'mojado', f: 'mojada' }, { m: 'pequeño', f: 'pequeña' }, { m: 'rápido', f: 'rápida' }, { m: 'limpio', f: 'limpia' }, { m: 'nuevo', f: 'nueva' }, { m: 'amarillo', f: 'amarilla' }, { m: 'suave', f: 'suave' }, { m: 'azul', f: 'azul' },
    ],
    happy: [{ m: 'contento', f: 'contenta' }, { m: 'feliz', f: 'feliz' }],
    verbs: ['nada', 'salta', 'come', 'lee', 'sube', 'baila', 'pinta', 'mira', 'ríe', 'duerme', 'corre', 'canta', 'juega', 'se sienta', 'saluda', 'pasea'],
    art: { def: { m: 'el', f: 'la' }, ind: { m: 'un', f: 'una' }, on: { m: 'en el', f: 'en la' } },
    frames: {
      has: '{N} tiene {ind} {n}.',
      is: '{Def} {n} es {adj2}.',
      hasAdj: '{N} tiene {ind} {n} {adj}.',
      acts: '{Def} {a} {v}.',
      onTop: '{Def} {n} está {on} {n2}.',
      withName: '{N} y {def} {a} pasean.',
      ends: ['¡{N} está {Nadj}!', '¡Qué día!', 'Fin.', '{N} ríe.'],
      title: ['{N} y {def} {a}', '{Def} {n} {adj}', '{N}'],
      question: '¿Qué tiene {N}?',
    },
  },
  pt: {
    names: [
      { w: 'Bia', g: 'f' }, { w: 'Davi', g: 'm' }, { w: 'Lia', g: 'f' }, { w: 'Tito', g: 'm' }, { w: 'Dudu', g: 'm' }, { w: 'Mel', g: 'f' }, { w: 'Nina', g: 'f' }, { w: 'Lulu', g: 'f' }, { w: 'Bela', g: 'f' }, { w: 'Rafa', g: 'm' }, { w: 'Pipo', g: 'm' }, { w: 'Malu', g: 'f' }, { w: 'Téo', g: 'm' }, { w: 'Duda', g: 'f' }, { w: 'Caio', g: 'm' }, { w: 'Zeca', g: 'm' },
    ],
    nouns: [
      m('pato', { a: true, pic: 'bird' }), m('bode', { a: true }), m('tatu', { a: true }), m('sapo', { a: true, pic: 'frog' }), m('gato', { a: true, pic: 'cat' }), m('galo', { a: true, pic: 'bird' }), m('lobo', { a: true, pic: 'dog' }), m('macaco', { a: true }), m('coelho', { a: true }), m('cavalo', { a: true, pic: 'horse' }), m('leão', { a: true }), m('pássaro', { a: true, pic: 'bird' }), m('bebê', { a: true }), m('peixe', { a: true, pic: 'fish' }), m('rato', { a: true, pic: 'mouse' }),
      f('vaca', { a: true }), f('galinha', { a: true, pic: 'bird' }), f('tartaruga', { a: true, pic: 'turtle' }), f('abelha', { a: true }), f('lhama', { a: true, pic: 'lama' }), f('foca', { a: true, pic: 'fish' }), f('formiga', { a: true, pic: 'ant' }),
      m('dado', { pic: 'block' }), m('boné', { pic: 'hat' }), m('pote'), m('dedo'), m('ovo'), m('sol', { pic: 'sun' }), m('mel'), m('bolo', { pic: 'cake' }), m('sapato'), m('copo'), m('livro'), m('barco', { pic: 'boat' }), m('trem', { pic: 'train' }), m('balão'), m('ninho', { pic: 'nest' }), m('melão', { pic: 'melon' }), m('chapéu', { pic: 'hat' }), m('abacaxi', { pic: 'pineapple' }), m('mapa', { pic: 'map' }),
      f('bota'), f('bola'), f('mala'), f('lata'), f('pipa'), f('moto', { pic: 'train' }), f('fita'), f('cama'), f('casa'), f('mesa'), f('sopa'), f('panela', { pic: 'pan' }), f('janela'), f('chave'), f('banana'), f('uva', { pic: 'apple' }), f('lua', { pic: 'moon' }), f('flor', { pic: 'flower' }), f('ilha', { pic: 'island' }), f('estrela', { pic: 'star' }), f('coroa', { pic: 'crown' }), f('maçã', { pic: 'apple' }),
    ],
    adjs: [
      { m: 'lindo', f: 'linda' }, { m: 'bonito', f: 'bonita' }, { m: 'novo', f: 'nova' }, { m: 'rápido', f: 'rápida' }, { m: 'alto', f: 'alta' }, { m: 'amarelo', f: 'amarela' }, { m: 'molhado', f: 'molhada' }, { m: 'azul', f: 'azul' }, { m: 'pequeno', f: 'pequena' }, { m: 'macio', f: 'macia' },
    ],
    happy: [{ m: 'contente', f: 'contente' }, { m: 'feliz', f: 'feliz' }],
    verbs: ['pula', 'nada', 'come', 'corre', 'dorme', 'lê', 'sobe', 'toma sopa', 'pinta', 'ri', 'canta', 'voa', 'olha', 'passeia', 'dança'],
    art: { def: { m: 'o', f: 'a' }, ind: { m: 'um', f: 'uma' }, on: { m: 'no', f: 'na' } },
    frames: {
      has: '{N} tem {ind} {n}.',
      is: '{Def} {n} é {adj2}.',
      hasAdj: '{N} tem {ind} {n} {adj}.',
      acts: '{Def} {a} {v}.',
      onTop: '{Def} {n} está {on} {n2}.',
      withName: '{N} e {def} {a} passeiam.',
      ends: ['{N} está {Nadj}!', 'Que dia!', 'Fim.', '{N} ri.'],
      title: ['{N} e {def} {a}', '{Def} {n} {adj}', '{N}'],
      question: 'O que {N} tem?',
    },
  },
};

/** Small deterministic PRNG (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

interface UnitCheck {
  ok: (sentence: string) => boolean;
  letters: string[];
  heart: string[];
}
function unitCheck(p: Programme, idx: number): UnitCheck {
  const allowed = allowedFor(decodeSkillId(p, p.units[idx]!.id))!;
  const graphemes = [...p.known, ...p.units.slice(0, idx + 1).flatMap((u) => u.graphemes)].map((x) => x.g);
  const heart = new Set(allowed.heartWords.map((w) => w.toLowerCase()));
  const letters = new Set(allowed.letters);
  const ok = (sentence: string) =>
    sentence
      .split(/\s+/)
      .map((raw) => raw.replace(/[^\p{L}]/gu, '').toLowerCase())
      .filter(Boolean)
      .every((w) => heart.has(w) || ([...w].every((c) => letters.has(c)) && segment(w, graphemes) !== null));
  return { ok, letters: allowed.letters, heart: allowed.heartWords };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function fill(frame: string, lex: Lex, v: { N: { w: string; g: G }; n: Noun; n2: Noun; a: Noun; adj: { m: string; f: string }; adj2: { m: string; f: string }; happy: { m: string; f: string }; verb: string }): string {
  const g = v.n.g ?? 'm';
  const ga = v.a.g ?? 'm';
  const g2 = v.n2.g ?? 'm';
  return frame
    .replace(/\{N\}/g, v.N.w)
    .replace(/\{Nadj\}/g, v.happy[v.N.g])
    .replace(/\{Def\} \{a\}/g, cap(lex.art.def[ga]) + ' ' + v.a.w)
    .replace(/\{def\} \{a\}/g, lex.art.def[ga] + ' ' + v.a.w)
    .replace(/\{Def\}/g, cap(lex.art.def[g]))
    .replace(/\{def\}/g, lex.art.def[g])
    .replace(/\{ind\}/g, lex.art.ind[g])
    .replace(/\{on\}/g, lex.art.on[g2])
    .replace(/\{n2\}/g, v.n2.w)
    .replace(/\{n\}/g, v.n.w)
    .replace(/\{a\}/g, v.a.w)
    .replace(/\{adj2\}/g, v.adj2[g])
    .replace(/\{adj\}/g, v.adj[g])
    .replace(/\{v\}/g, v.verb);
}

const cacheByLocale = new Map<Locale, Story[]>();

/** All generated books for a locale, grouped by unit in teaching order. */
export function generatedBooks(locale: Locale): Story[] {
  const hit = cacheByLocale.get(locale);
  if (hit) return hit;
  const p = PROGRAMMES.find((x) => x.locale === locale);
  const out: Story[] = [];
  if (p) p.units.forEach((_, idx) => out.push(...generateForUnit(p, idx)));
  cacheByLocale.set(locale, out);
  return out;
}

export function generateForUnit(p: Programme, idx: number, count = BOOKS_PER_UNIT): Story[] {
  const lex = LEX[p.prefix as keyof typeof LEX];
  if (!lex) return [];
  const unit = p.units[idx]!;
  const check = unitCheck(p, idx);
  const okWord = (w: string) => check.ok(w);
  const names = lex.names.filter((x) => okWord(x.w));
  const nouns = lex.nouns.filter((x) => okWord(x.w) && okWord(lex.art.def[x.g ?? 'm']) && okWord(lex.art.ind[x.g ?? 'm']));
  const animals = nouns.filter((x) => x.a);
  const things = nouns.filter((x) => !x.a);
  const adjs = lex.adjs.filter((a) => okWord(a.m) && okWord(a.f));
  const verbs = lex.verbs.filter((v) => check.ok(v));
  const happies = lex.happy.filter((a) => okWord(a.m) && okWord(a.f));
  if (!happies.length) happies.push({ m: '', f: '' });
  if (names.length < 2 || things.length < 3 || animals.length < 1 || adjs.length < 1 || verbs.length < 1) return [];

  const books: Story[] = [];
  const seen = new Set<string>();
  const r = rng(hash(`${p.locale}:${unit.id}`));
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]!;
  // Prefer the unit's own new words, so each book practises what was just taught.
  const fresh = (x: Noun) => unit.words.split(/\s+/).includes(x.w) || unit.graphemes.some((gr) => x.w.includes(gr.g));
  const thingsNew = things.filter(fresh);
  for (let tries = 0; books.length < count && tries < count * 25; tries++) {
    const N = pick(names);
    const nn = thingsNew.length && r() < 0.7 ? pick(thingsNew) : pick(things);
    const a = pick(animals);
    const n2 = pick(things.filter((x) => x.w !== nn.w));
    const adj = pick(adjs);
    const adj2 = adjs.length > 1 ? pick(adjs.filter((x) => x !== adj)) : adj;
    const happy = pick(happies);
    const verb = pick(verbs);
    const key = `${N.w}|${nn.w}|${a.w}`;
    if (seen.has(key)) continue;
    const v = { N, n: nn, n2, a, adj, adj2, happy, verb };
    const F = lex.frames;
    const cand = [
      r() < 0.5 && F.hasAdj ? F.hasAdj : F.has,
      F.is,
      F.acts,
      r() < 0.5 ? F.onTop : F.withName,
      ...F.ends.filter((e) => happy.m !== '' || !e.includes('{Nadj}')),
    ].map((fr) => fill(fr, lex, v));
    const [p1, p2, p3, p4, ...ends] = cand;
    const page1 = check.ok(p1!) ? p1! : fill(F.has, lex, v);
    if (!check.ok(page1)) continue;
    const pages = [page1, p2!, p3!, p4!].filter((s) => check.ok(s));
    const end = ends.filter((s) => check.ok(s));
    if (end.length) pages.push(end[Math.floor(r() * end.length)]!);
    if (pages.length < 3) continue;
    seen.add(key);
    const title = F.title.map((t) => fill(t, lex, v)).find((t) => check.ok(t)) ?? N.w;
    const others = things.filter((x) => x.w !== nn.w);
    const d1 = pick(others);
    const d2 = pick(others.filter((x) => x.w !== d1.w)) ?? d1;
    const choice = (x: Noun) => `${lex.art.ind[x.g ?? 'm']} ${x.w}`;
    const choices = [choice(nn), choice(d1), choice(d2)].sort(() => r() - 0.5);
    const picFor = (s: string) => (s.includes(a.w) && a.pic) || (s.includes(nn.w) && nn.pic) || (s.includes(n2.w) && n2.pic) || nn.pic || a.pic || 'star';
    books.push({
      id: `gen-${p.prefix}-${unit.id}-${books.length + 1}`,
      locale: p.locale,
      title: cap(title),
      requires: decodeSkillId(p, unit.id),
      allowedGraphemes: check.letters,
      heartWords: check.heart,
      pages: pages.map((text) => ({ text, picture: picFor(text) as PictureId })),
      question: { prompt: fill(F.question, lex, v), choices, answer: choice(nn) },
    });
  }
  return books;
}

/** Count of generated books per locale (for docs and the parent space). */
export function generatedCounts(): Record<string, number> {
  return Object.fromEntries(PROGRAMMES.map((p) => [p.locale, generatedBooks(p.locale).length]));
}

/** Words a generated book uses that are not decodable at its unit (must be empty; used by tests). */
export function generatedProblems(book: Story): string[] {
  const p = PROGRAMMES.find((x) => x.locale === book.locale)!;
  const idx = p.units.findIndex((u) => decodeSkillId(p, u.id) === book.requires);
  const check = unitCheck(p, idx);
  return [book.title, ...book.pages.map((x) => x.text)].filter((s) => !check.ok(s));
}

export const _inventoryForTests = inventory;

// ── Co-created books (D-068) ─────────────────────────────────────────────────

export interface CoCreateMenu {
  locale: Locale;
  unitIndex: number;
  names: string[];
  animals: { w: string; pic?: PictureId }[];
  things: { w: string; pic?: PictureId }[];
}

function pools(p: Programme, idx: number) {
  const lex = LEX[p.prefix as keyof typeof LEX];
  if (!lex) return null;
  const check = unitCheck(p, idx);
  const ok = (w: string) => check.ok(w);
  const nouns = lex.nouns.filter((x) => ok(x.w) && ok(lex.art.def[x.g ?? 'm']) && ok(lex.art.ind[x.g ?? 'm']));
  return {
    lex,
    check,
    names: lex.names.filter((x) => ok(x.w)),
    animals: nouns.filter((x) => x.a),
    things: nouns.filter((x) => !x.a),
    adjs: lex.adjs.filter((a) => ok(a.m) && ok(a.f)),
    verbs: lex.verbs.filter((v) => check.ok(v)),
    happies: lex.happy.filter((a) => ok(a.m) && ok(a.f)),
  };
}

/**
 * What the child may choose for a book made together: a hero, an animal
 * friend and an object, each a word the child can already decode at the
 * given unit (or the closest earlier unit with enough words).
 */
export function coCreateMenu(locale: Locale, unitIndex: number): CoCreateMenu | null {
  const p = PROGRAMMES.find((x) => x.locale === locale);
  if (!p) return null;
  for (let idx = Math.min(unitIndex, p.units.length - 1); idx >= 0; idx--) {
    const P = pools(p, idx);
    if (!P || P.names.length < 2 || P.animals.length < 1 || P.things.length < 2 || !P.adjs.length || !P.verbs.length) continue;
    return {
      locale,
      unitIndex: idx,
      names: P.names.slice(0, 6).map((x) => x.w),
      animals: P.animals.slice(0, 6).map((x) => ({ w: x.w, pic: x.pic })),
      things: P.things.slice(0, 8).map((x) => ({ w: x.w, pic: x.pic })),
    };
  }
  return null;
}

/** Builds the book from the child's three choices. Deterministic; every sentence is decodable at the unit. */
export function coCreateBook(menu: CoCreateMenu, pick: { name: string; animal: string; thing: string }, seed: number): Story | null {
  const p = PROGRAMMES.find((x) => x.locale === menu.locale)!;
  const P = pools(p, menu.unitIndex);
  if (!P) return null;
  const N = P.names.find((x) => x.w === pick.name);
  const a = P.animals.find((x) => x.w === pick.animal);
  const nn = P.things.find((x) => x.w === pick.thing);
  if (!N || !a || !nn) return null;
  const r = rng(seed);
  const one = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]!;
  const n2 = one(P.things.filter((x) => x.w !== nn.w));
  const adj = one(P.adjs);
  const adj2 = P.adjs.length > 1 ? one(P.adjs.filter((x) => x !== adj)) : adj;
  const happy = P.happies.length ? one(P.happies) : { m: '', f: '' };
  const v = { N, n: nn, n2, a, adj, adj2, happy, verb: one(P.verbs) };
  const F = P.lex.frames;
  const pages = [F.hasAdj ?? F.has, F.is, F.acts, F.withName, F.onTop, ...F.ends.filter((e) => happy.m !== '' || !e.includes('{Nadj}')).slice(0, 1)]
    .map((fr) => fill(fr, P.lex, v))
    .filter((s) => P.check.ok(s));
  if (pages.length < 3) return null;
  const title = F.title.map((t) => fill(t, P.lex, v)).find((t) => P.check.ok(t)) ?? N.w;
  const picFor = (s: string) => (s.includes(a.w) && a.pic) || (s.includes(nn.w) && nn.pic) || (s.includes(n2.w) && n2.pic) || nn.pic || a.pic || 'star';
  const others = P.things.filter((x) => x.w !== nn.w).slice(0, 2);
  const choice = (x: Noun) => `${P.lex.art.ind[x.g ?? 'm']} ${x.w}`;
  return {
    id: `mine-${p.prefix}-${hash(`${pick.name}|${pick.animal}|${pick.thing}|${seed}`)}`,
    locale: p.locale,
    title: cap(title),
    requires: decodeSkillId(p, p.units[menu.unitIndex]!.id),
    allowedGraphemes: P.check.letters,
    heartWords: P.check.heart,
    pages: pages.map((text) => ({ text, picture: picFor(text) as PictureId })),
    question: others.length === 2 ? { prompt: fill(F.question, P.lex, v), choices: [choice(nn), ...others.map(choice)].sort(() => r() - 0.5), answer: choice(nn) } : undefined,
  };
}
