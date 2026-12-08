import type { L4 } from '../world/catalog';
import type { Verb } from './objects';
import type { World3DState } from './state';

/**
 * Experience Registry (directive §10).
 *
 * An experience is declared as data on top of the shared systems (objects,
 * building, bag, simulation, opportunities, saving): which objects and
 * characters it uses, what verbs it puts forward, which skills it can carry,
 * and goals checked against the world state. Adding an experience adds a
 * row here and, if needed, objects in `objects.ts`; it never adds a new
 * engine. Every goal is a fact about the world, so finishing one is never
 * claimed without the world showing it. The catalogue is local and chosen
 * for 4–7 year-olds; there is no public user-generated content.
 */

export interface Goal {
  id: string;
  text: L4;
  done: (w: World3DState) => boolean;
}

export interface Experience {
  id: string;
  name: L4;
  /** The landmark where it lives (camera goes there). */
  home: string;
  objects: string[];
  npcs: string[];
  verbs: Verb[];
  skills: string[];
  goals: Goal[];
  /** Short line for the parent (what it practises). */
  practises: L4;
}

const L = (en: string, fr: string, es: string, pt: string): L4 => ({ en, fr, es, pt });
const count = (w: World3DState, def: string) => w.placed.filter((p) => p.def === def).length;
const gathered = (w: World3DState, kind: string) => w.log.filter((l) => l.t === 'gather' && l.d === kind).length;
const solved = (w: World3DState, kind: string) => w.resolved.filter((r) => r.kind === kind && r.outcome !== 'not-yet').length;

export const EXPERIENCES: Experience[] = [
  {
    id: 'farm', home: 'farm-barn', name: L('The farm', 'La ferme', 'La granja', 'A fazenda'), npcs: ['pip'], objects: ['field', 'barn', 'apple-tree', 'crate', 'cow', 'sheep', 'hen', 'windmill'], verbs: ['gather', 'count', 'store', 'build'], skills: ['math.count.to5', 'math.count.to10', 'math.compare.to10', 'math.sub.within10'],
    practises: L('counting, comparing, taking away', 'compter, comparer, enlever', 'contar, comparar, quitar', 'contar, comparar, tirar'),
    goals: [
      { id: 'collect', text: L('Collect the harvest', 'Ramasser la récolte', 'Recoger la cosecha', 'Colher a safra'), done: (w) => w.log.some((l) => l.t === 'collect') },
      { id: 'field', text: L('Plant a new wheat field', 'Semer un nouveau champ de blé', 'Sembrar un campo de trigo', 'Plantar um campo de trigo'), done: (w) => count(w, 'field') >= 1 },
      { id: 'animals', text: L('Welcome 3 animals', 'Accueillir 3 animaux', 'Recibir 3 animales', 'Receber 3 animais'), done: (w) => count(w, 'cow') + count(w, 'sheep') + count(w, 'hen') >= 3 },
    ],
  },
  {
    id: 'railway', home: 'station', name: L('The railway', 'Le chemin de fer', 'El ferrocarril', 'A ferrovia'), npcs: ['juno'], objects: ['station', 'wagon'], verbs: ['carry', 'count', 'ride', 'stop', 'build'], skills: ['math.count.to10', 'math.add.within5', 'math.add.within10'],
    practises: L('counting loads, adding wagons', 'compter les chargements, additionner les wagons', 'contar cargas, sumar vagones', 'contar cargas, somar vagões'),
    goals: [
      { id: 'wagon', text: L('Add a wagon to the train', 'Ajouter un wagon au train', 'Añadir un vagón al tren', 'Pôr um vagão no trem'), done: (w) => w.wagons >= 2 },
      { id: 'station', text: L('Build a second station by the track', 'Construire une deuxième gare près des rails', 'Construir una segunda estación junto a la vía', 'Construir uma segunda estação perto dos trilhos'), done: (w) => count(w, 'station') >= 1 },
      { id: 'deliver', text: L('Deliver apples to the market', 'Livrer des pommes au marché', 'Llevar manzanas al mercado', 'Levar maçãs à feira'), done: (w) => solved(w, 'deliver') >= 1 },
    ],
  },
  {
    id: 'market', home: 'market', name: L('Market and café', 'Le marché et le café', 'Mercado y café', 'Feira e café'), npcs: ['bao'], objects: ['market', 'table', 'crate'], verbs: ['sell', 'count', 'build'], skills: ['math.groups', 'math.add.within10'],
    practises: L('equal groups, adding', 'groupes égaux, additions', 'grupos iguales, sumas', 'grupos iguais, somas'),
    goals: [
      { id: 'tables', text: L('Set out 3 café tables', 'Installer 3 tables de café', 'Poner 3 mesas de café', 'Pôr 3 mesas de café'), done: (w) => count(w, 'table') >= 3 },
      { id: 'serve', text: L('Count the café guests', 'Compter les clients du café', 'Contar los clientes del café', 'Contar os clientes do café'), done: (w) => solved(w, 'tables') >= 1 },
    ],
  },
  {
    id: 'library', home: 'library', name: L('The library', 'La bibliothèque', 'La biblioteca', 'A biblioteca'), npcs: ['mira'], objects: ['sign'], verbs: ['read', 'build'], skills: [],
    practises: L('reading words taught so far', 'lire les mots déjà appris', 'leer las palabras aprendidas', 'ler as palavras já aprendidas'),
    goals: [
      { id: 'book', text: L('Find a book for Mira', 'Trouver un livre pour Mira', 'Encontrar un libro para Mira', 'Achar um livro para a Mira'), done: (w) => solved(w, 'book') >= 1 },
      { id: 'sign', text: L('Put up a sign with a word', 'Planter un panneau avec un mot', 'Poner un cartel con una palabra', 'Pôr uma placa com uma palavra'), done: (w) => w.placed.some((p) => p.def === 'sign' && !!p.label) },
    ],
  },
  {
    id: 'workshop', home: 'workshop', name: L('The workshop', 'L’atelier', 'El taller', 'A oficina'), npcs: ['tiko'], objects: ['bench', 'fence', 'lamp', 'swing', 'rocket', 'tower'], verbs: ['gather', 'build'], skills: [],
    practises: L('planning, counting materials', 'prévoir, compter les matériaux', 'planear, contar materiales', 'planejar, contar materiais'),
    goals: [
      { id: 'wood', text: L('Gather wood from 3 trees', 'Ramasser le bois de 3 arbres', 'Recoger madera de 3 árboles', 'Juntar madeira de 3 árvores'), done: (w) => gathered(w, 'tree') + gathered(w, 'pine') >= 3 },
      { id: 'build5', text: L('Build 5 things', 'Construire 5 choses', 'Construir 5 cosas', 'Construir 5 coisas'), done: (w) => w.placed.filter((p) => p.by === 'child').length >= 5 },
    ],
  },
  {
    id: 'home', home: 'home', name: L('My home', 'Ma maison', 'Mi casa', 'Minha casa'), npcs: [], objects: ['house', 'fence', 'bench', 'flower', 'path', 'lamp', 'fountain'], verbs: ['build'], skills: [],
    practises: L('making a place one’s own', 'faire de son lieu un chez-soi', 'hacer suyo un lugar', 'fazer do lugar o seu canto'),
    goals: [
      { id: 'garden', text: L('Plant 5 flowers', 'Planter 5 fleurs', 'Plantar 5 flores', 'Plantar 5 flores'), done: (w) => count(w, 'flower') >= 5 },
      { id: 'path', text: L('Lay a path of 4 stones', 'Poser un chemin de 4 pierres', 'Hacer un camino de 4 piedras', 'Fazer um caminho de 4 pedras'), done: (w) => count(w, 'path') >= 4 },
    ],
  },
  {
    id: 'nature', home: 'home', name: L('Nature park', 'Le parc naturel', 'El parque natural', 'O parque natural'), npcs: [], objects: ['tree', 'pine', 'apple-tree', 'flower', 'bridge'], verbs: ['gather', 'build', 'visit'], skills: [],
    practises: L('exploring, noticing', 'explorer, observer', 'explorar, observar', 'explorar, observar'),
    goals: [
      { id: 'far', text: L('Walk to the river', 'Aller jusqu’à la rivière', 'Ir hasta el río', 'Ir até o rio'), done: (w) => !!w.visited.river },
      { id: 'plant', text: L('Plant 3 trees', 'Planter 3 arbres', 'Plantar 3 árboles', 'Plantar 3 árvores'), done: (w) => count(w, 'tree') + count(w, 'apple-tree') >= 3 },
    ],
  },
  {
    id: 'dino-park', home: 'home', name: L('Dinosaur park', 'Le parc à dinosaures', 'Parque de dinosaurios', 'Parque de dinossauros'), npcs: ['pip'], objects: ['dino', 'fence', 'sign'], verbs: ['build', 'count', 'visit'], skills: ['math.count.to10'],
    practises: L('counting fence posts and dinosaurs', 'compter barrières et dinosaures', 'contar vallas y dinosaurios', 'contar cercas e dinossauros'),
    goals: [
      { id: 'pen', text: L('Build a pen of 8 fences', 'Construire un enclos de 8 barrières', 'Construir un corral de 8 vallas', 'Construir um cercado de 8 cercas'), done: (w) => count(w, 'fence') >= 8 },
      { id: 'dino', text: L('Welcome 2 dinosaurs', 'Accueillir 2 dinosaures', 'Recibir 2 dinosaurios', 'Receber 2 dinossauros'), done: (w) => count(w, 'dino') >= 2 },
    ],
  },
];

export const experience = (id: string) => EXPERIENCES.find((e) => e.id === id);

export function experienceProgress(w: World3DState) {
  return EXPERIENCES.map((e) => ({ id: e.id, done: e.goals.filter((g) => g.done(w)).map((g) => g.id), total: e.goals.length }));
}

/** The next goal worth suggesting (an unfinished one in a visited experience first). */
export function nextGoal(w: World3DState): { experience: Experience; goal: Goal } | null {
  const order = [...EXPERIENCES].sort((a, b) => Number(!!w.visited[b.id]) - Number(!!w.visited[a.id]));
  for (const e of order) for (const g of e.goals) if (!g.done(w)) return { experience: e, goal: g };
  return null;
}
