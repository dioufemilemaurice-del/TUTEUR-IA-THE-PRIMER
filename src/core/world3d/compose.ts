import type { Locale } from '../types';
import { say, type L4 } from '../world/catalog';
import { footprint, objectDef, VILLAGE, type Resource } from './objects';
import { doorOf } from './sim';
import { canPlace, occupancy, type Project3D, type World3DState } from './state';
import { generator, WATER } from './terrain';

/**
 * Speak & Build in the 3D world (directive §21).
 *
 * Level 1: known ideas ("a zoo", "a castle", "a farm") expand to a set of
 * objects. Level 2: any combination of known objects, with numbers and a
 * place ("three houses and a fountain near the river") is composed into a
 * new project, laid out on free, flat land found in the child's own world,
 * checked with the same rule as a tap (`canPlace`). Level 3 (optional, a
 * consented, budgeted model behind the gateway) may later only choose among
 * these same primitives; it is not used here. Words that are not understood
 * are said so, never guessed into something else.
 */

type Rel = 'water' | 'house' | 'station' | 'forest' | 'farm' | 'market';

const WORDS: Record<string, string[]> = {
  house: ['maison', 'maisons', 'house', 'houses', 'casa', 'casas', 'home'],
  fence: ['barriere', 'barrieres', 'cloture', 'fence', 'fences', 'valla', 'vallas', 'cerca', 'cercas', 'enclos'],
  bench: ['banc', 'bancs', 'bench', 'benches', 'banco', 'bancos'],
  lamp: ['lampe', 'lampadaire', 'lampadaires', 'lamp', 'lamps', 'farola', 'farolas', 'poste', 'luz'],
  path: ['chemin', 'route', 'path', 'road', 'camino', 'caminho', 'estrada'],
  well: ['puits', 'well', 'pozo', 'poco'],
  field: ['champ', 'champs', 'ble', 'field', 'fields', 'wheat', 'campo', 'campos', 'trigo'],
  barn: ['grange', 'barn', 'granero', 'celeiro', 'hangar'],
  crate: ['caisse', 'caisses', 'crate', 'crates', 'caja', 'cajas', 'caixa', 'caixas'],
  windmill: ['moulin', 'windmill', 'molino', 'moinho'],
  station: ['gare', 'station', 'estacion', 'estacao'],
  market: ['marche', 'market', 'mercado', 'feira', 'boutique', 'shop', 'tienda', 'loja', 'magasin'],
  table: ['table', 'tables', 'mesa', 'mesas'],
  lighthouse: ['phare', 'lighthouse', 'faro', 'farol'],
  bridge: ['pont', 'bridge', 'puente', 'ponte'],
  fountain: ['fontaine', 'fountain', 'fuente', 'fonte', 'chafariz'],
  cow: ['vache', 'vaches', 'cow', 'cows', 'vaca', 'vacas'],
  sheep: ['mouton', 'moutons', 'sheep', 'oveja', 'ovejas', 'ovelha', 'ovelhas'],
  hen: ['poule', 'poules', 'hen', 'hens', 'chicken', 'chickens', 'gallina', 'gallinas', 'galinha', 'galinhas'],
  dino: ['dinosaure', 'dinosaures', 'dino', 'dinos', 'dinosaur', 'dinosaurs', 'dinosaurio', 'dinosaurios', 'dinossauro', 'dinossauros', 'trex'],
  swing: ['balancoire', 'swing', 'columpio', 'balanco'],
  tower: ['tour', 'tours', 'tower', 'towers', 'torre', 'torres'],
  rocket: ['fusee', 'rocket', 'cohete', 'foguete'],
  sign: ['panneau', 'sign', 'cartel', 'placa'],
  tree: ['arbre', 'arbres', 'tree', 'trees', 'arbol', 'arboles', 'arvore', 'arvores'],
  'apple-tree': ['pommier', 'pommiers', 'verger', 'orchard', 'manzano', 'macieira', 'pomar'],
  flower: ['fleur', 'fleurs', 'flower', 'flowers', 'flor', 'flores', 'jardin', 'garden', 'jardim'],
};

/** Level 1: ideas that stand for several objects. */
const IDEAS: { words: string[]; items: [string, number][]; near?: Rel; wagons?: number; title: L4 }[] = [
  { words: ['zoo', 'animaux', 'animals', 'animales', 'animais', 'parc'], items: [['fence', 8], ['cow', 1], ['sheep', 1], ['hen', 1], ['sign', 1]], title: { en: 'A little zoo', fr: 'Un petit zoo', es: 'Un pequeño zoo', pt: 'Um pequeno zoológico' } },
  { words: ['chateau', 'castle', 'castillo', 'castelo', 'princesse', 'chevalier', 'knight'], items: [['tower', 4], ['fence', 4], ['sign', 1]], title: { en: 'A castle', fr: 'Un château', es: 'Un castillo', pt: 'Um castelo' } },
  { words: ['ferme', 'farm', 'granja', 'fazenda'], items: [['field', 2], ['barn', 1], ['cow', 1], ['hen', 2]], near: 'farm', title: { en: 'A new farm', fr: 'Une nouvelle ferme', es: 'Una granja nueva', pt: 'Uma fazenda nova' } },
  { words: ['restaurant', 'cafe', 'restaurante', 'cafeteria', 'manger', 'eat', 'comer'], items: [['market', 1], ['table', 3], ['bench', 2]], title: { en: 'A restaurant', fr: 'Un restaurant', es: 'Un restaurante', pt: 'Um restaurante' } },
  { words: ['ville', 'village', 'town', 'city', 'ciudad', 'pueblo', 'cidade', 'vila'], items: [['house', 3], ['path', 4], ['lamp', 2], ['fountain', 1]], title: { en: 'A little town', fr: 'Une petite ville', es: 'Un pueblito', pt: 'Uma pequena cidade' } },
  { words: ['train', 'trains', 'tren', 'trem', 'locomotive', 'ferroviaire', 'railway', 'rails'], items: [['station', 1]], wagons: 1, title: { en: 'More train', fr: 'Plus de train', es: 'Más tren', pt: 'Mais trem' } },
  { words: ['espace', 'space', 'espacio', 'espaco', 'astronaute', 'astronaut'], items: [['rocket', 1], ['lamp', 2]], title: { en: 'A launch pad', fr: 'Une base de lancement', es: 'Una base de lanzamiento', pt: 'Uma base de lançamento' } },
];

const RELS: Record<Rel, string[]> = {
  water: ['riviere', 'river', 'rio', 'eau', 'water', 'agua', 'lac', 'lake', 'lago', 'mer', 'sea', 'mar', 'plage', 'beach', 'playa', 'praia'],
  house: ['maison', 'house', 'casa', 'chez'],
  station: ['gare', 'station', 'estacion', 'estacao'],
  forest: ['foret', 'forest', 'bosque', 'floresta', 'bois', 'woods'],
  farm: ['ferme', 'farm', 'granja', 'fazenda'],
  market: ['marche', 'market', 'mercado', 'feira'],
};
const NEAR = ['pres', 'pres de', 'a cote', 'cote', 'near', 'next', 'by', 'beside', 'cerca', 'junto', 'perto', 'ao lado', 'au bord', 'bord', 'along', 'le long'];

const NUMS: Record<string, number> = {
  un: 1, une: 1, one: 1, uno: 1, una: 1, um: 1, uma: 1, a: 1, an: 1,
  deux: 2, two: 2, dos: 2, dois: 2, duas: 2, trois: 3, three: 3, tres: 3, quatre: 4, four: 4, cuatro: 4, quatro: 4,
  cinq: 5, five: 5, cinco: 5, six: 6, seis: 6, sept: 7, seven: 7, siete: 7, sete: 7, huit: 8, eight: 8, ocho: 8, oito: 8,
  neuf: 9, nine: 9, nueve: 9, nove: 9, dix: 10, ten: 10, diez: 10, dez: 10, plusieurs: 3, several: 3, beaucoup: 5, lots: 5, many: 5, muchos: 5, muitos: 5,
};

export interface Plan {
  title: L4 | null;
  items: { def: string; n: number }[];
  near?: Rel;
  wagons: number;
  /** Words that looked like requests but are not known (said honestly). */
  understood: boolean;
}

const MAX_PER_ITEM = 10;

/** Lowercase, accents removed; letters and digits kept ("2 cows"). */
const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ');

/** Understands an idea into a plan of known objects (levels 1 and 2). */
export function understand3d(text: string): Plan {
  const toks = normalize(text).split(/\s+/).filter(Boolean);
  const items = new Map<string, number>();
  let title: L4 | null = null;
  let wagons = 0;
  let near: Rel | undefined;
  // Place words after "near": they say where, not what to build.
  const nearAt = toks.findIndex((t, i) => NEAR.includes(t) || NEAR.includes(`${t} ${toks[i + 1] ?? ''}`));
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]!;
    if (nearAt >= 0 && i > nearAt) {
      for (const [rel, ws] of Object.entries(RELS) as [Rel, string[]][]) if (ws.includes(t)) near ??= rel;
      continue;
    }
    const idea = IDEAS.find((d) => d.words.includes(t));
    if (idea) {
      title ??= idea.title;
      for (const [def, n] of idea.items) items.set(def, Math.max(items.get(def) ?? 0, n));
      wagons = Math.max(wagons, idea.wagons ?? 0);
      if (idea.near) near ??= idea.near;
      continue;
    }
    for (const [def, ws] of Object.entries(WORDS)) {
      if (!ws.includes(t)) continue;
      const prev = toks[i - 1] ?? '';
      const prev2 = toks[i - 2] ?? '';
      const n = /^\d+$/.test(prev) ? Number(prev) : NUMS[prev] ?? (/^\d+$/.test(prev2) ? Number(prev2) : NUMS[prev2]) ?? 1;
      items.set(def, Math.min(MAX_PER_ITEM, Math.max(items.get(def) ?? 0, n)));
    }
  }
  return { title, items: [...items].map(([def, n]) => ({ def, n })), near, wagons, understood: items.size > 0 || wagons > 0 };
}

function anchor(w: World3DState, rel: Rel | undefined): { x: number; z: number } {
  const lm = (id: string) => doorOf(VILLAGE.find((l) => l.id === id)!);
  if (!rel) return { x: w.focus.x, z: w.focus.z };
  if (rel === 'house') return lm('home');
  if (rel === 'station') return lm('station');
  if (rel === 'farm') return lm('farm-barn');
  if (rel === 'market') return lm('market');
  const g = generator(w.seed, w.gen);
  // Nearest tile of water or forest, spiralling out from the village.
  for (let r = 16; r < 160; r += 2)
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      const x = Math.round(Math.cos(a) * r);
      const z = Math.round(Math.sin(a) * r);
      if (rel === 'water' ? g.height(x, z) < WATER : g.biome(x, z) === 'forest') return { x, z };
    }
  return { x: w.focus.x, z: w.focus.z };
}

/**
 * Lays a plan out in the world: each object on the nearest free, flat spot
 * around the anchor (fences go round in a ring). Returns null if nothing at
 * all can be placed.
 */
export function composeProject(w: World3DState, plan: Plan, locale: Locale, now: Date): Project3D | null {
  if (!plan.understood) return null;
  const a = anchor(w, plan.near);
  const occ = occupancy(w);
  const items: Project3D['items'] = [];
  const reserve = (def: string, x: number, z: number, rot: number) => {
    const [wd, dp] = footprint(objectDef(def)!, rot);
    for (let j = 0; j < dp; j++) for (let i = 0; i < wd; i++) occ.set(`${x + i},${z + j}`, 'plan');
    items.push({ def, x, z, rot });
  };
  const spot = (def: string, cx: number, cz: number, rot = 0): { x: number; z: number } | null => {
    for (let r = 0; r < 18; r++)
      for (let dz = -r; dz <= r; dz++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const x = Math.round(cx) + dx;
          const z = Math.round(cz) + dz;
          if (!canPlace(w, def, x, z, rot, occ)) return { x, z };
        }
    return null;
  };
  // Big things first, then the small ones around them; fences in a ring around the centre.
  const order = [...plan.items].filter((i) => objectDef(i.def)?.placeable).sort((x, y) => objectDef(y.def)!.size[0] * objectDef(y.def)!.size[1] - objectDef(x.def)!.size[0] * objectDef(x.def)!.size[1]);
  const centre = spot('house', a.x + 2, a.z + 2) ?? a;
  for (const it of order) {
    for (let k = 0; k < it.n; k++) {
      let target = centre;
      if (it.def === 'fence') {
        const ang = (k / it.n) * Math.PI * 2;
        target = { x: centre.x + 1 + Math.cos(ang) * 3.2, z: centre.z + 1 + Math.sin(ang) * 3.2 };
      }
      const s = spot(it.def, target.x, target.z);
      if (s) reserve(it.def, s.x, s.z, 0);
    }
  }
  if (!items.length && !plan.wagons) return null;
  const title = plan.title ? say(plan.title, locale) : items.length ? [...new Set(items.map((i) => say(objectDef(i.def)!.name, locale)))].slice(0, 3).join(', ') : say({ en: 'More train', fr: 'Plus de train', es: 'Más tren', pt: 'Mais trem' }, locale);
  return { id: `pj${now.getTime().toString(36)}`, title, startedAt: now.toISOString(), items, source: plan.title ? 'template' : 'composed' };
}

/** Everything the project still needs from the bag (for "we need 3 more wood"). */
export function projectNeeds(w: World3DState, p: Project3D): Partial<Record<Resource, number>> {
  const total: Partial<Record<Resource, number>> = {};
  for (const it of p.items) {
    if (it.placedId) continue;
    for (const [k, n] of Object.entries(objectDef(it.def)?.needs ?? {}) as [Resource, number][]) total[k] = (total[k] ?? 0) + n;
  }
  const short: Partial<Record<Resource, number>> = {};
  for (const [k, n] of Object.entries(total) as [Resource, number][]) if (w.bag[k] < n) short[k] = n - w.bag[k];
  return short;
}

export const projectDone3d = (p: Project3D) => p.items.every((i) => !!i.placedId);

/** Ties a placement to the project item at the same spot. */
export function markBuilt(w: World3DState, placedId: string): World3DState {
  const pl = w.placed.find((p) => p.id === placedId);
  if (!pl) return w;
  let used = false;
  const projects = w.projects.map((pr) => ({
    ...pr,
    items: pr.items.map((it) => {
      if (used || it.placedId || it.def !== pl.def || it.x !== pl.x || it.z !== pl.z) return it;
      used = true;
      return { ...it, placedId };
    }),
  }));
  return { ...w, projects };
}
