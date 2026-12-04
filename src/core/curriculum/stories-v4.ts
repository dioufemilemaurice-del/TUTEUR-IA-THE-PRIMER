import type { Story } from './content';
import { decodeSkillId, PROGRAMMES, type Programme } from './programme';

/**
 * Decodable stories v4, written for LEON. Same strict rules as v3
 * (tests/core/stories-v3.test.ts checks both): every word is split into the
 * programme's graphemes and each must already be taught at the story's unit;
 * heart words are limited to the ones introduced by then. Words where the
 * greedy split misleads (vowel + n + vowel in French, e.g. "banane") are
 * avoided on purpose.
 */

const P = (locale: string) => PROGRAMMES.find((p) => p.locale === locale)!;
const EN = P('en-US');
const FR = P('fr-FR');
const ES = P('es-ES');
const PT = P('pt-BR');

const lettersUpTo = (p: Programme, unit: string): string[] => {
  const out = p.known.map((x) => x.g);
  for (const u of p.units) {
    out.push(...u.graphemes.map((x) => x.g));
    if (u.id === unit) break;
  }
  return [...new Set(out.join(''))];
};

const story = (p: Programme, unit: string, s: Omit<Story, 'locale' | 'requires' | 'allowedGraphemes'>): Story => ({
  ...s,
  locale: p.locale,
  requires: decodeSkillId(p, unit),
  allowedGraphemes: lettersUpTo(p, unit),
});

export const STORIES_V4: Story[] = [
  // ── English ────────────────────────────────────────────────────────────────
  story(EN, 'u13', {
    id: 'megs-seed',
    title: 'Meg and the Seed',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'Meg has a seed.', picture: 'flower' },
      { text: 'Meg digs a pit and drops the seed in.', picture: 'flower' },
      { text: 'Meg gets a jug and wets the seed.', picture: 'flower' },
      { text: 'A green stem peeks up!', picture: 'flower' },
      { text: 'Meg sees a bean on the stem. Yum!', picture: 'flower' },
    ],
    question: { prompt: 'What did Meg find on the stem?', choices: ['a bean', 'a bug', 'a hat'], answer: 'a bean' },
  }),
  story(EN, 'u14', {
    id: 'gail-the-snail',
    title: 'Gail the Snail',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'Gail the snail is not fast.', picture: 'snail' },
      { text: 'Gail and Ray play all day.', picture: 'snail' },
      { text: 'Rain hits the path.', picture: 'snail' },
      { text: 'Gail hides in a shell.', picture: 'snail' },
      { text: 'Then the sun is back. Gail and Ray play.', picture: 'snail' },
    ],
    question: { prompt: 'Where does Gail hide from the rain?', choices: ['in a shell', 'in a box', 'in a bag'], answer: 'in a shell' },
  }),
  story(EN, 'u15', {
    id: 'joans-boat',
    title: 'Joan and the Boat',
    heartWords: ['the', 'a', 'is', 'to', 'she'],
    pages: [
      { text: 'Joan has a red boat.', picture: 'boat' },
      { text: 'Joan rows the boat to an old dock.', picture: 'boat' },
      { text: 'The wind blows. The boat rocks.', picture: 'boat' },
      { text: 'Joan holds on. She is not sad.', picture: 'boat' },
      { text: 'The wind slows. Joan rows back home.', picture: 'boat' },
    ],
    question: { prompt: 'What does Joan row?', choices: ['a boat', 'a bus', 'a sled'], answer: 'a boat' },
  }),
  story(EN, 'u16', {
    id: 'the-moon-zoo',
    title: 'The Moon Zoo',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'Look at the moon!', picture: 'moon' },
      { text: 'Brook sees a zoo on the moon.', picture: 'moon' },
      { text: 'A cool goat in a hat waves.', picture: 'hat' },
      { text: 'A moose zooms in a hoop.', picture: 'star' },
      { text: 'Then Brook wakes up in bed. Just a dream!', picture: 'moon' },
    ],
    question: { prompt: 'Where was the zoo?', choices: ['on the moon', 'in the sea', 'in a box'], answer: 'on the moon' },
  }),
  story(EN, 'u18', {
    id: 'berts-farm',
    title: 'Bert and the Farm',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'Bert has a farm.', picture: 'pig' },
      { text: 'A bird sits on the barn.', picture: 'bird' },
      { text: 'A horse munches corn.', picture: 'horse' },
      { text: 'The bird and the horse play in the dirt.', picture: 'horse' },
      { text: 'At dark, the farm is under the stars.', picture: 'star' },
    ],
    question: { prompt: 'What does the horse eat?', choices: ['corn', 'jam', 'fish'], answer: 'corn' },
  }),

  // ── Français ───────────────────────────────────────────────────────────────
  story(FR, 'u8', {
    id: 'le-ballon-de-louna',
    title: 'Le ballon de Louna',
    heartWords: ['le', 'un', 'une'],
    pages: [
      { text: 'Louna a un ballon rouge.', picture: 'apple' },
      { text: 'Le ballon roule vers le pont.', picture: 'map' },
      { text: 'Non ! Le ballon tombe.', picture: 'fish' },
      { text: 'Une loutre pousse le ballon.', picture: 'fish' },
      { text: 'Louna dit : merci, loutre !', picture: 'island' },
    ],
    question: { prompt: 'Qui pousse le ballon vers Louna ?', choices: ['une loutre', 'un chat', 'une vache'], answer: 'une loutre' },
  }),
  story(FR, 'u9', {
    id: 'le-dragon-gourmand',
    title: 'Le dragon gourmand',
    heartWords: ['le', 'un', 'une', 'il', 'est'],
    pages: [
      { text: 'Un dragon gourmand mange.', picture: 'apple' },
      { text: 'Il mange une tarte, puis un melon.', picture: 'cake' },
      { text: 'Le ventre du dragon est rond.', picture: 'melon' },
      { text: 'Il dort tout le dimanche.', picture: 'moon' },
    ],
    question: { prompt: 'Que mange le dragon en premier ?', choices: ['une tarte', 'une pomme', 'du pain'], answer: 'une tarte' },
  }),
  story(FR, 'u10', {
    id: 'le-roi-et-la-pluie',
    title: 'Le roi et la pluie',
    heartWords: ['le', 'la', 'un', 'il'],
    pages: [
      { text: 'Le roi a un jardin.', picture: 'crown' },
      { text: 'Il ne pleut pas. Le jardin a soif.', picture: 'crown' },
      { text: 'Le roi porte de l’eau.', picture: 'crown' },
      { text: 'Puis la pluie tombe. Le jardin boit.', picture: 'crown' },
      { text: 'Le roi rit sous la pluie.', picture: 'crown' },
    ],
    question: { prompt: 'Qu’est-ce que le roi porte au jardin ?', choices: ['de l’eau', 'du pain', 'un chapeau'], answer: 'de l’eau' },
  }),
  story(FR, 'u10', {
    id: 'le-chapeau-de-margot',
    title: 'Le chapeau de Margot',
    heartWords: ['le', 'un'],
    pages: [
      { text: 'Margot a un chapeau bleu.', picture: 'hat' },
      { text: 'Le vent souffle fort.', picture: 'hat' },
      { text: 'Le chapeau vole au loin.', picture: 'hat' },
      { text: 'Un oiseau le rattrape.', picture: 'bird' },
      { text: 'Margot dit : merci, oiseau !', picture: 'bird' },
    ],
    question: { prompt: 'Qui rattrape le chapeau ?', choices: ['un oiseau', 'un chat', 'le vent'], answer: 'un oiseau' },
  }),
  story(FR, 'u11', {
    id: 'le-petit-phoque',
    title: 'Le petit phoque',
    heartWords: ['le', 'la', 'un', 'une', 'il', 'sur', 'avec'],
    pages: [
      { text: 'Un petit phoque joue sur la glace.', picture: 'fish' },
      { text: 'Il a froid.', picture: 'fish' },
      { text: 'Sa maman le frotte avec son nez.', picture: 'fish' },
      { text: 'Puis ils font une sieste au soleil.', picture: 'sun' },
    ],
    question: { prompt: 'Qui frotte le petit phoque ?', choices: ['sa maman', 'un ours', 'un oiseau'], answer: 'sa maman' },
  }),
  story(FR, 'u11', {
    id: 'la-graine-magique',
    title: 'La graine magique',
    heartWords: ['la', 'une', 'il', 'est'],
    pages: [
      { text: 'Noé plante une graine magique.', picture: 'flower' },
      { text: 'Il arrose la graine chaque jour.', picture: 'flower' },
      { text: 'Une petite tige pousse.', picture: 'flower' },
      { text: 'Puis une grande fleur s’ouvre !', picture: 'flower' },
      { text: 'Noé est fier de sa fleur.', picture: 'flower' },
    ],
    question: { prompt: 'Qu’est-ce que Noé plante ?', choices: ['une graine', 'un arbre', 'un bonbon'], answer: 'une graine' },
  }),
  story(FR, 'u11', {
    id: 'le-pique-nique',
    title: 'Le pique-nique',
    heartWords: ['le', 'un', 'et', 'des', 'les', 'il', 'avec'],
    pages: [
      { text: 'Papa prépare un pique-nique.', picture: 'apple' },
      { text: 'Il prend du pain et des fraises.', picture: 'apple' },
      { text: 'Les fourmis arrivent aussi !', picture: 'ant' },
      { text: 'Papa rit et partage avec elles.', picture: 'ant' },
    ],
    question: { prompt: 'Qui arrive au pique-nique ?', choices: ['les fourmis', 'les oiseaux', 'les poissons'], answer: 'les fourmis' },
  }),

  // ── Español ────────────────────────────────────────────────────────────────
  story(ES, 'u6', {
    id: 'el-bote-de-beto',
    title: 'El bote de Beto',
    heartWords: ['el', 'la', 'un', 'y', 'es', 'en'],
    pages: [
      { text: 'Beto tiene un bote.', picture: 'boat' },
      { text: 'El bote está listo.', picture: 'boat' },
      { text: 'El bote no se mueve. Beto sopla y sopla.', picture: 'boat' },
      { text: 'Viene el viento. ¡El bote se va!', picture: 'boat' },
      { text: 'Beto le dice adiós a la isla.', picture: 'boat' },
    ],
    question: { prompt: '¿Qué mueve el bote?', choices: ['el viento', 'un pato', 'una vaca'], answer: 'el viento' },
  }),
  story(ES, 'u7', {
    id: 'el-perro-rulo',
    title: 'El perro Rulo',
    heartWords: ['el', 'la', 'un', 'una', 'es', 'en'],
    pages: [
      { text: 'Rulo es un perro.', picture: 'dog' },
      { text: 'Rulo corre en la arena.', picture: 'dog' },
      { text: 'Rulo ve una rana.', picture: 'frog' },
      { text: 'La rana salta al río.', picture: 'frog' },
      { text: '¡Rulo no salta! Se sienta en la arena.', picture: 'dog' },
    ],
    question: { prompt: '¿Qué ve Rulo?', choices: ['una rana', 'un pato', 'una vaca'], answer: 'una rana' },
  }),
  story(ES, 'u8', {
    id: 'la-jirafa-gala',
    title: 'La jirafa Gala',
    heartWords: ['el', 'la', 'una', 'es', 'de', 'los'],
    pages: [
      { text: 'Gala es una jirafa.', picture: 'lama' },
      { text: 'Gala come frutas de los árboles.', picture: 'apple' },
      { text: 'Un mono pide una fruta.', picture: 'apple' },
      { text: 'Gala le da una fruta.', picture: 'apple' },
      { text: '¡Los dos amigos comen juntos!', picture: 'sun' },
    ],
    question: { prompt: '¿Qué pide el mono?', choices: ['una fruta', 'un vaso', 'una pelota'], answer: 'una fruta' },
  }),
  story(ES, 'u9', {
    id: 'tono-y-la-llama',
    title: 'Toño y la llama',
    heartWords: ['la', 'una', 'y', 'de', 'el'],
    pages: [
      { text: 'Toño tiene una llama.', picture: 'lama' },
      { text: 'La llama se llama Chela.', picture: 'lama' },
      { text: 'Chela lleva la mochila de Toño.', picture: 'lama' },
      { text: 'Suben a la montaña.', picture: 'map' },
      { text: 'Arriba, comen pan y miran el sol.', picture: 'sun' },
    ],
    question: { prompt: '¿Qué lleva Chela?', choices: ['la mochila', 'una pelota', 'un libro'], answer: 'la mochila' },
  }),
  story(ES, 'u10', {
    id: 'el-pez-azul',
    title: 'El pez azul',
    heartWords: ['el', 'un', 'una', 'en', 'la'],
    pages: [
      { text: 'Un pez azul nada en el mar.', picture: 'fish' },
      { text: 'El pez busca su casa.', picture: 'fish' },
      { text: 'Una tortuga le dice: ¿qué buscas?', picture: 'turtle' },
      { text: 'Busco mi casa, dice el pez.', picture: 'fish' },
      { text: 'La tortuga lo lleva a una roca. ¡Ya está en casa!', picture: 'turtle' },
    ],
    question: { prompt: '¿De qué color es el pez?', choices: ['azul', 'rojo', 'verde'], answer: 'azul' },
  }),
  story(ES, 'u10', {
    id: 'el-queso-de-paquita',
    title: 'El queso de Paquita',
    heartWords: ['el', 'la', 'una', 'en', 'es', 'de', 'por', 'muy'],
    pages: [
      { text: 'Paquita es una ratona.', picture: 'mouse' },
      { text: 'Paquita quiere queso.', picture: 'mouse' },
      { text: 'El queso está en la cocina, muy alto.', picture: 'mouse' },
      { text: 'Paquita sube por una cuchara.', picture: 'mouse' },
      { text: '¡Ya tiene su queso! Lo come despacio.', picture: 'mouse' },
    ],
    question: { prompt: '¿Qué quiere Paquita?', choices: ['queso', 'pan', 'leche'], answer: 'queso' },
  }),

  // ── Português ──────────────────────────────────────────────────────────────
  story(PT, 'u6', {
    id: 'o-sapo-rui',
    title: 'O sapo Rui',
    heartWords: ['o', 'a', 'um', 'é', 'e', 'de'],
    pages: [
      { text: 'Rui é um sapo.', picture: 'frog' },
      { text: 'Rui mora no rio.', picture: 'frog' },
      { text: 'Rui pula na lama.', picture: 'frog' },
      { text: 'Rui pula de novo e ri.', picture: 'frog' },
      { text: 'Ele adora a lama!', picture: 'frog' },
    ],
    question: { prompt: 'Onde Rui mora?', choices: ['no rio', 'na casa', 'na árvore'], answer: 'no rio' },
  }),
  story(PT, 'u7', {
    id: 'a-gata-cora',
    title: 'A gata Cora',
    heartWords: ['o', 'a', 'uma', 'é', 'de'],
    pages: [
      { text: 'Cora é uma gata.', picture: 'cat' },
      { text: 'Cora gosta de leite.', picture: 'cat' },
      { text: 'O copo de leite cai!', picture: 'cat' },
      { text: 'Cora lambe o leite do piso.', picture: 'cat' },
      { text: 'Agora o piso está limpo.', picture: 'cat' },
    ],
    question: { prompt: 'Do que Cora gosta?', choices: ['de leite', 'de peixe', 'de bolo'], answer: 'de leite' },
  }),
  story(PT, 'u8', {
    id: 'o-bolo-do-zeca',
    title: 'O bolo do Zeca',
    heartWords: ['o', 'a', 'um', 'e'],
    pages: [
      { text: 'Zeca faz um bolo.', picture: 'cake' },
      { text: 'Ele coloca ovos e mel.', picture: 'cake' },
      { text: 'O bolo vai ao forno.', picture: 'cake' },
      { text: 'O bolo fica dourado.', picture: 'cake' },
      { text: 'Zeca e a avó comem juntos.', picture: 'cake' },
    ],
    question: { prompt: 'Quem faz o bolo?', choices: ['Zeca', 'a avó', 'um gato'], answer: 'Zeca' },
  }),
  story(PT, 'u9', {
    id: 'a-ilha-da-chuva',
    title: 'A ilha da chuva',
    heartWords: ['o', 'a', 'um', 'os', 'muito'],
    pages: [
      { text: 'Lia mora numa ilha.', picture: 'island' },
      { text: 'Chove muito na ilha.', picture: 'moon' },
      { text: 'Lia pega o guarda-chuva.', picture: 'moon' },
      { text: 'Ela vê um ninho molhado.', picture: 'nest' },
      { text: 'Lia cobre o ninho. Os filhotes dormem.', picture: 'nest' },
    ],
    question: { prompt: 'O que Lia cobre?', choices: ['o ninho', 'o gato', 'a mesa'], answer: 'o ninho' },
  }),
  story(PT, 'u10', {
    id: 'o-cao-e-o-passaro',
    title: 'O cão e o pássaro',
    heartWords: ['o', 'um', 'e', 'para'],
    pages: [
      { text: 'O cão Tobi corre no quintal.', picture: 'dog' },
      { text: 'Um pássaro pousa no chão.', picture: 'bird' },
      { text: 'Tobi quer brincar.', picture: 'dog' },
      { text: 'O pássaro canta para Tobi.', picture: 'bird' },
      { text: 'Tobi abana o rabo. Que amigos!', picture: 'dog' },
    ],
    question: { prompt: 'Onde o pássaro pousa?', choices: ['no chão', 'na água', 'no carro'], answer: 'no chão' },
  }),
  story(PT, 'u10', {
    id: 'o-trem-de-joao',
    title: 'O trem de João',
    heartWords: ['o', 'um', 'a', 'e', 'de'],
    pages: [
      { text: 'João tem um trem azul.', picture: 'train' },
      { text: 'O trem passa na mesa.', picture: 'train' },
      { text: 'Ele sobe a serra de almofadas.', picture: 'train' },
      { text: 'O trem para no sofá.', picture: 'train' },
      { text: 'João dorme e o trem também.', picture: 'train' },
    ],
    question: { prompt: 'De que cor é o trem?', choices: ['azul', 'vermelho', 'verde'], answer: 'azul' },
  }),
];
