import type { LearnerMemory } from '../memory/schema';
import { tr, type Locale } from '../types';

/**
 * Leon's Island (product bible §1, §3): the world the child explores, the
 * story chapters, and the étincelles (sparks) economy.
 *
 * Rules (non-negotiable 7, docs/DECISIONS.md D-022):
 * - Sparks reward effort: a finished lesson and every answered question earn
 *   them, right or wrong. An unsure microphone result earns nothing and costs
 *   nothing.
 * - Everything is derived from recorded episodes, so sparks can never be lost,
 *   and nothing expires. No streaks, no timers, no random boxes.
 * - Sparks buy decorations for Leon's house. They are never sold for money.
 */

type L4 = { en: string; fr: string; es: string; pt: string };

export interface Place {
  id: 'village' | 'forest' | 'library' | 'workshop' | 'house' | 'lighthouse' | 'stage' | 'harbour' | 'beach';
  name: L4;
  /** Finished lessons needed to open this place. */
  opensAfter: number;
  /** Position on the 360×300 island map. */
  x: number;
  y: number;
}

export const PLACES: Place[] = [
  { id: 'house', name: { en: 'Leon’s House', fr: 'La maison de Léon', es: 'La casa de Leon', pt: 'A casa do Leon' }, opensAfter: 0, x: 180, y: 190 },
  { id: 'village', name: { en: 'Village of Sounds', fr: 'Le village des sons', es: 'El pueblo de los sonidos', pt: 'A vila dos sons' }, opensAfter: 0, x: 92, y: 150 },
  { id: 'forest', name: { en: 'Number Forest', fr: 'La forêt des nombres', es: 'El bosque de los números', pt: 'A floresta dos números' }, opensAfter: 0, x: 270, y: 140 },
  { id: 'library', name: { en: 'Library Tree', fr: 'L’arbre-bibliothèque', es: 'El árbol biblioteca', pt: 'A árvore-biblioteca' }, opensAfter: 1, x: 150, y: 92 },
  { id: 'workshop', name: { en: 'The Workshop', fr: 'L’atelier', es: 'El taller', pt: 'A oficina' }, opensAfter: 0, x: 248, y: 228 },
  { id: 'beach', name: { en: 'Sand Beach', fr: 'La plage', es: 'La playa', pt: 'A praia' }, opensAfter: 0, x: 44, y: 208 },
  { id: 'stage', name: { en: 'The Stage', fr: 'La scène', es: 'El escenario', pt: 'O palco' }, opensAfter: 3, x: 110, y: 232 },
  { id: 'harbour', name: { en: 'The Harbour', fr: 'Le port', es: 'El puerto', pt: 'O porto' }, opensAfter: 6, x: 300, y: 250 },
  { id: 'lighthouse', name: { en: 'Lighthouse of Words', fr: 'Le phare des mots', es: 'El faro de las palabras', pt: 'O farol das palavras' }, opensAfter: 10, x: 212, y: 52 },
];

export interface Chapter {
  n: number;
  opensAfter: number;
  title: L4;
  text: L4;
}

/** An original story: the Great Hush has put the island's sounds to sleep; each lesson wakes some up. */
export const CHAPTERS: Chapter[] = [
  {
    n: 1,
    opensAfter: 0,
    title: { en: 'The Great Hush', fr: 'Le Grand Silence', es: 'El Gran Silencio', pt: 'O Grande Silêncio' },
    text: {
      en: 'One morning, the island woke up very, very quiet. The birds opened their beaks, but no sound came out. The Great Hush had put all the sounds to sleep. “We can wake them up,” said Leon. “Every time we read a sound, it comes back.”',
      fr: 'Un matin, l’île s’est réveillée toute silencieuse. Les oiseaux ouvraient le bec, mais aucun son ne sortait. Le Grand Silence avait endormi tous les sons. « On peut les réveiller, dit Léon. Chaque son qu’on lit revient. »',
      es: 'Una mañana, la isla se despertó muy, muy callada. Los pájaros abrían el pico, pero no salía ningún sonido. El Gran Silencio había dormido todos los sonidos. «Podemos despertarlos», dijo Leon. «Cada sonido que leemos vuelve.»',
      pt: 'Uma manhã, a ilha acordou muito, muito quieta. Os pássaros abriam o bico, mas nenhum som saía. O Grande Silêncio tinha feito todos os sons dormirem. “Podemos acordá-los”, disse Leon. “Cada som que lemos volta.”',
    },
  },
  {
    n: 2,
    opensAfter: 1,
    title: { en: 'The First Letterling', fr: 'Le premier Lettrin', es: 'El primer Letrín', pt: 'O primeiro Letrinho' },
    text: {
      en: 'In the Village of Sounds, a tiny creature yawned. It was a Letterling, a little letter with arms and legs. “Mmm,” it hummed. “Thank you for waking me. I make a sound. Do you want to hear it again?”',
      fr: 'Dans le village des sons, une petite créature a bâillé. C’était un Lettrin, une petite lettre avec des bras et des jambes. « Mmm, a-t-il fredonné. Merci de m’avoir réveillé. Je fais un son. Tu veux l’entendre encore ? »',
      es: 'En el pueblo de los sonidos, una criatura pequeñita bostezó. Era un Letrín, una letra con brazos y piernas. «Mmm», canturreó. «Gracias por despertarme. Yo hago un sonido. ¿Quieres oírlo otra vez?»',
      pt: 'Na vila dos sons, uma criaturinha bocejou. Era um Letrinho, uma letra com braços e pernas. “Mmm”, cantarolou. “Obrigado por me acordar. Eu faço um som. Quer ouvir de novo?”',
    },
  },
  {
    n: 3,
    opensAfter: 2,
    title: { en: 'The Number Trees', fr: 'Les arbres à nombres', es: 'Los árboles de números', pt: 'As árvores de números' },
    text: {
      en: 'In the forest, the trees had lost count of their apples. “One, two… what comes next?” asked an old tree. The Chiffrons, small round number friends, peeked out. “If you count with us, the fruit will grow back.”',
      fr: 'Dans la forêt, les arbres avaient perdu le compte de leurs pommes. « Un, deux… et après ? » demanda un vieil arbre. Les Chiffrons, de petits amis tout ronds, ont passé la tête. « Si tu comptes avec nous, les fruits repousseront. »',
      es: 'En el bosque, los árboles habían perdido la cuenta de sus manzanas. «Uno, dos… ¿y después?», preguntó un árbol viejo. Los Cifrones, amiguitos redondos, se asomaron. «Si cuentas con nosotros, la fruta volverá a crecer.»',
      pt: 'Na floresta, as árvores tinham perdido a conta das maçãs. “Um, dois… e depois?”, perguntou uma árvore velha. Os Cifrinhos, amiguinhos redondos, espiaram. “Se você contar com a gente, as frutas vão crescer de novo.”',
    },
  },
  {
    n: 4,
    opensAfter: 4,
    title: { en: 'Words Hold Hands', fr: 'Les mots se donnent la main', es: 'Las palabras se dan la mano', pt: 'As palavras dão as mãos' },
    text: {
      en: 'The Letterlings found out something wonderful. When they stood side by side and slid their sounds together, they made a word! “Mat!” they laughed. The first word on the island in a very long time.',
      fr: 'Les Lettrins ont découvert une chose merveilleuse. Quand ils se mettent côte à côte et font glisser leurs sons, ils forment un mot ! « Ami ! » ont-ils ri. Le premier mot de l’île depuis très longtemps.',
      es: 'Los Letrines descubrieron algo maravilloso. Cuando se ponían uno al lado del otro y deslizaban sus sonidos, ¡formaban una palabra! «¡Mamá!», se rieron. La primera palabra de la isla en mucho tiempo.',
      pt: 'Os Letrinhos descobriram uma coisa maravilhosa. Quando ficavam lado a lado e deslizavam os sons, formavam uma palavra! “Papa!”, riram. A primeira palavra da ilha em muito tempo.',
    },
  },
  {
    n: 5,
    opensAfter: 6,
    title: { en: 'The Library Tree Opens', fr: 'L’arbre-bibliothèque s’ouvre', es: 'El árbol biblioteca se abre', pt: 'A árvore-biblioteca se abre' },
    text: {
      en: 'Deep in the old tree there was a door no one could open. Leon knocked. “Read me a word,” whispered the door. You read it, and the door swung open: shelves and shelves of little books, waiting.',
      fr: 'Au cœur du vieil arbre, il y avait une porte que personne ne savait ouvrir. Léon a frappé. « Lis-moi un mot », a chuchoté la porte. Tu l’as lu, et la porte s’est ouverte : des étagères pleines de petits livres qui attendaient.',
      es: 'Dentro del árbol viejo había una puerta que nadie podía abrir. Leon llamó. «Léeme una palabra», susurró la puerta. Tú la leíste y la puerta se abrió: estantes y estantes de libritos esperando.',
      pt: 'Dentro da árvore velha havia uma porta que ninguém conseguia abrir. Leon bateu. “Leia uma palavra para mim”, sussurrou a porta. Você leu, e a porta se abriu: prateleiras e prateleiras de livrinhos esperando.',
    },
  },
  {
    n: 6,
    opensAfter: 9,
    title: { en: 'A Song for the Stage', fr: 'Une chanson pour la scène', es: 'Una canción para el escenario', pt: 'Uma canção para o palco' },
    text: {
      en: 'Now there were enough sounds to make music. The Letterlings climbed on the stage and clapped: one clap for each part of a word. Ba-na-na! The whole village danced.',
      fr: 'Il y avait maintenant assez de sons pour faire de la musique. Les Lettrins sont montés sur scène et ont tapé dans leurs mains : une fois pour chaque morceau de mot. Ba-na-ne ! Tout le village a dansé.',
      es: 'Ya había sonidos suficientes para hacer música. Los Letrines subieron al escenario y dieron palmas: una por cada trocito de palabra. ¡Ba-na-na! Todo el pueblo bailó.',
      pt: 'Agora havia sons suficientes para fazer música. Os Letrinhos subiram no palco e bateram palmas: uma para cada pedacinho da palavra. Ba-na-na! A vila inteira dançou.',
    },
  },
  {
    n: 7,
    opensAfter: 12,
    title: { en: 'A Boat at the Harbour', fr: 'Un bateau au port', es: 'Un barco en el puerto', pt: 'Um barco no porto' },
    text: {
      en: 'A little boat bumped into the harbour. It carried a message in a bottle, but the words were still asleep. “When we know more sounds, we can read it,” said Leon, and put the bottle on a shelf.',
      fr: 'Un petit bateau est arrivé au port. Il apportait un message dans une bouteille, mais les mots dormaient encore. « Quand on connaîtra plus de sons, on pourra le lire », a dit Léon, et il a rangé la bouteille.',
      es: 'Un barquito llegó al puerto. Traía un mensaje en una botella, pero las palabras seguían dormidas. «Cuando sepamos más sonidos, podremos leerlo», dijo Leon, y guardó la botella.',
      pt: 'Um barquinho chegou ao porto. Trazia uma mensagem numa garrafa, mas as palavras ainda dormiam. “Quando soubermos mais sons, vamos conseguir ler”, disse Leon, e guardou a garrafa.',
    },
  },
  {
    n: 8,
    opensAfter: 16,
    title: { en: 'The Message', fr: 'Le message', es: 'El mensaje', pt: 'A mensagem' },
    text: {
      en: 'Today the words in the bottle woke up. You read them one sound at a time: “Go to the lighthouse.” Leon’s eyes sparkled. “Someone is calling us.”',
      fr: 'Aujourd’hui, les mots de la bouteille se sont réveillés. Tu les as lus un son à la fois : « Va au phare. » Les yeux de Léon ont brillé. « Quelqu’un nous appelle. »',
      es: 'Hoy se despertaron las palabras de la botella. Las leíste sonido a sonido: «Ve al faro». Los ojos de Leon brillaron. «Alguien nos llama.»',
      pt: 'Hoje as palavras da garrafa acordaram. Você leu um som de cada vez: “Vá ao farol.” Os olhos do Leon brilharam. “Alguém está chamando a gente.”',
    },
  },
  {
    n: 9,
    opensAfter: 20,
    title: { en: 'The Lighthouse of Words', fr: 'Le phare des mots', es: 'El faro de las palabras', pt: 'O farol das palavras' },
    text: {
      en: 'At the top of the lighthouse sat the Great Hush. It was not angry. It was lonely: nobody had ever read it a story. So you did. Very softly, the Great Hush smiled, and its light came on.',
      fr: 'En haut du phare était assis le Grand Silence. Il n’était pas méchant. Il était seul : personne ne lui avait jamais lu d’histoire. Alors tu lui en as lu une. Tout doucement, le Grand Silence a souri, et sa lumière s’est allumée.',
      es: 'En lo alto del faro estaba el Gran Silencio. No estaba enfadado. Estaba solo: nadie le había leído nunca un cuento. Así que tú se lo leíste. Muy despacito, el Gran Silencio sonrió y su luz se encendió.',
      pt: 'No alto do farol estava o Grande Silêncio. Ele não estava bravo. Estava sozinho: ninguém nunca tinha lido uma história para ele. Então você leu. Bem devagarinho, o Grande Silêncio sorriu, e a luz do farol acendeu.',
    },
  },
  {
    n: 10,
    opensAfter: 25,
    title: { en: 'Every Night, a Story', fr: 'Chaque soir, une histoire', es: 'Cada noche, un cuento', pt: 'Toda noite, uma história' },
    text: {
      en: 'Now the lighthouse shines every night, and the Great Hush is the island’s best listener. “Will you come back and read to me?” it asks. Leon nods. There are always more words to wake.',
      fr: 'Maintenant, le phare brille chaque soir, et le Grand Silence est le meilleur auditeur de l’île. « Tu reviendras me lire une histoire ? » demande-t-il. Léon hoche la tête. Il reste toujours des mots à réveiller.',
      es: 'Ahora el faro brilla cada noche, y el Gran Silencio es el mejor oyente de la isla. «¿Volverás a leerme?», pregunta. Leon asiente. Siempre quedan palabras por despertar.',
      pt: 'Agora o farol brilha toda noite, e o Grande Silêncio é o melhor ouvinte da ilha. “Você volta para ler para mim?”, pergunta. Leon faz que sim. Sempre há mais palavras para acordar.',
    },
  },
  // ── Book 2: the Isle of Echoes ──
  {
    n: 11,
    opensAfter: 28,
    title: { en: 'A Light Far Away', fr: 'Une lumière au loin', es: 'Una luz a lo lejos', pt: 'Uma luz ao longe' },
    text: {
      en: 'One night, far out at sea, a tiny light blinked back at the lighthouse. Blink… blink-blink. “Another island!” said Leon. “It is saying hello. Shall we go and see?”',
      fr: 'Un soir, très loin sur la mer, une petite lumière a clignoté vers le phare. Clic… clic-clic. « Une autre île ! dit Léon. Elle nous dit bonjour. On va voir ? »',
      es: 'Una noche, muy lejos en el mar, una lucecita parpadeó hacia el faro. Clic… clic-clic. «¡Otra isla!», dijo Leon. «Nos está saludando. ¿Vamos a ver?»',
      pt: 'Uma noite, bem longe no mar, uma luzinha piscou para o farol. Pisca… pisca-pisca. “Outra ilha!”, disse Leon. “Ela está dizendo olá. Vamos ver?”',
    },
  },
  {
    n: 12,
    opensAfter: 31,
    title: { en: 'Ten and Ten Planks', fr: 'Dix et dix planches', es: 'Diez y diez tablas', pt: 'Dez e dez tábuas' },
    text: {
      en: 'To cross the sea, they needed a boat. The Chiffrons counted planks: ten in one pile, ten in another. “Ten and ten make twenty!” The Letterlings hammered, the Chiffrons counted, and the boat grew.',
      fr: 'Pour traverser la mer, il fallait un bateau. Les Chiffrons ont compté les planches : dix dans un tas, dix dans un autre. « Dix et dix, ça fait vingt ! » Les Lettrins tapaient, les Chiffrons comptaient, et le bateau grandissait.',
      es: 'Para cruzar el mar, necesitaban un barco. Los Cifrones contaron tablas: diez en un montón, diez en otro. «¡Diez y diez son veinte!» Los Letrines martillaban, los Cifrones contaban y el barco crecía.',
      pt: 'Para atravessar o mar, precisavam de um barco. Os Cifrinhos contaram tábuas: dez numa pilha, dez em outra. “Dez e dez são vinte!” Os Letrinhos martelavam, os Cifrinhos contavam, e o barco crescia.',
    },
  },
  {
    n: 13,
    opensAfter: 34,
    title: { en: 'The Wind of Words', fr: 'Le vent des mots', es: 'El viento de las palabras', pt: 'O vento das palavras' },
    text: {
      en: 'The boat was ready, but the sail hung still. “This is a reading wind,” said Leon. “It only blows when someone reads aloud.” You read a word, then another, and the sail filled up. Whoosh! Off they went.',
      fr: 'Le bateau était prêt, mais la voile ne bougeait pas. « C’est un vent de lecture, dit Léon. Il ne souffle que quand quelqu’un lit à voix haute. » Tu as lu un mot, puis un autre, et la voile s’est gonflée. Whoush ! C’était parti.',
      es: 'El barco estaba listo, pero la vela no se movía. «Es un viento de lectura», dijo Leon. «Solo sopla cuando alguien lee en voz alta.» Leíste una palabra, luego otra, y la vela se infló. ¡Fiuuu! Allá fueron.',
      pt: 'O barco estava pronto, mas a vela não se mexia. “É um vento de leitura”, disse Leon. “Ele só sopra quando alguém lê em voz alta.” Você leu uma palavra, depois outra, e a vela se encheu. Vuuush! Lá se foram.',
    },
  },
  {
    n: 14,
    opensAfter: 38,
    title: { en: 'The Grey Fog', fr: 'Le brouillard gris', es: 'La niebla gris', pt: 'A neblina cinza' },
    text: {
      en: 'Halfway across, a grey fog hid everything. “Don’t worry,” said Leon. “Say a sound you know.” Each sound you said lit a little lantern on the boat. Soon there were so many lanterns that the fog melted away.',
      fr: 'Au milieu de la mer, un brouillard gris a tout caché. « Pas de souci, dit Léon. Dis un son que tu connais. » Chaque son que tu disais allumait une petite lanterne sur le bateau. Bientôt, il y en avait tant que le brouillard a fondu.',
      es: 'A mitad de camino, una niebla gris lo tapó todo. «Tranquilo», dijo Leon. «Di un sonido que conozcas.» Cada sonido que decías encendía un farolito en el barco. Pronto hubo tantos farolitos que la niebla se deshizo.',
      pt: 'No meio do caminho, uma neblina cinza escondeu tudo. “Calma”, disse Leon. “Diga um som que você conhece.” Cada som que você dizia acendia uma lanterninha no barco. Logo havia tantas lanterninhas que a neblina sumiu.',
    },
  },
  {
    n: 15,
    opensAfter: 42,
    title: { en: 'The Isle of Echoes', fr: 'L’île des Échos', es: 'La isla de los Ecos', pt: 'A ilha dos Ecos' },
    text: {
      en: 'On the new island lived the Echolings, small and shy. “Hello!” said Leon. “Hello!” said the Echolings. “What is your name?” “…your name?” They could only repeat. They had never had a story of their own.',
      fr: 'Sur la nouvelle île vivaient les Échos, petits et timides. « Bonjour ! » dit Léon. « Bonjour ! » dirent les Échos. « Comment t’appelles-tu ? » « …t’appelles-tu ? » Ils ne savaient que répéter. Ils n’avaient jamais eu d’histoire à eux.',
      es: 'En la nueva isla vivían los Ecos, pequeños y tímidos. «¡Hola!», dijo Leon. «¡Hola!», dijeron los Ecos. «¿Cómo te llamas?» «…te llamas?» Solo sabían repetir. Nunca habían tenido un cuento propio.',
      pt: 'Na ilha nova moravam os Ecos, pequenos e tímidos. “Olá!”, disse Leon. “Olá!”, disseram os Ecos. “Qual é o seu nome?” “…seu nome?” Eles só sabiam repetir. Nunca tinham tido uma história só deles.',
    },
  },
  {
    n: 16,
    opensAfter: 46,
    title: { en: 'Reading Together', fr: 'Lire ensemble', es: 'Leer juntos', pt: 'Ler juntos' },
    text: {
      en: 'You opened a little book and read one line. The Echolings read it after you. Then another line, and another. Word by word, the story travelled from you to them, like a ball you pass to a friend.',
      fr: 'Tu as ouvert un petit livre et lu une ligne. Les Échos l’ont lue après toi. Puis une autre ligne, et encore une autre. Mot après mot, l’histoire passait de toi à eux, comme un ballon qu’on lance à un ami.',
      es: 'Abriste un librito y leíste una línea. Los Ecos la leyeron después de ti. Luego otra línea, y otra más. Palabra a palabra, el cuento pasó de ti a ellos, como una pelota que le pasas a un amigo.',
      pt: 'Você abriu um livrinho e leu uma linha. Os Ecos leram depois de você. Depois outra linha, e mais outra. Palavra por palavra, a história passou de você para eles, como uma bola que se passa a um amigo.',
    },
  },
  {
    n: 17,
    opensAfter: 50,
    title: { en: 'A Brand-New Word', fr: 'Un mot tout neuf', es: 'Una palabra nueva', pt: 'Uma palavra novinha' },
    text: {
      en: 'The smallest Echoling looked at the sea, then at you, and said something nobody had said before. Not an echo. Her very own word: “Friend.” Everyone on the beach went quiet, then cheered.',
      fr: 'Le plus petit des Échos a regardé la mer, puis toi, et il a dit quelque chose que personne n’avait dit avant. Pas un écho. Son mot à lui : « Ami. » Sur la plage, tout le monde s’est tu, puis a applaudi.',
      es: 'El Eco más pequeño miró el mar, luego a ti, y dijo algo que nadie había dicho antes. No era un eco. Su propia palabra: «Amigo». Todos en la playa se callaron y luego aplaudieron.',
      pt: 'O menor dos Ecos olhou para o mar, depois para você, e disse algo que ninguém tinha dito antes. Não era um eco. Uma palavra só dele: “Amigo.” Todo mundo na praia ficou quieto, e depois aplaudiu.',
    },
  },
  {
    n: 18,
    opensAfter: 55,
    title: { en: 'Two Islands, One Song', fr: 'Deux îles, une chanson', es: 'Dos islas, una canción', pt: 'Duas ilhas, uma canção' },
    text: {
      en: 'The reading wind carried you home. Now, every night, the lighthouse blinks a story across the sea, and the Isle of Echoes blinks one back. Two islands, one song. And there are always more stories, whenever you want one.',
      fr: 'Le vent de lecture t’a ramené à la maison. Maintenant, chaque soir, le phare envoie une histoire en clignotant par-dessus la mer, et l’île des Échos en renvoie une. Deux îles, une chanson. Et il y a toujours d’autres histoires, quand tu veux.',
      es: 'El viento de lectura te llevó a casa. Ahora, cada noche, el faro envía un cuento parpadeando sobre el mar, y la isla de los Ecos le devuelve otro. Dos islas, una canción. Y siempre hay más cuentos, cuando quieras.',
      pt: 'O vento de leitura levou você para casa. Agora, toda noite, o farol pisca uma história por cima do mar, e a ilha dos Ecos pisca outra de volta. Duas ilhas, uma canção. E sempre há mais histórias, quando você quiser.',
    },
  },
];

export interface HouseItem {
  id: string;
  price: number;
  name: L4;
}

/** Decorations for Leon's house. Prices are small so the first one comes after one or two lessons. */
export const HOUSE_ITEMS: HouseItem[] = [
  { id: 'rug', price: 6, name: { en: 'Round rug', fr: 'Tapis rond', es: 'Alfombra redonda', pt: 'Tapete redondo' } },
  { id: 'plant', price: 8, name: { en: 'Plant', fr: 'Plante', es: 'Planta', pt: 'Planta' } },
  { id: 'lamp', price: 10, name: { en: 'Moon lamp', fr: 'Lampe lune', es: 'Lámpara luna', pt: 'Abajur lua' } },
  { id: 'shelf', price: 12, name: { en: 'Book shelf', fr: 'Étagère à livres', es: 'Estantería', pt: 'Estante' } },
  { id: 'kite', price: 14, name: { en: 'Kite', fr: 'Cerf-volant', es: 'Cometa', pt: 'Pipa' } },
  { id: 'fishbowl', price: 16, name: { en: 'Fish bowl', fr: 'Bocal à poisson', es: 'Pecera', pt: 'Aquário' } },
  { id: 'drum', price: 18, name: { en: 'Drum', fr: 'Tambour', es: 'Tambor', pt: 'Tambor' } },
  { id: 'telescope', price: 22, name: { en: 'Telescope', fr: 'Télescope', es: 'Telescopio', pt: 'Telescópio' } },
  { id: 'hammock', price: 26, name: { en: 'Hammock', fr: 'Hamac', es: 'Hamaca', pt: 'Rede' } },
  { id: 'globe', price: 30, name: { en: 'Globe', fr: 'Globe', es: 'Globo terráqueo', pt: 'Globo' } },
];

export const name = (x: { name: L4 }, locale: Locale) => tr(locale, x.name);

export function finishedLessons(m: LearnerMemory): number {
  return m.episodes.filter((e) => e.completed && e.endedAt).length;
}

/** Sparks earned so far: 3 per finished lesson + 1 per answered question (right or wrong; unsure ones don't count). */
export function sparksEarned(m: LearnerMemory): number {
  let n = 0;
  for (const e of m.episodes) {
    if (e.completed && e.endedAt) n += 3;
    n += e.summary.independentCorrect + e.summary.assistedCorrect + e.summary.incorrect;
  }
  return n;
}

export function sparksSpent(m: LearnerMemory): number {
  return (m.house?.owned ?? []).reduce((sum, id) => sum + (HOUSE_ITEMS.find((i) => i.id === id)?.price ?? 0), 0);
}

export const sparksAvailable = (m: LearnerMemory) => Math.max(0, sparksEarned(m) - sparksSpent(m));

export function isOpen(place: Place, m: LearnerMemory) {
  return finishedLessons(m) >= place.opensAfter;
}

export function openChapters(m: LearnerMemory): Chapter[] {
  const f = finishedLessons(m);
  return CHAPTERS.filter((c) => f >= c.opensAfter);
}

/** Buy a decoration. Returns the updated memory, or a reason it cannot be bought. */
export function buyItem(m: LearnerMemory, itemId: string, now: Date): { ok: true; memory: LearnerMemory } | { ok: false; reason: 'unknown' | 'owned' | 'not-enough' } {
  const item = HOUSE_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: 'unknown' };
  const owned = m.house?.owned ?? [];
  if (owned.includes(itemId)) return { ok: false, reason: 'owned' };
  if (sparksAvailable(m) < item.price) return { ok: false, reason: 'not-enough' };
  return {
    ok: true,
    memory: {
      ...m,
      house: { owned: [...owned, itemId] },
      audit: [...m.audit, { at: now.toISOString(), action: 'house.add', detail: itemId }].slice(-200),
    },
  };
}
