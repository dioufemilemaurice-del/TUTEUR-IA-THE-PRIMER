import type { Locale } from '../types';

/**
 * Living World catalogue (docs/WORLD_ENGINE.md, D-073).
 *
 * Every object in the child's world is an instance of one of these kinds.
 * A kind is data, not code: traits say what can be done with it (a 'fruit'
 * can be picked, counted, carried, cooked), so new objects plug into the
 * existing actions without new engine code. Names are original and given in
 * the four learning languages.
 */

export type L4 = { en: string; fr: string; es: string; pt: string };
export const say = (l: L4, locale: Locale) => l[locale.slice(0, 2) as keyof L4] ?? l.en;

export type ZoneId = 'garden' | 'workshop' | 'library' | 'harbour';
export const ZONES: { id: ZoneId; slots: number; name: L4 }[] = [
  { id: 'garden', slots: 12, name: { en: 'My garden', fr: 'Mon jardin', es: 'Mi jardín', pt: 'Meu jardim' } },
  { id: 'workshop', slots: 12, name: { en: 'The workshop', fr: 'L’atelier', es: 'El taller', pt: 'A oficina' } },
  { id: 'library', slots: 12, name: { en: 'The Library Tree', fr: 'L’arbre-bibliothèque', es: 'El árbol biblioteca', pt: 'A árvore-biblioteca' } },
  { id: 'harbour', slots: 12, name: { en: 'The harbour', fr: 'Le port', es: 'El puerto', pt: 'O porto' } },
];
export const zoneExists = (z: string): z is ZoneId => ZONES.some((x) => x.id === z);

/** What a kind can take part in. Actions check traits, never kind ids. */
export type Trait =
  | 'seed' // can be planted in soil
  | 'plant' // grows through stages, never dies
  | 'producer' // a grown plant that gives `produces` when harvested
  | 'carriable' // can go in the basket, a container or a vehicle
  | 'countable' // used by counting missions
  | 'container' // holds carriable things up to `capacity`
  | 'vehicle' // moves its contents between zones along `routes`
  | 'sign' // carries a short label the child writes from known words
  | 'book' // a book the child made; can be shelved and read
  | 'shelf' // holds books
  | 'buildable' // made at the workshop from a recipe
  | 'decor' // placed to make a place one's own
  | 'ingredient' // can be used in a recipe
  | 'creature' // a toy/figure used by themed projects (never needs care)
  | 'fixed'; // cannot be picked up (a tree, the workbench)

export type Theme = 'nature' | 'dinosaurs' | 'castles' | 'space' | 'sea' | 'vehicles';
export const THEMES: Theme[] = ['nature', 'dinosaurs', 'castles', 'space', 'sea', 'vehicles'];

export interface KindDef {
  id: string;
  name: L4;
  /** Plural, for missions ("4 apples"). */
  plural: L4;
  traits: Trait[];
  /** Sprite id drawn by ui/world/sprites.tsx. */
  sprite: string;
  zones?: ZoneId[];
  capacity?: number;
  /** Plants: number of growth stages (last stage = grown). */
  stages?: number;
  /** Seeds: the plant they become. Plants: what a harvest gives, and how many. */
  becomes?: string;
  produces?: { kind: string; count: number };
  routes?: ZoneId[];
  theme?: Theme;
}

const K = (id: string, en: string, fr: string, es: string, pt: string, pl: [string, string, string, string], traits: Trait[], sprite: string, more: Partial<KindDef> = {}): KindDef => ({
  id,
  name: { en, fr, es, pt },
  plural: { en: pl[0], fr: pl[1], es: pl[2], pt: pl[3] },
  traits,
  sprite,
  ...more,
});

export const KINDS: KindDef[] = [
  // Garden
  K('apple-seed', 'apple pip', 'pépin de pomme', 'semilla de manzana', 'semente de maçã', ['apple pips', 'pépins de pomme', 'semillas de manzana', 'sementes de maçã'], ['seed', 'carriable'], 'seed', { becomes: 'apple-tree' }),
  K('apple-tree', 'apple tree', 'pommier', 'manzano', 'macieira', ['apple trees', 'pommiers', 'manzanos', 'macieiras'], ['plant', 'producer', 'fixed'], 'apple-tree', { stages: 4, produces: { kind: 'apple', count: 5 }, zones: ['garden'] }),
  K('apple', 'apple', 'pomme', 'manzana', 'maçã', ['apples', 'pommes', 'manzanas', 'maçãs'], ['carriable', 'countable', 'ingredient'], 'apple'),
  K('flower-seed', 'flower seed', 'graine de fleur', 'semilla de flor', 'semente de flor', ['flower seeds', 'graines de fleur', 'semillas de flor', 'sementes de flor'], ['seed', 'carriable'], 'seed', { becomes: 'flower-plant' }),
  K('flower-plant', 'flower', 'fleur', 'flor', 'flor', ['flowers', 'fleurs', 'flores', 'flores'], ['plant', 'producer', 'fixed', 'decor'], 'flower-plant', { stages: 3, produces: { kind: 'flower', count: 3 }, zones: ['garden'] }),
  K('flower', 'picked flower', 'fleur cueillie', 'flor cortada', 'flor colhida', ['picked flowers', 'fleurs cueillies', 'flores cortadas', 'flores colhidas'], ['carriable', 'countable', 'decor', 'ingredient'], 'flower'),
  K('carrot-seed', 'carrot seed', 'graine de carotte', 'semilla de zanahoria', 'semente de cenoura', ['carrot seeds', 'graines de carotte', 'semillas de zanahoria', 'sementes de cenoura'], ['seed', 'carriable'], 'seed', { becomes: 'carrot-plant' }),
  K('carrot-plant', 'carrot patch', 'rang de carottes', 'huerto de zanahorias', 'canteiro de cenouras', ['carrot patches', 'rangs de carottes', 'huertos de zanahorias', 'canteiros de cenouras'], ['plant', 'producer', 'fixed'], 'carrot-plant', { stages: 3, produces: { kind: 'carrot', count: 4 }, zones: ['garden'] }),
  K('carrot', 'carrot', 'carotte', 'zanahoria', 'cenoura', ['carrots', 'carottes', 'zanahorias', 'cenouras'], ['carriable', 'countable', 'ingredient'], 'carrot'),
  K('basket', 'basket', 'panier', 'cesta', 'cesta', ['baskets', 'paniers', 'cestas', 'cestas'], ['container', 'carriable'], 'basket', { capacity: 10 }),
  K('sign', 'sign', 'panneau', 'letrero', 'placa', ['signs', 'panneaux', 'letreros', 'placas'], ['sign', 'carriable', 'decor'], 'sign'),
  // Workshop
  K('wood', 'plank', 'planche', 'tabla', 'tábua', ['planks', 'planches', 'tablas', 'tábuas'], ['carriable', 'countable', 'ingredient'], 'wood'),
  K('workbench', 'workbench', 'établi', 'banco de trabajo', 'bancada', ['workbenches', 'établis', 'bancos de trabajo', 'bancadas'], ['fixed'], 'workbench', { zones: ['workshop'] }),
  K('wood-pile', 'wood pile', 'tas de bois', 'montón de madera', 'pilha de madeira', ['wood piles', 'tas de bois', 'montones de madera', 'pilhas de madeira'], ['fixed', 'producer'], 'wood-pile', { produces: { kind: 'wood', count: 6 }, zones: ['workshop'] }),
  K('bench', 'bench', 'banc', 'banco', 'banco', ['benches', 'bancs', 'bancos', 'bancos'], ['buildable', 'carriable', 'decor'], 'bench'),
  K('fence', 'fence', 'barrière', 'valla', 'cerca', ['fences', 'barrières', 'vallas', 'cercas'], ['buildable', 'carriable', 'decor', 'countable'], 'fence'),
  K('birdhouse', 'birdhouse', 'nichoir', 'casita de pájaros', 'casinha de passarinho', ['birdhouses', 'nichoirs', 'casitas de pájaros', 'casinhas de passarinho'], ['buildable', 'carriable', 'decor'], 'birdhouse'),
  K('jam', 'jar of jam', 'pot de confiture', 'tarro de mermelada', 'pote de geleia', ['jars of jam', 'pots de confiture', 'tarros de mermelada', 'potes de geleia'], ['buildable', 'carriable', 'countable'], 'jam'),
  K('bouquet', 'bouquet', 'bouquet', 'ramo', 'buquê', ['bouquets', 'bouquets', 'ramos', 'buquês'], ['buildable', 'carriable', 'decor'], 'bouquet'),
  K('cart', 'cart', 'charrette', 'carreta', 'carrinho', ['carts', 'charrettes', 'carretas', 'carrinhos'], ['buildable', 'container', 'vehicle'], 'cart', { capacity: 20, routes: ['garden', 'workshop', 'library', 'harbour'] }),
  // Library
  K('shelf', 'bookshelf', 'étagère', 'estantería', 'estante', ['bookshelves', 'étagères', 'estanterías', 'estantes'], ['shelf', 'fixed', 'container'], 'shelf', { capacity: 12, zones: ['library'] }),
  K('book', 'book', 'livre', 'libro', 'livro', ['books', 'livres', 'libros', 'livros'], ['book', 'carriable'], 'book'),
  // Harbour
  K('boat', 'boat', 'bateau', 'barco', 'barco', ['boats', 'bateaux', 'barcos', 'barcos'], ['container', 'vehicle', 'fixed'], 'boat', { capacity: 12, routes: ['harbour'], zones: ['harbour'] }),
  K('crate', 'crate', 'caisse', 'caja', 'caixote', ['crates', 'caisses', 'cajas', 'caixotes'], ['buildable', 'container', 'carriable'], 'crate', { capacity: 6 }),
  // Themed figures (toys the child builds with; never need care, never die)
  K('dino', 'dinosaur', 'dinosaure', 'dinosaurio', 'dinossauro', ['dinosaurs', 'dinosaures', 'dinosaurios', 'dinossauros'], ['creature', 'carriable', 'countable', 'decor'], 'dino', { theme: 'dinosaurs' }),
  K('dino-egg', 'dinosaur egg', 'œuf de dinosaure', 'huevo de dinosaurio', 'ovo de dinossauro', ['dinosaur eggs', 'œufs de dinosaure', 'huevos de dinosaurio', 'ovos de dinossauro'], ['carriable', 'countable'], 'dino-egg', { theme: 'dinosaurs' }),
  K('tower', 'tower', 'tour', 'torre', 'torre', ['towers', 'tours', 'torres', 'torres'], ['buildable', 'carriable', 'countable', 'decor'], 'tower', { theme: 'castles' }),
  K('flag', 'flag', 'drapeau', 'bandera', 'bandeira', ['flags', 'drapeaux', 'banderas', 'bandeiras'], ['buildable', 'carriable', 'countable', 'decor'], 'flag', { theme: 'castles' }),
  K('rocket-part', 'rocket part', 'morceau de fusée', 'pieza de cohete', 'peça de foguete', ['rocket parts', 'morceaux de fusée', 'piezas de cohete', 'peças de foguete'], ['buildable', 'carriable', 'countable'], 'rocket-part', { theme: 'space' }),
  K('rocket', 'rocket', 'fusée', 'cohete', 'foguete', ['rockets', 'fusées', 'cohetes', 'foguetes'], ['carriable', 'decor'], 'rocket', { theme: 'space' }),
  K('star', 'star stone', 'pierre-étoile', 'piedra estrella', 'pedra-estrela', ['star stones', 'pierres-étoiles', 'piedras estrella', 'pedras-estrela'], ['carriable', 'countable', 'ingredient'], 'star', { theme: 'space' }),
  K('shell', 'shell', 'coquillage', 'concha', 'concha', ['shells', 'coquillages', 'conchas', 'conchas'], ['carriable', 'countable', 'decor', 'ingredient'], 'shell', { theme: 'sea' }),
  K('fish-toy', 'wooden fish', 'poisson en bois', 'pez de madera', 'peixe de madeira', ['wooden fish', 'poissons en bois', 'peces de madera', 'peixes de madeira'], ['buildable', 'carriable', 'countable', 'decor'], 'fish-toy', { theme: 'sea' }),
  K('wheel', 'wheel', 'roue', 'rueda', 'roda', ['wheels', 'roues', 'ruedas', 'rodas'], ['buildable', 'carriable', 'countable', 'ingredient'], 'wheel', { theme: 'vehicles' }),
];

const BY_ID = new Map(KINDS.map((k) => [k.id, k]));
export const kind = (id: string): KindDef => {
  const k = BY_ID.get(id);
  if (!k) throw new Error(`unknown kind ${id}`);
  return k;
};
export const hasKind = (id: string) => BY_ID.has(id);
export const is = (kindId: string, t: Trait) => BY_ID.get(kindId)?.traits.includes(t) ?? false;

/** Workshop recipes: ingredients in the basket → a new object. Deterministic. */
export interface Recipe {
  id: string;
  makes: string;
  needs: { kind: string; count: number }[];
}
export const RECIPES: Recipe[] = [
  { id: 'bench', makes: 'bench', needs: [{ kind: 'wood', count: 3 }] },
  { id: 'fence', makes: 'fence', needs: [{ kind: 'wood', count: 2 }] },
  { id: 'birdhouse', makes: 'birdhouse', needs: [{ kind: 'wood', count: 4 }] },
  { id: 'cart', makes: 'cart', needs: [{ kind: 'wood', count: 4 }, { kind: 'wheel', count: 2 }] },
  { id: 'wheel', makes: 'wheel', needs: [{ kind: 'wood', count: 1 }] },
  { id: 'crate', makes: 'crate', needs: [{ kind: 'wood', count: 2 }] },
  { id: 'jam', makes: 'jam', needs: [{ kind: 'apple', count: 3 }] },
  { id: 'bouquet', makes: 'bouquet', needs: [{ kind: 'flower', count: 3 }] },
  { id: 'tower', makes: 'tower', needs: [{ kind: 'wood', count: 2 }] },
  { id: 'flag', makes: 'flag', needs: [{ kind: 'wood', count: 1 }] },
  { id: 'rocket-part', makes: 'rocket-part', needs: [{ kind: 'wood', count: 1 }] },
  { id: 'rocket', makes: 'rocket', needs: [{ kind: 'rocket-part', count: 3 }, { kind: 'star', count: 1 }] },
  { id: 'fish-toy', makes: 'fish-toy', needs: [{ kind: 'wood', count: 1 }] },
];
export const recipe = (id: string) => RECIPES.find((r) => r.id === id);

/** Free supplies: the seed box, the toy chest and the beach always give more (no scarcity). */
export const SUPPLIES: { kind: string; zone: ZoneId }[] = [
  { kind: 'apple-seed', zone: 'garden' },
  { kind: 'flower-seed', zone: 'garden' },
  { kind: 'carrot-seed', zone: 'garden' },
  { kind: 'basket', zone: 'garden' },
  { kind: 'sign', zone: 'garden' },
  { kind: 'dino', zone: 'garden' },
  { kind: 'dino-egg', zone: 'garden' },
  { kind: 'star', zone: 'workshop' },
  { kind: 'shell', zone: 'harbour' },
];
