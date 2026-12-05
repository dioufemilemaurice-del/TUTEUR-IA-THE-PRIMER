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

export type ZoneId = 'garden' | 'workshop' | 'library' | 'harbour' | 'house' | 'village' | 'forest' | 'stage' | 'beach';
/**
 * The island's territories (directive §10). They share one engine, one
 * basket and the same objects: what grows in the garden is baked in the
 * village, carried by cart, sailed to the beach, shown on the stage.
 */
export const ZONES: { id: ZoneId; slots: number; name: L4; sprite: string }[] = [
  { id: 'garden', slots: 12, sprite: 'apple-tree', name: { en: 'My garden', fr: 'Mon jardin', es: 'Mi jardín', pt: 'Meu jardim' } },
  { id: 'house', slots: 12, sprite: 'bed', name: { en: 'My house', fr: 'Ma maison', es: 'Mi casa', pt: 'Minha casa' } },
  { id: 'village', slots: 12, sprite: 'stall', name: { en: 'Village of Sounds', fr: 'Le village des sons', es: 'El pueblo de los sonidos', pt: 'A vila dos sons' } },
  { id: 'forest', slots: 12, sprite: 'pine-tree', name: { en: 'Number Forest', fr: 'La forêt des nombres', es: 'El bosque de los números', pt: 'A floresta dos números' } },
  { id: 'workshop', slots: 12, sprite: 'workbench', name: { en: 'The workshop', fr: 'L’atelier', es: 'El taller', pt: 'A oficina' } },
  { id: 'library', slots: 12, sprite: 'shelf', name: { en: 'The Library Tree', fr: 'L’arbre-bibliothèque', es: 'El árbol biblioteca', pt: 'A árvore-biblioteca' } },
  { id: 'stage', slots: 12, sprite: 'stage-floor', name: { en: 'The stage', fr: 'La scène', es: 'El escenario', pt: 'O palco' } },
  { id: 'harbour', slots: 12, sprite: 'boat', name: { en: 'The harbour', fr: 'Le port', es: 'El puerto', pt: 'O porto' } },
  { id: 'beach', slots: 12, sprite: 'sandcastle', name: { en: 'The beach', fr: 'La plage', es: 'La playa', pt: 'A praia' } },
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
  | 'station' // where recipes are made (workbench, oven, sand pile)
  | 'stage' // things put on it can be shown in a performance
  | 'drawing' // a shape drawn in the sand or a framed drawing of the child's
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
  /** One short word for the object, used when the child reads it (orders, signs). Defaults to the name. */
  word?: L4;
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
  K('workbench', 'workbench', 'établi', 'banco de trabajo', 'bancada', ['workbenches', 'établis', 'bancos de trabajo', 'bancadas'], ['fixed', 'station'], 'workbench', { zones: ['workshop'] }),
  K('wood-pile', 'wood pile', 'tas de bois', 'montón de madera', 'pilha de madeira', ['wood piles', 'tas de bois', 'montones de madera', 'pilhas de madeira'], ['fixed', 'producer'], 'wood-pile', { produces: { kind: 'wood', count: 6 }, zones: ['workshop'] }),
  K('bench', 'bench', 'banc', 'banco', 'banco', ['benches', 'bancs', 'bancos', 'bancos'], ['buildable', 'carriable', 'decor'], 'bench'),
  K('fence', 'fence', 'barrière', 'valla', 'cerca', ['fences', 'barrières', 'vallas', 'cercas'], ['buildable', 'carriable', 'decor', 'countable'], 'fence'),
  K('birdhouse', 'birdhouse', 'nichoir', 'casita de pájaros', 'casinha de passarinho', ['birdhouses', 'nichoirs', 'casitas de pájaros', 'casinhas de passarinho'], ['buildable', 'carriable', 'decor'], 'birdhouse'),
  K('jam', 'jar of jam', 'pot de confiture', 'tarro de mermelada', 'pote de geleia', ['jars of jam', 'pots de confiture', 'tarros de mermelada', 'potes de geleia'], ['buildable', 'carriable', 'countable'], 'jam'),
  K('bouquet', 'bouquet', 'bouquet', 'ramo', 'buquê', ['bouquets', 'bouquets', 'ramos', 'buquês'], ['buildable', 'carriable', 'decor'], 'bouquet'),
  K('cart', 'cart', 'charrette', 'carreta', 'carrinho', ['carts', 'charrettes', 'carretas', 'carrinhos'], ['buildable', 'container', 'vehicle'], 'cart', { capacity: 20, routes: ['garden', 'house', 'village', 'forest', 'workshop', 'library', 'stage', 'harbour'] }),
  // Library
  K('shelf', 'bookshelf', 'étagère', 'estantería', 'estante', ['bookshelves', 'étagères', 'estanterías', 'estantes'], ['shelf', 'fixed', 'container'], 'shelf', { capacity: 12, zones: ['library'] }),
  K('book', 'book', 'livre', 'libro', 'livro', ['books', 'livres', 'libros', 'livros'], ['book', 'carriable'], 'book'),
  // Harbour
  K('boat', 'boat', 'bateau', 'barco', 'barco', ['boats', 'bateaux', 'barcos', 'barcos'], ['container', 'vehicle'], 'boat', { capacity: 12, routes: ['harbour', 'beach'], zones: ['harbour', 'beach'] }),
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
  K('trophy', 'adventure trophy', 'trophée d’aventure', 'trofeo de aventura', 'troféu de aventura', ['adventure trophies', 'trophées d’aventure', 'trofeos de aventura', 'troféus de aventura'], ['carriable', 'decor'], 'trophy'),
  K('planet', 'toy planet', 'planète', 'planeta', 'planeta', ['toy planets', 'planètes', 'planetas', 'planetas'], ['carriable', 'countable', 'decor'], 'planet', { theme: 'space', word: { en: 'planet', fr: 'planète', es: 'planeta', pt: 'planeta' } }),
  // My house: a place to arrange, decorate and keep creations
  K('toy-chest', 'toy chest', 'coffre à jouets', 'baúl de juguetes', 'baú de brinquedos', ['toy chests', 'coffres à jouets', 'baúles de juguetes', 'baús de brinquedos'], ['fixed', 'container'], 'toy-chest', { capacity: 24, zones: ['house'] }),
  K('bed', 'bed', 'lit', 'cama', 'cama', ['beds', 'lits', 'camas', 'camas'], ['fixed', 'decor'], 'bed', { zones: ['house'] }),
  K('mat', 'mat', 'tapis', 'alfombra', 'tapete', ['mats', 'tapis', 'alfombras', 'tapetes'], ['carriable', 'decor', 'countable'], 'mat'),
  K('lamp', 'lamp', 'lampe', 'lámpara', 'luminária', ['lamps', 'lampes', 'lámparas', 'luminárias'], ['carriable', 'decor', 'countable'], 'lamp'),
  K('cup', 'cup', 'tasse', 'taza', 'caneca', ['cups', 'tasses', 'tazas', 'canecas'], ['carriable', 'decor', 'countable'], 'cup'),
  K('pot', 'flower pot', 'pot de fleurs', 'maceta', 'vaso de flor', ['flower pots', 'pots de fleurs', 'macetas', 'vasos de flor'], ['buildable', 'carriable', 'decor', 'countable'], 'pot', { word: { en: 'pot', fr: 'pot', es: 'maceta', pt: 'vaso' } }),
  K('picture', 'framed drawing', 'dessin encadré', 'dibujo enmarcado', 'desenho emoldurado', ['framed drawings', 'dessins encadrés', 'dibujos enmarcados', 'desenhos emoldurados'], ['carriable', 'decor', 'drawing'], 'picture'),
  // Village of Sounds: shops, orders, the oven
  K('stall', 'market stall', 'étal', 'puesto', 'barraca', ['market stalls', 'étals', 'puestos', 'barracas'], ['fixed', 'container'], 'stall', { capacity: 12, zones: ['village'] }),
  K('oven', 'oven', 'four', 'horno', 'forno', ['ovens', 'fours', 'hornos', 'fornos'], ['fixed', 'station'], 'oven', { zones: ['village'] }),
  K('wheat-seed', 'wheat seed', 'graine de blé', 'semilla de trigo', 'semente de trigo', ['wheat seeds', 'graines de blé', 'semillas de trigo', 'sementes de trigo'], ['seed', 'carriable'], 'seed', { becomes: 'wheat-plant' }),
  K('wheat-plant', 'wheat field', 'champ de blé', 'trigal', 'trigal', ['wheat fields', 'champs de blé', 'trigales', 'trigais'], ['plant', 'producer', 'fixed'], 'wheat-plant', { stages: 3, produces: { kind: 'wheat', count: 3 }, zones: ['garden'] }),
  K('wheat', 'sheaf of wheat', 'gerbe de blé', 'gavilla de trigo', 'feixe de trigo', ['sheaves of wheat', 'gerbes de blé', 'gavillas de trigo', 'feixes de trigo'], ['carriable', 'countable', 'ingredient'], 'wheat', { word: { en: 'wheat', fr: 'blé', es: 'trigo', pt: 'trigo' } }),
  K('bread', 'loaf of bread', 'pain', 'pan', 'pão', ['loaves of bread', 'pains', 'panes', 'pães'], ['buildable', 'carriable', 'countable'], 'bread', { theme: 'castles', word: { en: 'bread', fr: 'pain', es: 'pan', pt: 'pão' } }),
  K('pie', 'apple pie', 'tarte aux pommes', 'tarta de manzana', 'torta de maçã', ['apple pies', 'tartes aux pommes', 'tartas de manzana', 'tortas de maçã'], ['buildable', 'carriable', 'countable'], 'pie', { word: { en: 'pie', fr: 'tarte', es: 'tarta', pt: 'torta' } }),
  K('soup', 'pot of soup', 'soupe', 'sopa', 'sopa', ['pots of soup', 'soupes', 'sopas', 'sopas'], ['buildable', 'carriable', 'countable'], 'soup', { word: { en: 'soup', fr: 'soupe', es: 'sopa', pt: 'sopa' } }),
  // Number Forest
  K('pine-tree', 'pine tree', 'sapin', 'pino', 'pinheiro', ['pine trees', 'sapins', 'pinos', 'pinheiros'], ['fixed', 'producer'], 'pine-tree', { produces: { kind: 'pinecone', count: 6 }, zones: ['forest'] }),
  K('pinecone', 'pine cone', 'pomme de pin', 'piña', 'pinha', ['pine cones', 'pommes de pin', 'piñas', 'pinhas'], ['carriable', 'countable', 'decor', 'ingredient'], 'pinecone', { word: { en: 'cone', fr: 'pomme de pin', es: 'piña', pt: 'pinha' } }),
  K('berry-bush', 'berry bush', 'buisson de baies', 'arbusto de bayas', 'arbusto de frutinhas', ['berry bushes', 'buissons de baies', 'arbustos de bayas', 'arbustos de frutinhas'], ['fixed', 'producer'], 'berry-bush', { produces: { kind: 'berry', count: 8 }, zones: ['forest'] }),
  K('berry', 'berry', 'baie', 'baya', 'frutinha', ['berries', 'baies', 'bayas', 'frutinhas'], ['carriable', 'countable', 'ingredient'], 'berry'),
  K('log', 'log', 'bûche', 'tronco', 'tronco', ['logs', 'bûches', 'troncos', 'troncos'], ['fixed', 'decor'], 'log', { zones: ['forest'] }),
  // The stage
  K('stage-floor', 'stage', 'estrade', 'tarima', 'palco', ['stages', 'estrades', 'tarimas', 'palcos'], ['fixed', 'container', 'stage'], 'stage-floor', { capacity: 6, zones: ['stage'] }),
  K('drum', 'drum', 'tambour', 'tambor', 'tambor', ['drums', 'tambours', 'tambores', 'tambores'], ['carriable', 'decor', 'countable'], 'drum'),
  K('hat', 'hat', 'chapeau', 'sombrero', 'chapéu', ['hats', 'chapeaux', 'sombreros', 'chapéus'], ['carriable', 'decor', 'countable'], 'hat'),
  K('puppet', 'puppet', 'marionnette', 'títere', 'fantoche', ['puppets', 'marionnettes', 'títeres', 'fantoches'], ['buildable', 'carriable', 'decor', 'countable'], 'puppet'),
  // The beach
  K('sand-pile', 'sand pile', 'tas de sable', 'montón de arena', 'monte de areia', ['sand piles', 'tas de sable', 'montones de arena', 'montes de areia'], ['fixed', 'producer', 'station'], 'sand-pile', { produces: { kind: 'sand', count: 6 }, zones: ['beach'] }),
  K('sand', 'bucket of sand', 'seau de sable', 'cubo de arena', 'balde de areia', ['buckets of sand', 'seaux de sable', 'cubos de arena', 'baldes de areia'], ['carriable', 'countable', 'ingredient'], 'sand', { word: { en: 'sand', fr: 'sable', es: 'arena', pt: 'areia' } }),
  K('sandcastle', 'sandcastle', 'château de sable', 'castillo de arena', 'castelo de areia', ['sandcastles', 'châteaux de sable', 'castillos de arena', 'castelos de areia'], ['buildable', 'decor', 'countable'], 'sandcastle', { theme: 'castles' }),
  K('sand-drawing', 'drawing in the sand', 'dessin dans le sable', 'dibujo en la arena', 'desenho na areia', ['drawings in the sand', 'dessins dans le sable', 'dibujos en la arena', 'desenhos na areia'], ['decor', 'drawing'], 'sand-drawing', { zones: ['beach'] }),
];

/** Shapes the child can trace in the sand (free play, never assessed). */
export const SAND_SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'wave'] as const;
export type SandShape = (typeof SAND_SHAPES)[number];
export const SHAPE_NAMES: Record<SandShape, L4> = {
  circle: { en: 'a circle', fr: 'un rond', es: 'un círculo', pt: 'um círculo' },
  square: { en: 'a square', fr: 'un carré', es: 'un cuadrado', pt: 'um quadrado' },
  triangle: { en: 'a triangle', fr: 'un triangle', es: 'un triángulo', pt: 'um triângulo' },
  star: { en: 'a star', fr: 'une étoile', es: 'una estrella', pt: 'uma estrela' },
  heart: { en: 'a heart', fr: 'un cœur', es: 'un corazón', pt: 'um coração' },
  wave: { en: 'a wave', fr: 'une vague', es: 'una ola', pt: 'uma onda' },
};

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
  /** The station it is made at (default: the workbench). */
  at?: string;
}
export const RECIPES: Recipe[] = [
  { id: 'bench', makes: 'bench', needs: [{ kind: 'wood', count: 3 }] },
  { id: 'fence', makes: 'fence', needs: [{ kind: 'wood', count: 2 }] },
  { id: 'birdhouse', makes: 'birdhouse', needs: [{ kind: 'wood', count: 4 }] },
  { id: 'cart', makes: 'cart', needs: [{ kind: 'wood', count: 4 }, { kind: 'wheel', count: 2 }] },
  { id: 'wheel', makes: 'wheel', needs: [{ kind: 'wood', count: 1 }] },
  { id: 'crate', makes: 'crate', needs: [{ kind: 'wood', count: 2 }] },
  { id: 'jam', makes: 'jam', needs: [{ kind: 'apple', count: 3 }], at: 'oven' },
  { id: 'bouquet', makes: 'bouquet', needs: [{ kind: 'flower', count: 3 }] },
  { id: 'tower', makes: 'tower', needs: [{ kind: 'wood', count: 2 }] },
  { id: 'flag', makes: 'flag', needs: [{ kind: 'wood', count: 1 }] },
  { id: 'rocket-part', makes: 'rocket-part', needs: [{ kind: 'wood', count: 1 }] },
  { id: 'rocket', makes: 'rocket', needs: [{ kind: 'rocket-part', count: 3 }, { kind: 'star', count: 1 }] },
  { id: 'fish-toy', makes: 'fish-toy', needs: [{ kind: 'wood', count: 1 }] },
  { id: 'pot', makes: 'pot', needs: [{ kind: 'sand', count: 2 }], at: 'oven' },
  { id: 'puppet', makes: 'puppet', needs: [{ kind: 'wood', count: 1 }, { kind: 'flower', count: 1 }] },
  { id: 'bread', makes: 'bread', needs: [{ kind: 'wheat', count: 2 }], at: 'oven' },
  { id: 'pie', makes: 'pie', needs: [{ kind: 'apple', count: 3 }, { kind: 'wheat', count: 1 }], at: 'oven' },
  { id: 'soup', makes: 'soup', needs: [{ kind: 'carrot', count: 3 }], at: 'oven' },
  { id: 'berry-jam', makes: 'jam', needs: [{ kind: 'berry', count: 5 }], at: 'oven' },
  { id: 'sandcastle', makes: 'sandcastle', needs: [{ kind: 'sand', count: 3 }], at: 'sand-pile' },
];
export const recipe = (id: string) => RECIPES.find((r) => r.id === id);
export const stationOf = (r: Recipe) => r.at ?? 'workbench';
/** Where each station stands (for "we make that at the oven, in the village"). */
export const stationZone = (station: string): ZoneId => kind(station).zones?.[0] ?? 'workshop';

/** Free supplies: the seed box, the toy chest and the beach always give more (no scarcity). */
export const SUPPLIES: { kind: string; zone: ZoneId }[] = [
  { kind: 'apple-seed', zone: 'garden' },
  { kind: 'flower-seed', zone: 'garden' },
  { kind: 'carrot-seed', zone: 'garden' },
  { kind: 'basket', zone: 'garden' },
  { kind: 'sign', zone: 'garden' },
  { kind: 'dino', zone: 'garden' },
  { kind: 'dino-egg', zone: 'garden' },
  { kind: 'wheat-seed', zone: 'garden' },
  { kind: 'star', zone: 'workshop' },
  { kind: 'planet', zone: 'workshop' },
  { kind: 'shell', zone: 'harbour' },
  { kind: 'shell', zone: 'beach' },
  { kind: 'mat', zone: 'house' },
  { kind: 'lamp', zone: 'house' },
  { kind: 'cup', zone: 'house' },
  { kind: 'drum', zone: 'stage' },
  { kind: 'hat', zone: 'stage' },
  { kind: 'basket', zone: 'village' },
  { kind: 'sign', zone: 'village' },
];
