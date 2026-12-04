import type { Story } from './content';
import { decodeSkillId, PROGRAMMES, type Programme } from './programme';

/**
 * More decodable stories (v3), written for LEON. These are checked more
 * strictly than earlier ones (tests/core/stories-v3.test.ts):
 * - every word is split into graphemes over the WHOLE programme, and each
 *   grapheme must already be taught at the story's unit (so "see" is refused
 *   before "ee" is taught, even though s and e are known);
 * - heart words must be ones the programme has introduced by that unit.
 * Comprehension questions are read aloud by Leon, so they are not limited.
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

export const STORIES_V3: Story[] = [
  // ── English ────────────────────────────────────────────────────────────────
  story(EN, 'u1', {
    id: 'dot-the-cat',
    title: 'Dot the Cat',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'Dot is a cat.', picture: 'mat' },
      { text: 'Dot can nap on a mat.', picture: 'mat' },
      { text: 'Dot spots a pot.', picture: 'pan' },
      { text: 'Dot is in the pot! Dot naps in it.', picture: 'pan' },
    ],
    question: { prompt: 'Where did Dot nap at the end?', choices: ['in a pot', 'on a top', 'in a box'], answer: 'in a pot' },
  }),
  story(EN, 'u2', {
    id: 'gus-and-the-hut',
    title: 'Gus and the Hut',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'The sun is hot.', picture: 'sun' },
      { text: 'Gus the pup digs in the mud.', picture: 'sun' },
      { text: 'Gus is hot.', picture: 'sun' },
      { text: 'Gus naps in a hut. Gus is not hot in the hut.', picture: 'map' },
      { text: 'Mom hugs Gus.', picture: 'map' },
    ],
    question: { prompt: 'Where did Gus nap?', choices: ['in a hut', 'in a pot', 'on a mat'], answer: 'in a hut' },
  }),
  story(EN, 'u3', {
    id: 'ben-and-the-red-hen',
    title: 'Ben and the Red Hen',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'Ben has a red hen.', picture: 'nest' },
      { text: 'The hen sits on ten eggs.', picture: 'nest' },
      { text: 'Ben gets the hen a bun.', picture: 'apple' },
      { text: 'The hen is fed and it is fun.', picture: 'nest' },
    ],
    question: { prompt: 'How many eggs did the hen sit on?', choices: ['ten', 'six', 'two'], answer: 'ten' },
  }),
  story(EN, 'u4', {
    id: 'the-lost-sock',
    title: 'The Lost Sock',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'Kim lost a sock.', picture: 'block' },
      { text: 'Is it in the bed? It is not.', picture: 'block' },
      { text: 'Is it on the rock? It is not.', picture: 'block' },
      { text: 'Kim’s dog has the sock! The dog licks Kim.', picture: 'block' },
    ],
    question: { prompt: 'Who had the sock?', choices: ['the dog', 'the cat', 'the hen'], answer: 'the dog' },
  }),
  story(EN, 'u5', {
    id: 'max-the-vet',
    title: 'Max the Vet',
    heartWords: ['the', 'a', 'is', 'to'],
    pages: [
      { text: 'Max is a vet.', picture: 'pig' },
      { text: 'A wet pup gets to the vet.', picture: 'pig' },
      { text: 'Max fixes the pup’s leg.', picture: 'pig' },
      { text: 'The pup can run and jog! It wags.', picture: 'sun' },
    ],
    question: { prompt: 'What did Max fix?', choices: ['a leg', 'a van', 'a box'], answer: 'a leg' },
  }),
  story(EN, 'u6', {
    id: 'zig-the-yak',
    title: 'Zig the Yak',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'Zig is a yak.', picture: 'pig' },
      { text: 'Zig can zip up a big rock.', picture: 'block' },
      { text: 'Zig is quick. Zig wins the quiz!', picture: 'star' },
      { text: 'Yes! Zig gets a red cup.', picture: 'star' },
    ],
    question: { prompt: 'What did Zig get?', choices: ['a red cup', 'a hat', 'a bell'], answer: 'a red cup' },
  }),
  story(EN, 'u7', {
    id: 'the-bell-on-the-hill',
    title: 'The Bell on the Hill',
    heartWords: ['the', 'a', 'is', 'she'],
    pages: [
      { text: 'Tess had a bell.', picture: 'star' },
      { text: 'She ran up the hill. The bell fell!', picture: 'map' },
      { text: 'The bell is in the mud.', picture: 'map' },
      { text: 'Tess will get it. Tess will rub it.', picture: 'star' },
      { text: 'Buzz! The bell is fixed.', picture: 'star' },
    ],
    question: { prompt: 'Where did the bell fall?', choices: ['in the mud', 'in a box', 'on a bed'], answer: 'in the mud' },
  }),
  story(EN, 'u8', {
    id: 'the-shell-shop',
    title: 'The Shell Shop',
    heartWords: ['the', 'a', 'is', 'to'],
    pages: [
      { text: 'Mum has a shell shop.', picture: 'fish' },
      { text: 'Josh can sell shells.', picture: 'fish' },
      { text: 'A fish shell is a big hit.', picture: 'fish' },
      { text: 'Josh wishes to get a red shell.', picture: 'fish' },
      { text: 'Mum gets him a red shell. Josh is glad.', picture: 'fish' },
    ],
    question: { prompt: 'What does Mum sell?', choices: ['shells', 'fish', 'hats'], answer: 'shells' },
  }),
  story(EN, 'u9', {
    id: 'chet-and-the-chick',
    title: 'Chet and the Chick',
    heartWords: ['the', 'a', 'is'],
    pages: [
      { text: 'Chet has a chick.', picture: 'nest' },
      { text: 'The chick pecks at Chet’s chips.', picture: 'nest' },
      { text: 'Chet gets a big lunch.', picture: 'apple' },
      { text: 'Chet and the chick munch and munch. Yum!', picture: 'apple' },
    ],
    question: { prompt: 'What did the chick peck at?', choices: ['chips', 'a bell', 'a rock'], answer: 'chips' },
  }),
  story(EN, 'u11', {
    id: 'the-king-in-the-bath',
    title: 'The King in the Bath',
    heartWords: ['the', 'a', 'is', 'he'],
    pages: [
      { text: 'The king had a long song.', picture: 'star' },
      { text: 'He sang it in the bath.', picture: 'star' },
      { text: 'The pink fish in the pond can sing with him.', picture: 'fish' },
      { text: 'When the king stops, the fish think it is fun.', picture: 'fish' },
    ],
    question: { prompt: 'Where did the king sing?', choices: ['in the bath', 'on a bus', 'in a shop'], answer: 'in the bath' },
  }),
  story(EN, 'u14', {
    id: 'a-gray-day',
    title: 'A Gray Day',
    heartWords: ['the', 'a', 'is', 'they'],
    pages: [
      { text: 'It is a gray day.', picture: 'moon' },
      { text: 'Rain hits the trees.', picture: 'moon' },
      { text: 'Jay and Dee wait in the shed.', picture: 'map' },
      { text: 'Then the rain stops. They play in the mud!', picture: 'sun' },
      { text: 'Mud on feet, mud on tails, mud on the dog!', picture: 'sun' },
    ],
    question: { prompt: 'Where did Jay and Dee wait?', choices: ['in the shed', 'in a boat', 'on a bus'], answer: 'in the shed' },
  }),
  story(EN, 'u16', {
    id: 'the-goat-on-the-boat',
    title: 'The Goat on the Boat',
    heartWords: ['the', 'a', 'is', 'to', 'of', 'was'],
    pages: [
      { text: 'A goat got on a boat.', picture: 'island' },
      { text: 'The boat went to sea.', picture: 'island' },
      { text: 'The goat had a snack of oats.', picture: 'apple' },
      { text: 'Soon the moon was up. The goat slept on the deck.', picture: 'moon' },
      { text: 'Then the boat got back. Toot toot!', picture: 'island' },
    ],
    question: { prompt: 'What did the goat eat?', choices: ['oats', 'a fish', 'a bun'], answer: 'oats' },
  }),
  story(EN, 'u18', {
    id: 'the-first-bird',
    title: 'The First Bird',
    heartWords: ['the', 'a', 'is', 'she', 'to'],
    pages: [
      { text: 'A girl sees a bird.', picture: 'sun' },
      { text: 'The bird is on a fern.', picture: 'sun' },
      { text: 'It is her first bird. She turns to her mom.', picture: 'sun' },
      { text: 'Then the bird is far up in the trees.', picture: 'moon' },
    ],
    question: { prompt: 'Where did the bird sit first?', choices: ['on a fern', 'on a boat', 'on a car'], answer: 'on a fern' },
  }),

  // ── Français ───────────────────────────────────────────────────────────────
  story(FR, 'u6', {
    id: 'le-chat-de-jade',
    title: 'Le chat de Jade',
    heartWords: ['le', 'un', 'est', 'il'],
    pages: [
      { text: 'Jade a un chat.', picture: 'mat' },
      { text: 'Le chat est malade.', picture: 'mat' },
      { text: 'Jade le porte vite chez le véto.', picture: 'map' },
      { text: 'Le véto lui dit : « Repos ! »', picture: 'map' },
      { text: 'Le chat dort. Il est rétabli !', picture: 'moon' },
    ],
    question: { prompt: 'Qui est malade ?', choices: ['le chat', 'Jade', 'le véto'], answer: 'le chat' },
  }),
  story(FR, 'u7', {
    id: 'la-poule-rousse',
    title: 'La poule rousse',
    heartWords: ['la', 'le', 'une', 'est', 'elle'],
    pages: [
      { text: 'Lou a une poule rousse.', picture: 'nest' },
      { text: 'La poule picore.', picture: 'nest' },
      { text: 'La poule a disparu !', picture: 'map' },
      { text: 'Lou la cherche partout.', picture: 'map' },
      { text: 'La poule est sous le lit. Elle couve.', picture: 'nest' },
    ],
    question: { prompt: 'Où était la poule ?', choices: ['sous le lit', 'sur le toit', 'dans le pré'], answer: 'sous le lit' },
  }),
  story(FR, 'u8', {
    id: 'le-savon-de-simon',
    title: 'Le savon de Simon',
    heartWords: ['le', 'un', 'une', 'des', 'elle'],
    pages: [
      { text: 'Simon a un savon rond.', picture: 'block' },
      { text: 'Le savon mousse.', picture: 'block' },
      { text: 'Simon souffle : pff ! Des bulles !', picture: 'moon' },
      { text: 'Une bulle monte, monte, monte.', picture: 'moon' },
      { text: 'Pop ! Elle a touché le plafond.', picture: 'star' },
    ],
    question: { prompt: 'Que fait Simon avec le savon ?', choices: ['des bulles', 'un gâteau', 'un dessin'], answer: 'des bulles' },
  }),
  story(FR, 'u9', {
    id: 'le-ruban-de-manon',
    title: 'Le ruban de Manon',
    heartWords: ['le', 'la', 'un', 'est'],
    pages: [
      { text: 'Manon a un joli ruban.', picture: 'star' },
      { text: 'Le vent prend le ruban !', picture: 'sun' },
      { text: 'Le ruban vole devant la maman de Manon.', picture: 'sun' },
      { text: 'Maman attrape le ruban. Manon est contente !', picture: 'star' },
    ],
    question: { prompt: 'Qui attrape le ruban ?', choices: ['maman', 'Manon', 'le vent'], answer: 'maman' },
  }),
  story(FR, 'u10', {
    id: 'le-lapin-et-le-bateau',
    title: 'Le lapin et le bateau',
    heartWords: ['le', 'un', 'et', 'sur', 'dans'],
    pages: [
      { text: 'Un lapin a un bateau.', picture: 'island' },
      { text: 'Le bateau flotte sur le lac.', picture: 'island' },
      { text: 'Le lapin voit un poisson.', picture: 'fish' },
      { text: 'Le poisson saute dans le bateau !', picture: 'fish' },
      { text: 'Le lapin et le poisson sont amis.', picture: 'island' },
    ],
    question: { prompt: 'Où flotte le bateau ?', choices: ['sur le lac', 'dans le bain', 'sur la route'], answer: 'sur le lac' },
  }),
  story(FR, 'u10', {
    id: 'le-roi-a-froid',
    title: 'Le roi a froid',
    heartWords: ['le', 'il', 'et'],
    pages: [
      { text: 'Le roi a froid.', picture: 'moon' },
      { text: 'Il met son manteau.', picture: 'moon' },
      { text: 'Il a toujours froid.', picture: 'moon' },
      { text: 'Il met son chapeau et ses moufles.', picture: 'star' },
      { text: 'Le roi boit du chocolat chaud. Il a chaud !', picture: 'sun' },
    ],
    question: { prompt: 'Que boit le roi ?', choices: ['du chocolat chaud', 'du lait', 'de l’eau'], answer: 'du chocolat chaud' },
  }),
  story(FR, 'u11', {
    id: 'le-vrai-tresor',
    title: 'Le vrai trésor',
    heartWords: ['le', 'la', 'un', 'une', 'des', 'elle', 'dans'],
    pages: [
      { text: 'Mila a une carte.', picture: 'map' },
      { text: 'La carte montre un trésor.', picture: 'map' },
      { text: 'Mila marche dans le bois.', picture: 'map' },
      { text: 'Elle trouve un coffre sous un sapin.', picture: 'block' },
      { text: 'Dans le coffre : des photos de sa famille. Quel trésor !', picture: 'star' },
    ],
    question: { prompt: 'Que trouve Mila dans le coffre ?', choices: ['des photos', 'de l’or', 'des bonbons'], answer: 'des photos' },
  }),
  story(FR, 'u11', {
    id: 'l-agneau-perdu',
    title: 'L’agneau perdu',
    heartWords: ['le', 'un', 'il'],
    pages: [
      { text: 'Un agneau a perdu sa maman.', picture: 'lama' },
      { text: 'Il crie : bè, bè !', picture: 'lama' },
      { text: 'Un chat lui montre le chemin.', picture: 'map' },
      { text: 'Il retrouve sa maman. Quelle joie !', picture: 'lama' },
    ],
    question: { prompt: 'Qui montre le chemin ?', choices: ['un chat', 'un lapin', 'le roi'], answer: 'un chat' },
  }),

  // ── Español ────────────────────────────────────────────────────────────────
  story(ES, 'u5', {
    id: 'tito-y-el-pato',
    title: 'Tito y el pato',
    heartWords: ['el', 'la', 'un', 'y'],
    pages: [
      { text: 'Tito tiene un pato.', picture: 'island' },
      { text: 'El pato nada.', picture: 'island' },
      { text: 'Tito pasea al pato.', picture: 'map' },
      { text: 'El pato pisa la sopa.', picture: 'pan' },
      { text: '¡Pato, no!', picture: 'pan' },
    ],
    question: { prompt: '¿Qué pisa el pato?', choices: ['la sopa', 'la mesa', 'un dado'], answer: 'la sopa' },
  }),
  story(ES, 'u6', {
    id: 'la-vaca-paca',
    title: 'La vaca Paca',
    heartWords: ['la', 'una', 'es', 'en'],
    pages: [
      { text: 'Paca es una vaca.', picture: 'pig' },
      { text: 'Paca come pasto.', picture: 'pig' },
      { text: 'Paca toma una siesta en la cama.', picture: 'moon' },
      { text: '¡La vaca en la cama!', picture: 'moon' },
      { text: 'Mamá se tapa la boca.', picture: 'moon' },
    ],
    question: { prompt: '¿Dónde toma la siesta Paca?', choices: ['en la cama', 'en el lago', 'en la mesa'], answer: 'en la cama' },
  }),
  story(ES, 'u7', {
    id: 'el-perro-de-rosa',
    title: 'El perro de Rosa',
    heartWords: ['el', 'la', 'un', 'una', 'de'],
    pages: [
      { text: 'Rosa tiene un perro.', picture: 'sun' },
      { text: 'El perro corre a la loma.', picture: 'map' },
      { text: 'Rosa sube a la loma.', picture: 'map' },
      { text: 'El perro ve una rana.', picture: 'island' },
      { text: '¡La rana salta al río! El perro no nada. ¡Rosa ríe!', picture: 'island' },
    ],
    question: { prompt: '¿Qué ve el perro?', choices: ['una rana', 'un pato', 'un gato'], answer: 'una rana' },
  }),
  story(ES, 'u8', {
    id: 'el-jugo-de-juana',
    title: 'El jugo de Juana',
    heartWords: ['el', 'la', 'de'],
    pages: [
      { text: 'Juana toma jugo.', picture: 'apple' },
      { text: 'Su gato Tomás juega.', picture: 'mat' },
      { text: 'El gato tira el jugo.', picture: 'apple' },
      { text: '¡El jugo moja la mesa!', picture: 'apple' },
      { text: 'Juana seca la mesa. Tomás ronronea.', picture: 'mat' },
    ],
    question: { prompt: '¿Quién tira el jugo?', choices: ['el gato', 'Juana', 'mamá'], answer: 'el gato' },
  }),
  story(ES, 'u9', {
    id: 'la-llama-y-el-nino',
    title: 'La llama y el niño',
    heartWords: ['el', 'la', 'un', 'una', 'y', 'con'],
    pages: [
      { text: 'Un niño ve una llama.', picture: 'lama' },
      { text: 'La llama tiene lana.', picture: 'lama' },
      { text: 'El niño le da leche a la llama.', picture: 'lama' },
      { text: '¡A la llama no le gusta la leche!', picture: 'lama' },
      { text: 'La llama come pasto con el niño.', picture: 'lama' },
    ],
    question: { prompt: '¿Qué tiene la llama?', choices: ['lana', 'leche', 'un coche'], answer: 'lana' },
  }),
  story(ES, 'u10', {
    id: 'el-zorro-y-el-queso',
    title: 'El zorro y el queso',
    heartWords: ['el', 'un', 'una', 'y', 'en', 'muy'],
    pages: [
      { text: 'Un zorro ve un queso.', picture: 'melon' },
      { text: 'El queso está en una mesa.', picture: 'melon' },
      { text: 'El zorro salta muy alto.', picture: 'star' },
      { text: 'El zorro toca el queso. El queso cae al suelo.', picture: 'melon' },
      { text: 'Un ratón se lo lleva. ¡Qué rápido!', picture: 'melon' },
    ],
    question: { prompt: '¿Quién se lleva el queso?', choices: ['un ratón', 'el zorro', 'un pato'], answer: 'un ratón' },
  }),

  // ── Português ──────────────────────────────────────────────────────────────
  story(PT, 'u5', {
    id: 'a-fada-e-o-bode',
    title: 'A fada e o bode',
    heartWords: ['a', 'o', 'um', 'uma', 'e'],
    pages: [
      { text: 'A fada voa.', picture: 'star' },
      { text: 'A fada vê um bode.', picture: 'pig' },
      { text: 'O bode pula.', picture: 'pig' },
      { text: 'A fada dá uma bala ao bode.', picture: 'star' },
      { text: 'O bode bale: bééé!', picture: 'pig' },
    ],
    question: { prompt: 'O que a fada dá ao bode?', choices: ['uma bala', 'uma luva', 'um dado'], answer: 'uma bala' },
  }),
  story(PT, 'u6', {
    id: 'o-rato-e-o-sapo',
    title: 'O rato e o sapo',
    heartWords: ['o', 'e'],
    pages: [
      { text: 'O rato mora ao lado do sapo.', picture: 'island' },
      { text: 'O sapo pula.', picture: 'island' },
      { text: 'O rato pula alto.', picture: 'island' },
      { text: 'O sapo pula mais alto!', picture: 'star' },
      { text: 'O rato ri. O sapo ri.', picture: 'sun' },
    ],
    question: { prompt: 'Quem pula mais alto?', choices: ['o sapo', 'o rato', 'a fada'], answer: 'o sapo' },
  }),
  story(PT, 'u7', {
    id: 'o-galo-e-a-gata',
    title: 'O galo e a gata',
    heartWords: ['o', 'a', 'e', 'de'],
    pages: [
      { text: 'O galo acorda a gata.', picture: 'sun' },
      { text: 'A gata come a sopa.', picture: 'pan' },
      { text: 'O galo pousa no colo da gata.', picture: 'mat' },
      { text: 'A gata dorme de novo. O galo cala.', picture: 'moon' },
    ],
    question: { prompt: 'Quem acorda a gata?', choices: ['o galo', 'o rato', 'a fada'], answer: 'o galo' },
  }),
  story(PT, 'u8', {
    id: 'o-xale-de-zaza',
    title: 'O xale de Zazá',
    heartWords: ['o', 'a', 'um', 'é', 'de'],
    pages: [
      { text: 'A zebra Zazá usa um xale.', picture: 'star' },
      { text: 'O xale é azul.', picture: 'star' },
      { text: 'Zazá vai ao lago.', picture: 'island' },
      { text: 'Ela vê um jacaré.', picture: 'island' },
      { text: 'O jacaré gosta do xale azul! Zazá dá o xale ao jacaré.', picture: 'star' },
    ],
    question: { prompt: 'De que cor é o xale?', choices: ['azul', 'rosa', 'verde'], answer: 'azul' },
  }),
  story(PT, 'u9', {
    id: 'a-galinha-e-a-chuva',
    title: 'A galinha e a chuva',
    heartWords: ['a', 'e', 'os', 'com', 'muito'],
    pages: [
      { text: 'Chove muito.', picture: 'moon' },
      { text: 'A galinha olha a chuva.', picture: 'nest' },
      { text: 'A galinha cobre os filhotes com a asa.', picture: 'nest' },
      { text: 'Debaixo da asa, nada molha.', picture: 'nest' },
      { text: 'Piu, piu, piu!', picture: 'nest' },
    ],
    question: { prompt: 'Com o que a galinha cobre os filhotes?', choices: ['com a asa', 'com um xale', 'com uma folha'], answer: 'com a asa' },
  }),
  story(PT, 'u10', {
    id: 'o-cao-e-o-aviao',
    title: 'O cão e o avião',
    heartWords: ['o', 'a', 'um', 'e', 'é', 'para'],
    pages: [
      { text: 'Totó é um cão.', picture: 'sun' },
      { text: 'Totó vê um avião.', picture: 'sun' },
      { text: 'O avião voa alto.', picture: 'sun' },
      { text: 'Totó corre e late: au, au!', picture: 'sun' },
      { text: 'O avião some. Totó volta para o colo da irmã.', picture: 'moon' },
    ],
    question: { prompt: 'O que Totó vê?', choices: ['um avião', 'um pássaro', 'uma pipa'], answer: 'um avião' },
  }),
];
