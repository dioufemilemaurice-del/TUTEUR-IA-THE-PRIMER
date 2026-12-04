import type { BktParams, Locale, SkillDefinition } from '../types';
import type { GraphemeInfo, PictureId } from './content';

/**
 * LEON reading programmes, v2 — English (continued), French (continued),
 * Spanish and Brazilian Portuguese.
 *
 * Each programme is a sequence of units. A unit teaches a few new
 * grapheme–sound correspondences, then decoding practice with words that use
 * ONLY what has been taught so far (enforced by tests/core/programme.test.ts),
 * plus "heart words" learned by sight.
 *
 * The orders, word lists and wording are original to LEON, written from the
 * general principles of systematic phonics (frequent, easy-to-say sounds
 * first; real words as early as possible; one new difficulty at a time). No
 * third-party scope and sequence is copied. Spanish, Portuguese and the French
 * extension are drafts that need review by a native-speaking reading
 * specialist before release (docs/CURRICULUM.md).
 *
 * The `say` strings are what the synthetic voice speaks for an isolated
 * sound. They are approximations: production needs recorded phoneme audio.
 */

interface G {
  g: string;
  ph: string;
  say: string;
  key: string;
  pic?: PictureId;
}

export interface ProgrammeUnit {
  id: string;
  title: { name: string; objective: string };
  graphemes: G[];
  /** Space-separated decodable words, all using taught graphemes only. */
  words: string;
}

export interface Programme {
  locale: Locale;
  prefix: string;
  /** First stage number for generated skills (after the hand-written v1 skills). */
  stageStart: number;
  /** Skills the first unit depends on (the end of the v1 sequence), if any. */
  entry: string[];
  /** Graphemes already taught by the v1 skills, so words can use them. */
  known: G[];
  units: ProgrammeUnit[];
  /** Heart words in groups of 4–5, introduced gradually. */
  heartWords: string[][];
  heartTitle: (words: string[]) => string;
  letterTitle: (g: string) => string;
  decodeTitle: (unitName: string) => string;
}

const g = (gr: string, ph: string, say: string, key: string, pic?: PictureId): G => ({ g: gr, ph, say, key, pic });

// ── English (after m a s t p i n) ───────────────────────────────────────────
const EN: Programme = {
  locale: 'en-US',
  prefix: 'en',
  stageStart: 20,
  entry: ['en.dec.cvc-short-i'],
  known: [
    g('m', '/m/', 'mmmm', 'moon', 'moon'), g('a', '/æ/', 'aah', 'apple', 'apple'), g('s', '/s/', 'sssss', 'sun', 'sun'),
    g('t', '/t/', 't', 'top', 'top'), g('p', '/p/', 'p', 'pig', 'pig'), g('i', '/ɪ/', 'ih', 'itch', 'pin'), g('n', '/n/', 'nnnn', 'nest', 'nest'),
  ],
  units: [
    { id: 'u1', title: { name: 'c, o, d', objective: 'short o; c and d' }, graphemes: [g('c', '/k/', 'k', 'cat'), g('o', '/ɒ/', 'oh', 'octopus'), g('d', '/d/', 'd', 'dot')], words: 'cat cap can cot cod dot dip did dim mad pad sad pod pot top mop not nod tan tin dad mom and on pan nap tap pat tip sip spit mist' },
    { id: 'u2', title: { name: 'g, h, u', objective: 'short u; g and h' }, graphemes: [g('g', '/g/', 'g', 'goat'), g('h', '/h/', 'h', 'hat'), g('u', '/ʌ/', 'uh', 'up', 'sun')], words: 'gum gut hug hut hum hop hot hat hid him mug nut pug sun cup cut dug tug pig dig got hog mud gas hip hit dog sum pup gap' },
    { id: 'u3', title: { name: 'b, e, f, r', objective: 'short e; b, f, r' }, graphemes: [g('b', '/b/', 'b', 'bat'), g('e', '/ɛ/', 'eh', 'egg'), g('f', '/f/', 'ffff', 'fish', 'fish'), g('r', '/r/', 'rrrr', 'red')], words: 'bed bet red rat rug rub fun fan fig fit bag bat bib bus fed men net pen ten pet set hen beg rib rob bun big bud but fog fin bin rid rest best' },
    { id: 'u4', title: { name: 'l, k, ck', objective: 'l, k and the ck spelling' }, graphemes: [g('l', '/l/', 'llll', 'leg'), g('k', '/k/', 'k', 'kite'), g('ck', '/k/', 'k', 'duck')], words: 'lab lap lid lip log lot leg let kid kit kin back sock duck pick kick lock neck rock luck lost lamp land lift belt milk tuck pack sick lick' },
    { id: 'u5', title: { name: 'j, w, v, x', objective: 'j, w, v, x' }, graphemes: [g('j', '/dʒ/', 'j', 'jam'), g('w', '/w/', 'w', 'web'), g('v', '/v/', 'vvvv', 'van'), g('x', '/ks/', 'ks', 'box')], words: 'jam jet jog jug web wet wig win van vet vat box fox fix mix six wax job jab wag went wind vest next tax' },
    { id: 'u6', title: { name: 'y, z, qu', objective: 'y, z and qu' }, graphemes: [g('y', '/j/', 'y', 'yes'), g('z', '/z/', 'zzzz', 'zip'), g('qu', '/kw/', 'kw', 'queen')], words: 'yes yet yam yak zip zap zest quit quiz quick quack yum yap zigzag quilt quest' },
    { id: 'u7', title: { name: 'ss, ff, ll, zz', objective: 'double letters at the end of a word say one sound' }, graphemes: [g('ss', '/s/', 'sssss', 'kiss'), g('ff', '/f/', 'ffff', 'puff'), g('ll', '/l/', 'llll', 'bell'), g('zz', '/z/', 'zzzz', 'buzz')], words: 'mess miss kiss boss puff cuff huff bell fell hill doll fill well buzz fizz hiss less pass off cliff tell spell will jazz' },
    { id: 'u8', title: { name: 'sh', objective: 'two letters, one sound: sh' }, graphemes: [g('sh', '/ʃ/', 'shhh', 'ship', 'fish')], words: 'ship shop shut fish dish wish cash rush shed shell shin shot mash gush shelf fresh flash' },
    { id: 'u9', title: { name: 'ch, tch', objective: 'ch and tch' }, graphemes: [g('ch', '/tʃ/', 'ch', 'chip'), g('tch', '/tʃ/', 'ch', 'catch')], words: 'chip chop chin chat much rich such check catch match itch chest chess chick lunch munch bench pitch fetch' },
    { id: 'u10', title: { name: 'th', objective: 'th' }, graphemes: [g('th', '/θ/', 'thhh', 'thin')], words: 'this that them then thin with bath math moth path thick thud cloth tenth fifth' },
    { id: 'u11', title: { name: 'wh, ng, nk', objective: 'wh, ng and nk' }, graphemes: [g('wh', '/w/', 'w', 'whale'), g('ng', '/ŋ/', 'ng', 'ring'), g('nk', '/ŋk/', 'nk', 'pink')], words: 'when whip which ring sing king long song bank pink sink think whiz wing bring strong drink honk thank' },
    { id: 'u12', title: { name: 'blends', objective: 'two consonants side by side, each heard' }, graphemes: [], words: 'stop step spin flag frog clap crab drum grin plum slip snap swim trip plan trap brick crisp frost twins slept' },
    { id: 'u13', title: { name: 'ee, ea', objective: 'long e spelled ee and ea' }, graphemes: [g('ee', '/iː/', 'ee', 'tree'), g('ea', '/iː/', 'ee', 'sea')], words: 'see bee tree feet keep green sea tea eat read leaf seat sheep sleep queen teeth beach peach dream' },
    { id: 'u14', title: { name: 'ai, ay', objective: 'long a spelled ai and ay' }, graphemes: [g('ai', '/eɪ/', 'ay', 'rain'), g('ay', '/eɪ/', 'ay', 'day')], words: 'rain tail wait paint day play say way stay gray train snail chain spray clay' },
    { id: 'u15', title: { name: 'oa, ow', objective: 'long o spelled oa and ow' }, graphemes: [g('oa', '/oʊ/', 'oh', 'boat'), g('ow', '/oʊ/', 'oh', 'snow')], words: 'boat coat road goat soap snow grow show slow toast float throw blow' },
    { id: 'u16', title: { name: 'oo', objective: 'oo as in moon' }, graphemes: [g('oo', '/uː/', 'oo', 'moon', 'moon')], words: 'moon food pool zoo soon room boot cool spoon broom tooth roof' },
    { id: 'u17', title: { name: 'ar, or', objective: 'r-controlled ar and or' }, graphemes: [g('ar', '/ɑr/', 'ar', 'star', 'star'), g('or', '/ɔr/', 'or', 'fork')], words: 'car star far park farm corn fork horn short storm shark card yarn sport torn north' },
    { id: 'u18', title: { name: 'er, ir, ur', objective: 'er, ir and ur all say the same sound' }, graphemes: [g('er', '/ɜr/', 'er', 'her'), g('ir', '/ɜr/', 'er', 'bird'), g('ur', '/ɜr/', 'er', 'turn')], words: 'her fern bird girl first turn burn hurt fur skirt shirt church dirt burst perch' },
  ],
  heartWords: [['the', 'a', 'is', 'to'], ['I', 'you', 'he', 'she', 'we'], ['was', 'said', 'of', 'my'], ['are', 'they', 'do', 'what', 'where']],
  heartTitle: (w) => `Heart words: ${w.join(', ')}`,
  letterTitle: (x) => `The letters "${x}" and their sound`,
  decodeTitle: (u) => `Read words with ${u}`,
};

// ── French (after a i l m) ──────────────────────────────────────────────────
const FR: Programme = {
  locale: 'fr-FR',
  prefix: 'fr',
  stageStart: 20,
  entry: ['fr.dec.mots'],
  known: [g('a', '/a/', 'aaa', 'ananas', 'pineapple'), g('i', '/i/', 'iii', 'île', 'island'), g('l', '/l/', 'lll', 'lune', 'moon'), g('m', '/m/', 'mmm', 'melon', 'melon')],
  units: [
    { id: 'u1', title: { name: 'o, u, r', objective: 'les voyelles o et u, la consonne r' }, graphemes: [g('o', '/o/', 'ooo', 'moto'), g('u', '/y/', 'uuu', 'lune', 'moon'), g('r', '/ʁ/', 'rrr', 'rat')], words: 'mur mal ami lama mimi moral lu mari rira lira mural Lola' },
    { id: 'u2', title: { name: 'é, s, n', objective: 'é, s et n' }, graphemes: [g('é', '/e/', 'é', 'été'), g('s', '/s/', 'sss', 'soleil', 'sun'), g('n', '/n/', 'nnn', 'nid', 'nest')], words: 'né nu nul salé numéro Léna sali salami rasé rusé usé' },
    { id: 'u3', title: { name: 't, p, è', objective: 't, p et è' }, graphemes: [g('t', '/t/', 'te', 'tortue'), g('p', '/p/', 'pe', 'papa'), g('è', '/ɛ/', 'è', 'mère')], words: 'papa tata pépé tapir tutu pur tir épi papi tapé pilé tiré été' },
    { id: 'u4', title: { name: 'd, v, f', objective: 'd, v et f' }, graphemes: [g('d', '/d/', 'de', 'dé'), g('v', '/v/', 'vvv', 'vélo'), g('f', '/f/', 'fff', 'fusée')], words: 'vélo dé fil dodo fumé défilé avalé midi défi dodu ravi vif adoré' },
    { id: 'u5', title: { name: 'e, ch, j, b', objective: 'e, ch, j et b' }, graphemes: [g('e', '/ə/', 'eu', 'cheval'), g('ch', '/ʃ/', 'chhh', 'chat'), g('j', '/ʒ/', 'jjj', 'judo'), g('b', '/b/', 'be', 'bébé')], words: 'cheval bébé judo chéri bobo bol chemise jupe robe bulle jolie barbe biche' },
    { id: 'u6', title: { name: 'c, g, z', objective: 'c et g devant a, o, u ; z' }, graphemes: [g('c', '/k/', 'ke', 'café'), g('g', '/g/', 'gue', 'gâteau'), g('z', '/z/', 'zzz', 'zèbre')], words: 'café cola zéro zébu gala carotte colle gare cube figure' },
    { id: 'u7', title: { name: 'ou', objective: 'deux lettres, un son : ou' }, graphemes: [g('ou', '/u/', 'ou', 'loup')], words: 'joujou bijou moulu fou cou sou mou loupe soupe roue boule douze route' },
    { id: 'u8', title: { name: 'on', objective: 'le son on' }, graphemes: [g('on', '/ɔ̃/', 'on', 'mouton')], words: 'bonbon mouton melon savon salon bouton ballon bonjour monde ronde cochon dragon' },
    { id: 'u9', title: { name: 'an, en', objective: 'an et en font le même son' }, graphemes: [g('an', '/ɑ̃/', 'an', 'maman'), g('en', '/ɑ̃/', 'an', 'dent')], words: 'maman ruban volcan vendu menton pantalon danse lente pente tante dimanche chanson' },
    { id: 'u10', title: { name: 'in, oi, au, eau', objective: 'in, oi, au et eau' }, graphemes: [g('in', '/ɛ̃/', 'in', 'lapin'), g('oi', '/wa/', 'oi', 'roi'), g('au', '/o/', 'ô', 'auto'), g('eau', '/o/', 'ô', 'bateau')], words: 'lapin sapin moi toi roi auto bateau chapeau jardin matin voiture poire étoile jaune chameau oiseau' },
    { id: 'u11', title: { name: 'ai, gn, ph, qu', objective: 'ai, gn, ph et qu' }, graphemes: [g('ai', '/ɛ/', 'è', 'balai'), g('gn', '/ɲ/', 'gne', 'agneau'), g('ph', '/f/', 'fff', 'photo'), g('qu', '/k/', 'ke', 'quatre')], words: 'balai vrai mai photo qui quoi agneau fraise chaise montagne dauphin phoque requin baignoire' },
  ],
  heartWords: [['le', 'la', 'un', 'une', 'et'], ['est', 'les', 'des', 'il', 'elle'], ['dans', 'sur', 'avec', 'pour']],
  heartTitle: (w) => `Mots outils : ${w.join(', ')}`,
  letterTitle: (x) => `« ${x} » et son son`,
  decodeTitle: (u) => `Lire des mots avec ${u}`,
};

// ── Spanish ─────────────────────────────────────────────────────────────────
const ES: Programme = {
  locale: 'es-ES',
  prefix: 'es',
  stageStart: 1,
  entry: [],
  known: [],
  units: [
    { id: 'u1', title: { name: 'a, e, i, o, u', objective: 'las cinco vocales y sus sonidos' }, graphemes: [g('a', '/a/', 'aaa', 'abeja'), g('e', '/e/', 'eee', 'elefante'), g('i', '/i/', 'iii', 'isla', 'island'), g('o', '/o/', 'ooo', 'oso'), g('u', '/u/', 'uuu', 'uva'), g('á', '/a/', 'aaa', 'mamá'), g('é', '/e/', 'eee', 'bebé'), g('í', '/i/', 'iii', 'maíz'), g('ó', '/o/', 'ooo', 'ratón'), g('ú', '/u/', 'uuu', 'menú')], words: '' },
    { id: 'u2', title: { name: 'm, p', objective: 'm y p con las vocales' }, graphemes: [g('m', '/m/', 'mmm', 'mano'), g('p', '/p/', 'pe', 'pato')], words: 'mamá papá mapa puma mimo pomo pipa mío mía' },
    { id: 'u3', title: { name: 's, l', objective: 's y l' }, graphemes: [g('s', '/s/', 'sss', 'sol', 'sun'), g('l', '/l/', 'lll', 'luna', 'moon')], words: 'sapo oso sopa ala mesa masa sol sala pala lupa lima Lola piso pelo palo isla malo sola' },
    { id: 'u4', title: { name: 't, d', objective: 't y d' }, graphemes: [g('t', '/t/', 'te', 'tomate'), g('d', '/d/', 'de', 'dedo')], words: 'pato tapa dedo dado todo moto sed tela dos lodo tío tía pesado toma lado tomate' },
    { id: 'u5', title: { name: 'n, f', objective: 'n y f' }, graphemes: [g('n', '/n/', 'nnn', 'nido', 'nest'), g('f', '/f/', 'fff', 'foca')], words: 'nido nota mono foto fama fila uno nena fino mano luna piano enano sonido' },
    { id: 'u6', title: { name: 'b, v, c', objective: 'b y v suenan igual; c con a, o, u' }, graphemes: [g('b', '/b/', 'be', 'bota'), g('v', '/b/', 'be', 'vaca'), g('c', '/k/', 'ke', 'casa')], words: 'bota beso vaca vela cama casa coco cuna boca bebé cubo lobo foca bonito nube vaso cola abuelo uva' },
    { id: 'u7', title: { name: 'r, rr', objective: 'r suave y r fuerte' }, graphemes: [g('r', '/ɾ/', 'r', 'pera'), g('rr', '/r/', 'rrr', 'perro')], words: 'rosa pera toro loro perro carro burro rana ratón rata torre tierra barco flor árbol mar' },
    { id: 'u8', title: { name: 'j, g', objective: 'j; g con a, o, u' }, graphemes: [g('j', '/x/', 'jjj', 'jugo'), g('g', '/g/', 'gue', 'gato')], words: 'jugo ajo gato goma lago gota jabón ojo gusano jirafa jardín agua amigo tortuga' },
    { id: 'u9', title: { name: 'ñ, ll, ch', objective: 'ñ, ll y ch' }, graphemes: [g('ñ', '/ɲ/', 'ñe', 'niño'), g('ll', '/ʝ/', 'ye', 'llama'), g('ch', '/tʃ/', 'che', 'leche')], words: 'niño piña uña llama pollo calle leche noche coche ducha caballo estrella muñeca mañana chocolate' },
    { id: 'u10', title: { name: 'z, y, qu', objective: 'z, y y qu' }, graphemes: [g('z', '/θ/', 'zzz', 'zapato'), g('y', '/ʝ/', 'ye', 'yate'), g('qu', '/k/', 'ke', 'queso')], words: 'zapato taza pez yate yoyo queso paquete zorro yema manzana lápiz mayo playa pequeño máquina' },
  ],
  heartWords: [['el', 'la', 'un', 'una', 'y'], ['es', 'de', 'en', 'los', 'las'], ['con', 'por', 'para', 'muy']],
  heartTitle: (w) => `Palabras frecuentes: ${w.join(', ')}`,
  letterTitle: (x) => `«${x}» y su sonido`,
  decodeTitle: (u) => `Leer palabras con ${u}`,
};

// ── Brazilian Portuguese ────────────────────────────────────────────────────
const PT: Programme = {
  locale: 'pt-BR',
  prefix: 'pt',
  stageStart: 1,
  entry: [],
  known: [],
  units: [
    { id: 'u1', title: { name: 'a, e, i, o, u', objective: 'as vogais e seus sons' }, graphemes: [g('a', '/a/', 'aaa', 'abelha'), g('e', '/e/', 'êêê', 'elefante'), g('i', '/i/', 'iii', 'ilha', 'island'), g('o', '/o/', 'ôôô', 'ovo'), g('u', '/u/', 'uuu', 'uva'), g('á', '/a/', 'aaa', 'sofá'), g('é', '/ɛ/', 'ééé', 'café'), g('ê', '/e/', 'êêê', 'bebê'), g('ó', '/ɔ/', 'óóó', 'avó'), g('ô', '/o/', 'ôôô', 'avô')], words: '' },
    { id: 'u2', title: { name: 'p, b', objective: 'p e b' }, graphemes: [g('p', '/p/', 'pê', 'pato'), g('b', '/b/', 'bê', 'bola')], words: 'pipa babá bebê bobo papa papai bebo' },
    { id: 'u3', title: { name: 't, d', objective: 't e d' }, graphemes: [g('t', '/t/', 'tê', 'tatu'), g('d', '/d/', 'dê', 'dado')], words: 'pato dado tatu dedo bode bota tipo data pote bebida tia tio doido' },
    { id: 'u4', title: { name: 'm, n', objective: 'm e n' }, graphemes: [g('m', '/m/', 'mmm', 'mão'), g('n', '/n/', 'nnn', 'navio', 'nest')], words: 'mapa nada mimo menina banana tomate Nina meta menino nome moeda medo nabo' },
    { id: 'u5', title: { name: 'f, v, l', objective: 'f, v e l' }, graphemes: [g('f', '/f/', 'fff', 'fada'), g('v', '/v/', 'vvv', 'vaca'), g('l', '/l/', 'lll', 'lua', 'moon')], words: 'fada uva lua vela bola fila luva fivela lata lobo leite leve bolo' },
    { id: 'u6', title: { name: 's, r', objective: 's e r' }, graphemes: [g('s', '/s/', 'sss', 'sol', 'sun'), g('r', '/ɾ/', 'r', 'arara')], words: 'sapo sala sino roda rato rua arara sopa rosa sapato sorvete rio pera mesa areia' },
    { id: 'u7', title: { name: 'c, g', objective: 'c e g antes de a, o, u' }, graphemes: [g('c', '/k/', 'kê', 'copo'), g('g', '/g/', 'guê', 'gato')], words: 'cola gato gola copo cubo galo camelo coco cama casa gota cabelo fogo amigo' },
    { id: 'u8', title: { name: 'j, x, z', objective: 'j, x e z' }, graphemes: [g('j', '/ʒ/', 'jjj', 'janela'), g('x', '/ʃ/', 'xxx', 'xale'), g('z', '/z/', 'zzz', 'zebra')], words: 'janela jacaré zero azul xale jipe caixa peixe beijo azeite luz voz jogo' },
    { id: 'u9', title: { name: 'ch, lh, nh', objective: 'duas letras, um som: ch, lh, nh' }, graphemes: [g('ch', '/ʃ/', 'xxx', 'chave'), g('lh', '/ʎ/', 'lhe', 'olho'), g('nh', '/ɲ/', 'nhe', 'ninho', 'nest')], words: 'chave chuva olho filho ninho unha banho galinha chapéu chocolate folha abelha vinho minhoca coelho' },
    { id: 'u10', title: { name: 'ão, ã, ss, rr, qu', objective: 'ão, ã, ss, rr e qu' }, graphemes: [g('ão', '/ɐ̃w̃/', 'ão', 'mão'), g('ã', '/ɐ̃/', 'ã', 'lã'), g('ss', '/s/', 'sss', 'osso'), g('rr', '/x/', 'rrr', 'carro'), g('qu', '/k/', 'kê', 'quilo')], words: 'mão pão cão irmã lã avião osso carro burro quilo leão balão pássaro terra queijo pequeno fogão' },
  ],
  heartWords: [['o', 'a', 'um', 'uma', 'e'], ['é', 'de', 'em', 'os', 'as'], ['com', 'para', 'não', 'muito']],
  heartTitle: (w) => `Palavras frequentes: ${w.join(', ')}`,
  letterTitle: (x) => `«${x}» e seu som`,
  decodeTitle: (u) => `Ler palavras com ${u}`,
};

export const PROGRAMMES: Programme[] = [EN, FR, ES, PT];

/** Every grapheme a programme can show, in teaching order. */
export function inventory(p: Programme): G[] {
  return [...p.known, ...p.units.flatMap((u) => u.graphemes)];
}

/**
 * Split a word into graphemes with greedy longest match over an inventory.
 * Returns null if a letter is not covered. Case is kept for display.
 */
export function segment(word: string, graphemes: string[]): string[] | null {
  const set = new Set(graphemes.map((x) => x.toLowerCase()));
  const maxLen = Math.max(...[...set].map((x) => x.length));
  const out: string[] = [];
  let i = 0;
  while (i < word.length) {
    let hit = '';
    for (let l = Math.min(maxLen, word.length - i); l > 0; l--) {
      const piece = word.slice(i, i + l);
      if (set.has(piece.toLowerCase())) {
        hit = piece;
        break;
      }
    }
    if (!hit) return null;
    out.push(hit);
    i += hit.length;
  }
  return out;
}

const BKT_LETTER: BktParams = { pInit: 0.15, pLearn: 0.25, pSlip: 0.1, pGuess: 0.33 };
const BKT_DECODE: BktParams = { pInit: 0.05, pLearn: 0.2, pSlip: 0.1, pGuess: 0.33 };
const BKT_HEART: BktParams = { pInit: 0.1, pLearn: 0.3, pSlip: 0.1, pGuess: 0.33 };

export const letterSkillId = (p: Programme, gr: string) => `${p.prefix}.ls.${gr}`;
export const decodeSkillId = (p: Programme, unit: string) => `${p.prefix}.dec.${unit}`;
export const heartSkillId = (p: Programme, i: number) => `${p.prefix}.hw.${i + 1}`;

/** Generated skill definitions for one programme. */
export function programmeSkills(p: Programme): SkillDefinition[] {
  const out: SkillDefinition[] = [];
  let stage = p.stageStart;
  let previous = p.entry;
  p.units.forEach((u, ui) => {
    const letters = u.graphemes.map((x) => {
      const s: SkillDefinition = {
        id: letterSkillId(p, x.g),
        subject: 'reading',
        locale: p.locale,
        title: p.letterTitle(x.g),
        objective: `Given "${x.g}", the child recognises its sound ${x.ph} (as in "${x.key}") without a model.`,
        prerequisites: previous,
        stage,
        activities: ['hear-and-find-letter', 'sound-to-picture'],
        typicalErrors: ['letter-name-instead-of-sound', 'visual-confusion'],
        alternativeExplanations: ['keyword-picture', 'stretch-the-sound'],
        mastery: { pKnown: 0.9, minIndependentCorrect: 3 },
        reviewIntervalDays: 2,
        bkt: BKT_LETTER,
      };
      return s;
    });
    out.push(...letters);
    if (letters.length) stage += 1;
    const after = letters.length ? letters.map((l) => l.id) : previous;
    if (u.words.trim()) {
      const dec: SkillDefinition = {
        id: decodeSkillId(p, u.id),
        subject: 'reading',
        locale: p.locale,
        title: p.decodeTitle(u.title.name),
        objective: `Reads, by blending, new words that use only taught sounds (${u.title.objective}).`,
        prerequisites: after,
        stage,
        activities: ['find-the-word-from-sounds', 'read-aloud'],
        typicalErrors: ['guess-from-first-letter', 'drops-final-sound'],
        alternativeExplanations: ['sound-slide', 'build-the-word'],
        mastery: { pKnown: 0.9, minIndependentCorrect: 4 },
        reviewIntervalDays: 3,
        bkt: BKT_DECODE,
      };
      out.push(dec);
      stage += 1;
      previous = [dec.id];
    } else {
      previous = after;
    }
    // A heart-word group after every third unit.
    const hw = Math.floor((ui + 1) / 3) - 1;
    if ((ui + 1) % 3 === 0 && p.heartWords[hw]) {
      out.push({
        id: heartSkillId(p, hw),
        subject: 'reading',
        locale: p.locale,
        title: p.heartTitle(p.heartWords[hw]!),
        objective: `Recognises by sight: ${p.heartWords[hw]!.join(', ')}`,
        prerequisites: previous,
        stage,
        activities: ['find-the-word-you-hear'],
        typicalErrors: ['confuses-similar-words'],
        alternativeExplanations: ['look-say-spell'],
        mastery: { pKnown: 0.9, minIndependentCorrect: 3 },
        reviewIntervalDays: 3,
        bkt: BKT_HEART,
      });
      stage += 1;
    }
  });
  return out;
}

export function programmeFor(locale: Locale): Programme | undefined {
  return PROGRAMMES.find((p) => p.locale === locale);
}

/** Grapheme → sound info for a locale, for blending and explanations. */
export function graphemeTable(locale: Locale): Record<string, GraphemeInfo> {
  const p = programmeFor(locale);
  const table: Record<string, GraphemeInfo> = {};
  if (!p) return table;
  for (const x of inventory(p)) {
    table[x.g] = { grapheme: x.g, phoneme: x.ph, say: x.say, keyword: x.key, picture: x.pic, kind: /^[aeiouáéíóúâêôãõèy]/.test(x.g) && x.g !== 'y' ? 'vowel' : 'consonant', continuous: x.say.length > 2 };
  }
  return table;
}

/** Words of a decode skill, segmented. */
export function wordsFor(skillId: string): { word: string; graphemes: string[] }[] {
  for (const p of PROGRAMMES) {
    const u = p.units.find((x) => decodeSkillId(p, x.id) === skillId);
    if (!u) continue;
    const inv = inventory(p).map((x) => x.g);
    return u.words.split(/\s+/).filter(Boolean).map((w) => ({ word: w, graphemes: segment(w, inv) ?? [...w] }));
  }
  return [];
}

export function heartWordsFor(skillId: string): string[] {
  for (const p of PROGRAMMES) {
    const i = p.heartWords.findIndex((_, k) => heartSkillId(p, k) === skillId);
    if (i >= 0) return p.heartWords[i]!;
  }
  return [];
}

/** All words taught up to and including a decode unit (for distractors). */
export function wordPool(locale: Locale): string[] {
  const p = programmeFor(locale);
  return p ? p.units.flatMap((u) => u.words.split(/\s+/).filter(Boolean)) : [];
}

/**
 * What a decodable text may use once a decode skill is reached: the letters
 * of every grapheme taught up to that unit, and the heart words met so far.
 * Used to check stories, including any a model writes (server/src/story.ts).
 */
export function allowedFor(skillId: string): { locale: Locale; letters: string[]; heartWords: string[] } | null {
  for (const p of PROGRAMMES) {
    const idx = p.units.findIndex((u) => decodeSkillId(p, u.id) === skillId);
    if (idx < 0) continue;
    const graphemes = [...p.known, ...p.units.slice(0, idx + 1).flatMap((u) => u.graphemes)].map((x) => x.g);
    const groups = Math.max(1, Math.floor((idx + 1) / 3));
    return { locale: p.locale, letters: [...new Set(graphemes.join(''))], heartWords: p.heartWords.slice(0, groups).flat() };
  }
  return null;
}
