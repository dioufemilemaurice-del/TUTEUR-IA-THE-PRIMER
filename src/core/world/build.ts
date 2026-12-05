import type { LearnerMemory } from '../memory/schema';
import type { Locale } from '../types';
import { is, kind, recipe, say, type L4, type Theme, type ZoneId } from './catalog';
import { inside, onGround, type ProjectState, type WorldState } from './engine';
import { capabilities } from './knowledge';
import { interestsOf } from './themes';

/**
 * Speak & Build — « J'ai une idée ! » (docs/SPEAK_AND_BUILD.md, D-077).
 *
 * The child says or taps an idea; Leon matches it to a project template it
 * really knows how to build, sizes it to the child (counts up to what the
 * child can count), and the project is then made with the ordinary world
 * actions. Progress is read from the world itself, so anything the child
 * places counts. Everything runs on the device. When an idea matches no
 * template, Leon says so and offers real alternatives: it never pretends.
 */

export type StepSpec =
  | { t: 'have'; kind: string; count: number }
  | { t: 'inside'; holder: string; kind: string; count: number }
  | { t: 'sign' }
  | { t: 'book' };

export interface ProjectTemplate {
  id: string;
  theme: Theme;
  zone: ZoneId;
  name: L4;
  /** Steps; `count: 0` means "N", the child-sized number. */
  steps: StepSpec[];
  /** Largest N for this template. */
  maxN: number;
  keywords: string[];
  sprite: string;
}

export const TEMPLATES: ProjectTemplate[] = [
  { id: 'dino-park', theme: 'dinosaurs', zone: 'garden', sprite: 'dino', maxN: 4, name: { en: 'A dinosaur park', fr: 'Un parc à dinosaures', es: 'Un parque de dinosaurios', pt: 'Um parque de dinossauros' }, steps: [{ t: 'have', kind: 'fence', count: 0 }, { t: 'have', kind: 'dino', count: 0 }, { t: 'have', kind: 'bench', count: 1 }, { t: 'sign' }], keywords: ['dino', 'dinosaur', 'dinosaure', 'dinosaurio', 'dinossauro', 'rex', 'trex', 'diplodocus', 'jurassique', 'jurassic'] },
  { id: 'castle', theme: 'castles', zone: 'garden', sprite: 'tower', maxN: 4, name: { en: 'A castle', fr: 'Un château', es: 'Un castillo', pt: 'Um castelo' }, steps: [{ t: 'have', kind: 'tower', count: 0 }, { t: 'have', kind: 'flag', count: 2 }, { t: 'have', kind: 'fence', count: 2 }, { t: 'sign' }], keywords: ['chateau', 'castle', 'castillo', 'castelo', 'princesse', 'princess', 'princesa', 'prince', 'principe', 'roi', 'king', 'rey', 'rei', 'reine', 'queen', 'reina', 'rainha', 'chevalier', 'knight', 'caballero', 'cavaleiro', 'fort', 'fortress', 'forteresse', 'dragon', 'dragao'] },
  { id: 'rocket', theme: 'space', zone: 'workshop', sprite: 'rocket', maxN: 1, name: { en: 'A rocket', fr: 'Une fusée', es: 'Un cohete', pt: 'Um foguete' }, steps: [{ t: 'have', kind: 'rocket', count: 1 }, { t: 'have', kind: 'star', count: 0 }, { t: 'sign' }], keywords: ['fusee', 'rocket', 'cohete', 'foguete', 'espace', 'space', 'espacio', 'espaco', 'planete', 'planet', 'planeta', 'astronaute', 'astronaut', 'astronauta', 'lune', 'moon', 'luna', 'lua', 'etoile', 'star', 'estrella', 'estrela', 'mars', 'marte'] },
  { id: 'flower-garden', theme: 'nature', zone: 'garden', sprite: 'flower-plant', maxN: 5, name: { en: 'A flower garden', fr: 'Un jardin de fleurs', es: 'Un jardín de flores', pt: 'Um jardim de flores' }, steps: [{ t: 'have', kind: 'flower-plant', count: 0 }, { t: 'have', kind: 'bench', count: 1 }, { t: 'sign' }], keywords: ['fleur', 'flower', 'flor', 'jardin', 'garden', 'jardim', 'jardinage', 'rose', 'rosa', 'tulipe', 'tulip', 'papillon', 'butterfly', 'mariposa', 'borboleta'] },
  { id: 'orchard', theme: 'nature', zone: 'garden', sprite: 'apple-tree', maxN: 3, name: { en: 'An orchard with a birdhouse', fr: 'Un verger avec un nichoir', es: 'Un huerto con una casita de pájaros', pt: 'Um pomar com uma casinha de passarinho' }, steps: [{ t: 'have', kind: 'apple-tree', count: 0 }, { t: 'have', kind: 'birdhouse', count: 1 }], keywords: ['pomme', 'apple', 'manzana', 'maca', 'arbre', 'tree', 'arbol', 'arvore', 'verger', 'orchard', 'huerto', 'pomar', 'oiseau', 'bird', 'pajaro', 'passaro', 'foret', 'forest', 'bosque', 'floresta'] },
  { id: 'sea-trip', theme: 'sea', zone: 'harbour', sprite: 'boat', maxN: 6, name: { en: 'A boat trip', fr: 'Un voyage en bateau', es: 'Un viaje en barco', pt: 'Uma viagem de barco' }, steps: [{ t: 'inside', holder: 'boat', kind: 'shell', count: 0 }, { t: 'have', kind: 'fish-toy', count: 2 }, { t: 'sign' }], keywords: ['bateau', 'boat', 'barco', 'mer', 'sea', 'mar', 'ocean', 'oceano', 'plage', 'beach', 'playa', 'praia', 'coquillage', 'shell', 'concha', 'poisson', 'fish', 'pez', 'peixe', 'pirate', 'pirata', 'ile', 'island', 'isla', 'ilha', 'port', 'harbour', 'harbor', 'puerto', 'porto'] },
  { id: 'jam-shop', theme: 'nature', zone: 'garden', sprite: 'jam', maxN: 3, name: { en: 'A jam shop', fr: 'Une boutique de confitures', es: 'Una tienda de mermeladas', pt: 'Uma loja de geleias' }, steps: [{ t: 'have', kind: 'jam', count: 0 }, { t: 'have', kind: 'bench', count: 1 }, { t: 'sign' }], keywords: ['confiture', 'jam', 'mermelada', 'geleia', 'boutique', 'shop', 'store', 'tienda', 'loja', 'magasin', 'marchand', 'gateau', 'cake', 'pastel', 'bolo', 'cuisine', 'cook', 'cocina', 'cozinha', 'recette', 'recipe', 'receta', 'receita'] },
  { id: 'vehicle-yard', theme: 'vehicles', zone: 'workshop', sprite: 'cart', maxN: 3, name: { en: 'A cart and its wheels', fr: 'Une charrette et ses roues', es: 'Una carreta y sus ruedas', pt: 'Um carrinho e suas rodas' }, steps: [{ t: 'have', kind: 'cart', count: 1 }, { t: 'have', kind: 'crate', count: 0 }], keywords: ['voiture', 'car', 'coche', 'carro', 'camion', 'truck', 'caminhao', 'charrette', 'cart', 'carreta', 'roue', 'wheel', 'rueda', 'roda', 'train', 'tren', 'trem', 'velo', 'bike', 'bici', 'bicicleta', 'tracteur', 'tractor', 'trator'] },
  { id: 'story-book', theme: 'nature', zone: 'library', sprite: 'book', maxN: 1, name: { en: 'A book about my world', fr: 'Un livre sur mon monde', es: 'Un libro sobre mi mundo', pt: 'Um livro sobre o meu mundo' }, steps: [{ t: 'book' }], keywords: ['histoire', 'story', 'cuento', 'historia', 'livre', 'book', 'libro', 'livro', 'conte', 'raconter', 'tell', 'contar', 'ecrire', 'write', 'escribir', 'escrever'] },
];
export const template = (id: string) => TEMPLATES.find((t) => t.id === id);

/** Lowercase, accents removed, letters only. */
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z\s-]/g, ' ')
    .replace(/-/g, '');

export interface IdeaMatch {
  template: ProjectTemplate;
  score: number;
}

/** Matches an idea to known templates, best first. Empty when nothing really matches. */
export function understandIdea(text: string): IdeaMatch[] {
  const tokens = normalize(text).split(/\s+/).filter((t) => t.length >= 2);
  const hits = TEMPLATES.map((t) => {
    let score = 0;
    for (const tok of tokens) {
      for (const k of t.keywords) {
        // Plurals and small variations: "dinosaurs", "fleurs", "castillos".
        if (tok === k || (k.length >= 4 && tok.startsWith(k) && tok.length - k.length <= 2)) score += 1;
      }
    }
    return { template: t, score };
  }).filter((x) => x.score > 0);
  return hits.sort((a, b) => b.score - a.score);
}

/** Ideas to offer: the child's interests first, then a mix. Always real templates. */
export function suggestIdeas(m: LearnerMemory, n = 3): ProjectTemplate[] {
  const liked = interestsOf(m);
  const ranked = [...TEMPLATES].sort((a, b) => {
    const ia = liked.indexOf(a.theme);
    const ib = liked.indexOf(b.theme);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return ranked.slice(0, n);
}

/** N, sized to the child: never more than they can count, never more than the template allows. */
export function childN(m: LearnerMemory, t: ProjectTemplate): number {
  const c = capabilities(m);
  return Math.max(1, Math.min(t.maxN, c.countUpTo <= 5 ? 3 : 5));
}

const groundCount = (w: WorldState, zone: ZoneId, k: string) => onGround(w, zone).filter((e) => e.kind === k).length;
const insideCount = (w: WorldState, zone: ZoneId, holder: string, k: string) =>
  onGround(w, zone)
    .filter((e) => e.kind === holder)
    .reduce((s, h) => s + inside(w, h.id).filter((e) => e.kind === k).length, 0);
const labelledSigns = (w: WorldState, zone: ZoneId) => onGround(w, zone).filter((e) => is(e.kind, 'sign') && !!e.label).length;

export function startProject(m: LearnerMemory, w: WorldState, templateId: string, now: Date): { world: WorldState; project: ProjectState } | null {
  const t = template(templateId);
  if (!t) return null;
  const open = (w.projects ?? []).find((p) => p.template === templateId && !p.doneAt);
  if (open) return { world: w, project: open };
  const n = childN(m, t);
  const baseline: Record<string, number> = { 'sign:labelled': labelledSigns(w, t.zone) };
  const counts: Record<string, number> = {};
  t.steps.forEach((s, i) => {
    if (s.t === 'have') {
      baseline[s.kind] = groundCount(w, t.zone, s.kind);
      counts[i] = s.count || n;
    } else if (s.t === 'inside') {
      baseline[`${s.holder}>${s.kind}`] = insideCount(w, t.zone, s.holder, s.kind);
      counts[i] = s.count || n;
    }
  });
  const project: ProjectState = { id: `p${now.getTime().toString(36)}`, template: t.id, zone: t.zone, baseline, counts, startedAt: now.toISOString() };
  // At most 3 projects open at once, so the child isn't juggling; the oldest unfinished one is kept, not deleted.
  const projects = [...(w.projects ?? []), project];
  return { world: { ...w, projects }, project };
}

export interface StepState {
  spec: StepSpec;
  have: number;
  need: number;
  done: boolean;
}

export function projectSteps(w: WorldState, p: ProjectState): StepState[] {
  const t = template(p.template);
  if (!t) return [];
  return t.steps.map((s, i) => {
    if (s.t === 'have') {
      const need = p.counts[i] ?? s.count;
      const have = Math.max(0, groundCount(w, p.zone, s.kind) - (p.baseline[s.kind] ?? 0));
      return { spec: s, have: Math.min(have, need), need, done: have >= need };
    }
    if (s.t === 'inside') {
      const need = p.counts[i] ?? s.count;
      const have = Math.max(0, insideCount(w, p.zone, s.holder, s.kind) - (p.baseline[`${s.holder}>${s.kind}`] ?? 0));
      return { spec: s, have: Math.min(have, need), need, done: have >= need };
    }
    if (s.t === 'sign') {
      const have = labelledSigns(w, p.zone) > (p.baseline['sign:labelled'] ?? 0) ? 1 : 0;
      return { spec: s, have, need: 1, done: have === 1 };
    }
    return { spec: s, have: p.storyId ? 1 : 0, need: 1, done: !!p.storyId };
  });
}

export const projectDone = (w: WorldState, p: ProjectState) => projectSteps(w, p).every((s) => s.done);

/** Marks finished projects; returns the ids that just finished. */
export function settleProjects(w: WorldState, now: Date): { world: WorldState; finished: string[] } {
  const finished: string[] = [];
  const projects = (w.projects ?? []).map((p) => {
    if (p.doneAt || !projectDone(w, p)) return p;
    finished.push(p.id);
    return { ...p, doneAt: now.toISOString() };
  });
  return { world: finished.length ? { ...w, projects } : w, finished };
}

/** A short, concrete instruction for one step, mentioning where things come from. */
export function stepText(s: StepState, locale: Locale): string {
  const L = (en: string, fr: string, es: string, pt: string) => say({ en, fr, es, pt }, locale);
  const spec = s.spec;
  if (spec.t === 'sign') return L('Write a sign with a word you can read.', 'Écris un panneau avec un mot que tu sais lire.', 'Escribe un letrero con una palabra que sepas leer.', 'Escreva uma placa com uma palavra que você sabe ler.');
  if (spec.t === 'book') return L('Make a book about your world.', 'Fabrique un livre sur ton monde.', 'Haz un libro sobre tu mundo.', 'Faça um livro sobre o seu mundo.');
  const k = kind(spec.kind);
  const name = say(s.need === 1 ? k.name : k.plural, locale);
  const r = recipe(spec.kind);
  const parts = r ? r.needs.map((x) => `${x.count} ${say(x.count === 1 ? kind(x.kind).name : kind(x.kind).plural, locale)}`).join(' + ') : '';
  const how = r ? L(` (make at the workshop: ${parts})`, ` (à l’atelier : ${parts})`, ` (en el taller: ${parts})`, ` (na oficina: ${parts})`) : '';
  if (spec.t === 'inside') {
    const h = say(kind(spec.holder).name, locale);
    return L(`Put ${s.need} ${name} in the ${h}.`, `Mets ${s.need} ${name} dans le ${h}.`, `Pon ${s.need} ${name} en el ${h}.`, `Coloque ${s.need} ${name} no ${h}.`);
  }
  return L(`Place ${s.need} ${name}${how}.`, `Pose ${s.need} ${name}${how}.`, `Pon ${s.need} ${name}${how}.`, `Coloque ${s.need} ${name}${how}.`);
}

/** Leon's honest answer when an idea matches nothing he can build. */
export function notYetLine(locale: Locale): string {
  return say(
    {
      en: 'I don’t know how to build that yet. Here are things we can build together:',
      fr: 'Je ne sais pas encore construire ça. Voici ce qu’on peut construire ensemble :',
      es: 'Todavía no sé construir eso. Esto es lo que podemos construir juntos:',
      pt: 'Ainda não sei construir isso. Veja o que podemos construir juntos:',
    },
    locale,
  );
}
