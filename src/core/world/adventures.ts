import type { LearnerMemory } from '../memory/schema';
import type { Locale } from '../types';
import { recipe, say, type L4, type ZoneId } from './catalog';
import { gift, type AdventureState, type WorldState } from './engine';
import type { Template } from './missions';
import { THEME_PROJECT, themeOf } from './themes';

/**
 * Adventure chapters — « Mon aventure » (directive §11 A, §22, §27; D-080).
 *
 * A chapter is a short story with a real end: learn something in a lesson,
 * use it to help a friend in the world, build something with it, keep a
 * trace (a book, a show), then a conclusion and a keepsake that stays in
 * the child's house. Progress is read only from what really happened after
 * the chapter began (finished lessons, missions, projects, things made,
 * shows, books), so nothing can be ticked without being done, and nothing
 * is ever lost or taken back. Chapters come one after another, chosen by the
 * device; the world stays open to free play during and after them.
 */

export type ChapterStep =
  /** A lesson finished in this area after the chapter began. */
  | { t: 'learn'; area: 'reading' | 'math' }
  /** A friend helped (independently or with help) after the chapter began. */
  | { t: 'help'; templates?: Template[] }
  /** A Speak & Build project of this template finished after the chapter began ('theme': the child's interest decides). */
  | { t: 'build'; template: string }
  /** Things of this kind made or grown after the chapter began. */
  | { t: 'make'; kind: string; count: number; zone: ZoneId }
  /** A show on the stage after the chapter began. */
  | { t: 'show' }
  /** A book about the world written after the chapter began. */
  | { t: 'book' };

export interface Adventure {
  id: string;
  sprite: string;
  zone: ZoneId;
  title: L4;
  intro: L4;
  steps: ChapterStep[];
  ending: L4;
}

export const ADVENTURES: Adventure[] = [
  {
    id: 'garden-book',
    sprite: 'flower-plant',
    zone: 'garden',
    title: { en: 'My garden tells its story', fr: 'Mon jardin raconte son histoire', es: 'Mi jardín cuenta su historia', pt: 'Meu jardim conta sua história' },
    intro: {
      en: 'Leon has an idea: let’s grow a real flower garden, and then write its story in a book for the Library Tree.',
      fr: 'Léon a une idée : faisons pousser un vrai jardin de fleurs, puis écrivons son histoire dans un livre pour l’Arbre-Bibliothèque.',
      es: 'Leon tiene una idea: hagamos crecer un jardín de flores de verdad y escribamos su historia en un libro para el Árbol Biblioteca.',
      pt: 'O Leon tem uma ideia: vamos cultivar um jardim de flores de verdade e depois escrever a história dele num livro para a Árvore-Biblioteca.',
    },
    steps: [{ t: 'learn', area: 'reading' }, { t: 'learn', area: 'math' }, { t: 'help' }, { t: 'build', template: 'flower-garden' }, { t: 'book' }],
    ending: {
      en: 'Your garden is in bloom and its story is on the shelf. You learned, you counted, you helped and you built it yourself. This trophy is for your house!',
      fr: 'Ton jardin est en fleurs et son histoire est sur l’étagère. Tu as appris, compté, aidé et tout construit toi-même. Ce trophée est pour ta maison !',
      es: 'Tu jardín está en flor y su historia está en el estante. Aprendiste, contaste, ayudaste y lo construiste tú. ¡Este trofeo es para tu casa!',
      pt: 'Seu jardim está florido e a história dele está na estante. Você aprendeu, contou, ajudou e construiu tudo. Este troféu é para a sua casa!',
    },
  },
  {
    // The same skills for every child, a different creation for each (directive §18).
    id: 'my-big-project',
    sprite: 'star',
    zone: 'garden',
    title: { en: 'My big project', fr: 'Mon grand projet', es: 'Mi gran proyecto', pt: 'Meu grande projeto' },
    intro: {
      en: 'You know what you love. Leon has a big project just for you: learn, count, build it, then write its story.',
      fr: 'Tu sais ce que tu aimes. Léon a un grand projet rien que pour toi : apprends, compte, construis-le, puis écris son histoire.',
      es: 'Sabes lo que te gusta. Leon tiene un gran proyecto solo para ti: aprende, cuenta, constrúyelo y luego escribe su historia.',
      pt: 'Você sabe do que gosta. O Leon tem um grande projeto só para você: aprenda, conte, construa e depois escreva a história.',
    },
    steps: [{ t: 'learn', area: 'reading' }, { t: 'learn', area: 'math' }, { t: 'build', template: 'theme' }, { t: 'book' }],
    ending: {
      en: 'Your big project is finished, and it is like no one else’s. Its story is on the shelf, and it stays in your world.',
      fr: 'Ton grand projet est fini, et il ne ressemble à aucun autre. Son histoire est sur l’étagère, et il reste dans ton monde.',
      es: 'Tu gran proyecto está terminado y no se parece a ningún otro. Su historia está en el estante y se queda en tu mundo.',
      pt: 'Seu grande projeto está pronto e não se parece com nenhum outro. A história dele está na estante, e ele fica no seu mundo.',
    },
  },
  {
    id: 'village-market',
    sprite: 'stall',
    zone: 'village',
    title: { en: 'Market day in the village', fr: 'Jour de marché au village', es: 'Día de mercado en el pueblo', pt: 'Dia de feira na vila' },
    intro: {
      en: 'Tomorrow is market day! Bao the frog needs help reading the orders, and the village needs fresh bread and a jam shop.',
      fr: 'Demain, c’est jour de marché ! Bao la grenouille a besoin d’aide pour lire les commandes, et le village attend du pain frais et une boutique de confitures.',
      es: '¡Mañana es día de mercado! Bao la rana necesita ayuda para leer los pedidos, y el pueblo espera pan fresco y una tienda de mermeladas.',
      pt: 'Amanhã é dia de feira! O sapo Bao precisa de ajuda para ler os pedidos, e a vila espera pão fresquinho e uma loja de geleias.',
    },
    steps: [{ t: 'learn', area: 'reading' }, { t: 'help', templates: ['order', 'read-stall', 'gather'] }, { t: 'make', kind: 'bread', count: 1, zone: 'village' }, { t: 'build', template: 'jam-shop' }],
    ending: {
      en: 'The market is open! Bao read every order thanks to you, and the whole village smells of bread and jam.',
      fr: 'Le marché est ouvert ! Grâce à toi, Bao a lu toutes les commandes, et tout le village sent le bon pain et la confiture.',
      es: '¡El mercado está abierto! Gracias a ti, Bao leyó todos los pedidos y todo el pueblo huele a pan y mermelada.',
      pt: 'A feira está aberta! Graças a você, o Bao leu todos os pedidos, e a vila inteira tem cheiro de pão e geleia.',
    },
  },
  {
    id: 'forest-count',
    sprite: 'pine-tree',
    zone: 'forest',
    title: { en: 'The counting forest', fr: 'La forêt qui compte', es: 'El bosque que cuenta', pt: 'A floresta que conta' },
    intro: {
      en: 'Oki the owl looks after the Number Forest. The trees have lost count of their fruit: let’s help Oki and plant an orchard.',
      fr: 'Oki la chouette veille sur la Forêt des Nombres. Les arbres ont perdu le compte de leurs fruits : aidons Oki et plantons un verger.',
      es: 'Oki la lechuza cuida el Bosque de los Números. Los árboles perdieron la cuenta de sus frutas: ayudemos a Oki y plantemos un huerto.',
      pt: 'A coruja Oki cuida da Floresta dos Números. As árvores perderam a conta das frutas: vamos ajudar a Oki e plantar um pomar.',
    },
    steps: [{ t: 'learn', area: 'math' }, { t: 'help', templates: ['skip-count', 'make-ten', 'gather', 'add-more', 'compare', 'groups'] }, { t: 'build', template: 'orchard' }],
    ending: {
      en: 'The forest counts again, and your orchard has a birdhouse. Oki says: “Thank you, number friend!”',
      fr: 'La forêt sait de nouveau compter, et ton verger a son nichoir. Oki dit : « Merci, ami des nombres ! »',
      es: 'El bosque vuelve a contar y tu huerto tiene su casita de pájaros. Oki dice: «¡Gracias, amigo de los números!»',
      pt: 'A floresta voltou a contar, e o seu pomar tem uma casinha de passarinho. A Oki diz: “Obrigada, amigo dos números!”',
    },
  },
  {
    id: 'big-show',
    sprite: 'stage-floor',
    zone: 'stage',
    title: { en: 'The big show', fr: 'Le grand spectacle', es: 'La gran función', pt: 'O grande show' },
    intro: {
      en: 'The island wants a show! Make a puppet at the workshop, put on a show on the stage, then write the story of the show.',
      fr: 'L’île veut un spectacle ! Fabrique une marionnette à l’atelier, joue un spectacle sur la scène, puis écris l’histoire du spectacle.',
      es: '¡La isla quiere una función! Fabrica una marioneta en el taller, haz una función en el escenario y luego escribe su historia.',
      pt: 'A ilha quer um show! Faça um fantoche na oficina, apresente um show no palco e depois escreva a história do show.',
    },
    steps: [{ t: 'learn', area: 'reading' }, { t: 'make', kind: 'puppet', count: 1, zone: 'workshop' }, { t: 'show' }, { t: 'book' }],
    ending: {
      en: 'Bravo! The whole island clapped. Your show is now a story on the shelf.',
      fr: 'Bravo ! Toute l’île a applaudi. Ton spectacle est maintenant une histoire sur l’étagère.',
      es: '¡Bravo! Toda la isla aplaudió. Tu función ahora es una historia en el estante.',
      pt: 'Bravo! A ilha inteira aplaudiu. Seu show agora é uma história na estante.',
    },
  },
];
export const adventure = (id: string) => ADVENTURES.find((a) => a.id === id);

/** The project a build step asks for, for this child ('theme' → the project of the child's interest). */
export const buildTemplate = (m: LearnerMemory, template: string) => (template === 'theme' ? THEME_PROJECT[themeOf(m)] : template);

const since = (iso: string | undefined, start: string) => !!iso && iso >= start;
const isMath = (ids: string[]) => ids.some((s) => s.startsWith('math.'));

/** Whether one step has really happened since the chapter began. */
export function stepDone(m: LearnerMemory, w: WorldState, st: AdventureState, s: ChapterStep): boolean {
  const t0 = st.startedAt;
  switch (s.t) {
    case 'learn':
      return m.episodes.some((e) => e.completed && since(e.endedAt, t0) && isMath(e.skillIds) === (s.area === 'math'));
    case 'help':
      return (w.done ?? []).some((d) => since(d.at, t0) && d.outcome !== 'not-yet' && (!s.templates || s.templates.includes(d.template as Template)));
    case 'build': {
      const tpl = buildTemplate(m, s.template);
      return (w.projects ?? []).some((p) => p.template === tpl && since(p.doneAt, t0));
    }
    case 'make':
      // Read from the log, so giving the thing to a friend afterwards does not undo the step.
      return w.log.filter((l) => l.t === 'craft' && since(l.at, t0) && recipe(l.d)?.makes === s.kind).length >= s.count;
    case 'show':
      return w.log.some((l) => l.t === 'perform' && since(l.at, t0));
    case 'book':
      return Object.values(w.entities).some((e) => e.kind === 'book' && since(e.at, t0));
  }
}

export interface ChapterView {
  adventure: Adventure;
  state: AdventureState;
  done: boolean[];
  /** Index of the first step not yet done (−1 when all are). */
  current: number;
}

export function chapterView(m: LearnerMemory, w: WorldState, st: AdventureState): ChapterView | null {
  const a = adventure(st.id);
  if (!a) return null;
  const done = a.steps.map((s) => stepDone(m, w, st, s));
  return { adventure: a, state: st, done, current: done.indexOf(false) };
}

/** The chapter being played, if any. */
export const activeAdventure = (w: WorldState) => (w.adventures ?? []).find((a) => !a.doneAt && adventure(a.id));
export const finishedAdventures = (w: WorldState) => (w.adventures ?? []).filter((a) => a.doneAt && adventure(a.id));

/** The next chapter the device proposes: the first one never finished, in order. */
export function nextAdventure(w: WorldState): Adventure | null {
  const finished = new Set(finishedAdventures(w).map((a) => a.id));
  return ADVENTURES.find((a) => !finished.has(a.id)) ?? null;
}

/** Begins the next chapter if none is being played. Idempotent. */
export function beginAdventure(w: WorldState, now: Date): { world: WorldState; state: AdventureState | null } {
  const open = activeAdventure(w);
  if (open) return { world: w, state: open };
  const a = nextAdventure(w);
  if (!a) return { world: w, state: null };
  const state: AdventureState = { id: a.id, startedAt: now.toISOString() };
  return { world: { ...w, adventures: [...(w.adventures ?? []), state] }, state };
}

/**
 * Ends the chapter being played when every step has happened: it is marked
 * finished (for good) and Leon gives a keepsake for the house. Nothing else
 * changes in the world.
 */
export function settleAdventure(m: LearnerMemory, w: WorldState, now: Date): { world: WorldState; finished: Adventure | null } {
  const st = activeAdventure(w);
  if (!st) return { world: w, finished: null };
  const v = chapterView(m, w, st);
  if (!v || v.current !== -1) return { world: w, finished: null };
  const g = gift(w, 'trophy', 'house', now);
  const done: AdventureState = { ...st, doneAt: now.toISOString(), ...(g.id ? { keepsakeId: g.id } : {}) };
  return { world: { ...g.world, adventures: (g.world.adventures ?? []).map((a) => (a === st ? done : a)) }, finished: v.adventure };
}

/** What the child sees for a step (short, read aloud by Leon). */
export function chapterStepText(s: ChapterStep, locale: Locale, projectName?: (id: string) => string, kindName?: (id: string, n: number) => string): string {
  const L = (l: L4) => say(l, locale);
  switch (s.t) {
    case 'learn':
      return s.area === 'reading'
        ? L({ en: 'Learn something new in a reading lesson.', fr: 'Apprends quelque chose de nouveau dans une leçon de lecture.', es: 'Aprende algo nuevo en una lección de lectura.', pt: 'Aprenda algo novo numa lição de leitura.' })
        : L({ en: 'Learn something new in a number lesson.', fr: 'Apprends quelque chose de nouveau dans une leçon de nombres.', es: 'Aprende algo nuevo en una lección de números.', pt: 'Aprenda algo novo numa lição de números.' });
    case 'help':
      return L({ en: 'Use it: help a friend in the world.', fr: 'Utilise-le : aide un ami dans le monde.', es: 'Úsalo: ayuda a un amigo en el mundo.', pt: 'Use: ajude um amigo no mundo.' });
    case 'build': {
      const n = projectName?.(s.template) ?? s.template;
      return L({ en: `Build it: ${n}.`, fr: `Construis : ${n}.`, es: `Construye: ${n}.`, pt: `Construa: ${n}.` });
    }
    case 'make': {
      const n = kindName?.(s.kind, s.count) ?? s.kind;
      return L({ en: `Make ${s.count} ${n}.`, fr: `Fabrique ${s.count} ${n}.`, es: `Fabrica ${s.count} ${n}.`, pt: `Faça ${s.count} ${n}.` });
    }
    case 'show':
      return L({ en: 'Put on a show on the stage.', fr: 'Joue un spectacle sur la scène.', es: 'Haz una función en el escenario.', pt: 'Apresente um show no palco.' });
    case 'book':
      return L({ en: 'Write the story in a book at the Library Tree.', fr: 'Écris l’histoire dans un livre à l’Arbre-Bibliothèque.', es: 'Escribe la historia en un libro en el Árbol Biblioteca.', pt: 'Escreva a história num livro na Árvore-Biblioteca.' });
  }
}
