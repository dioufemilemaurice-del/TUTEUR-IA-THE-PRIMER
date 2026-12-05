import type { Locale } from '../types';
import { kind, say, SHAPE_NAMES, type L4, type SandShape } from './catalog';
import type { Refusal, WorldEvent } from './engine';

/**
 * What Leon says about what just happened in the world (D-073). Short,
 * specific, kind; picked from written lines (no model). Refusals are never
 * scoldings: they say what to do instead.
 */

const name = (k: string, n: number, locale: Locale) => say(n === 1 ? kind(k).name : kind(k).plural, locale);

export function eventLine(ev: WorldEvent, locale: Locale): string | null {
  const L = (l: L4) => say(l, locale);
  switch (ev.e) {
    case 'planted':
      return L({ en: 'Planted! It will grow a little every day.', fr: 'Planté ! Ça poussera un peu chaque jour.', es: '¡Plantado! Crecerá un poco cada día.', pt: 'Plantado! Vai crescer um pouco a cada dia.' });
    case 'grew':
      return ev.grown
        ? L({ en: 'Look, it is fully grown!', fr: 'Regarde, c’est tout grand !', es: '¡Mira, ya creció del todo!', pt: 'Olha, já cresceu todinho!' })
        : L({ en: 'Thank you for the water. It grew!', fr: 'Merci pour l’eau. Ça a poussé !', es: 'Gracias por el agua. ¡Creció!', pt: 'Obrigado pela água. Cresceu!' });
    case 'harvested':
      return L({ en: `${ev.count} ${name(ev.kind, ev.count, locale)} in your basket. Let’s count them!`, fr: `${ev.count} ${name(ev.kind, ev.count, locale)} dans ton panier. On les compte ?`, es: `${ev.count} ${name(ev.kind, ev.count, locale)} en tu cesta. ¿Las contamos?`, pt: `${ev.count} ${name(ev.kind, ev.count, locale)} na sua cesta. Vamos contar?` });
    case 'crafted':
      return L({ en: `You made a ${name(ev.kind, 1, locale)}!`, fr: `Tu as fabriqué : ${name(ev.kind, 1, locale)} !`, es: `¡Hiciste: ${name(ev.kind, 1, locale)}!`, pt: `Você fez: ${name(ev.kind, 1, locale)}!` });
    case 'written':
      return L({ en: `Your sign says “${ev.text}”.`, fr: `Ton panneau dit « ${ev.text} ».`, es: `Tu letrero dice «${ev.text}».`, pt: `Sua placa diz “${ev.text}”.` });
    case 'travelled':
      return L({ en: 'Off we go! Everything inside came along.', fr: 'En route ! Tout ce qui était dedans a suivi.', es: '¡En marcha! Todo lo de dentro vino también.', pt: 'Lá vamos nós! Tudo que estava dentro veio junto.' });
    case 'put':
      return L({ en: `${ev.count} put inside.`, fr: `${ev.count} rangé${ev.count > 1 ? 's' : ''} dedans.`, es: `${ev.count} dentro.`, pt: `${ev.count} dentro.` });
    case 'drawn': {
      const sh = say(SHAPE_NAMES[ev.shape as SandShape] ?? SHAPE_NAMES.circle, locale);
      return L({ en: `You drew ${sh} in the sand!`, fr: `Tu as tracé ${sh} dans le sable !`, es: `¡Dibujaste ${sh} en la arena!`, pt: `Você desenhou ${sh} na areia!` });
    }
    case 'performed':
      return showLine(ev.kinds, locale);
    case 'discovered':
      return L({ en: `A new discovery: ${name(ev.kind, 1, locale)}!`, fr: `Nouvelle découverte : ${name(ev.kind, 1, locale)} !`, es: `¡Nuevo descubrimiento: ${name(ev.kind, 1, locale)}!`, pt: `Nova descoberta: ${name(ev.kind, 1, locale)}!` });
    default:
      return null;
  }
}

/** The most interesting line for a batch of events (discoveries first). */
export function bestLine(events: WorldEvent[], locale: Locale): string | null {
  const order: WorldEvent['e'][] = ['performed', 'discovered', 'harvested', 'crafted', 'written', 'drawn', 'travelled', 'planted', 'grew', 'put'];
  for (const e of order) {
    const ev = events.find((x) => x.e === e);
    if (ev) return eventLine(ev, locale);
  }
  return null;
}

export function refusalLine(r: Refusal, locale: Locale): string {
  const L = (l: L4) => say(l, locale);
  const lines: Record<Refusal, L4> = {
    'basket-full': { en: 'Your basket is full. Put something down first.', fr: 'Ton panier est plein. Pose quelque chose d’abord.', es: 'Tu cesta está llena. Deja algo primero.', pt: 'Sua cesta está cheia. Coloque algo no chão primeiro.' },
    'not-in-basket': { en: 'Pick it up first: tap it, then tap the basket.', fr: 'Prends-le d’abord dans ton panier.', es: 'Primero ponlo en tu cesta.', pt: 'Primeiro coloque na sua cesta.' },
    'slot-taken': { en: 'Something is already there. Try an empty spot.', fr: 'Il y a déjà quelque chose ici. Essaie une place vide.', es: 'Ya hay algo ahí. Prueba un sitio vacío.', pt: 'Já tem algo aí. Tente um lugar vazio.' },
    'wrong-place': { en: 'That one belongs somewhere else.', fr: 'Celui-là va ailleurs.', es: 'Eso va en otro sitio.', pt: 'Isso vai em outro lugar.' },
    'not-ready': { en: 'Not grown yet. It grows a little every day.', fr: 'Pas encore assez grand. Ça pousse un peu chaque jour.', es: 'Todavía no ha crecido. Crece un poco cada día.', pt: 'Ainda não cresceu. Cresce um pouco a cada dia.' },
    'already-today': { en: 'Done for today. Come back tomorrow, it will have grown.', fr: 'C’est fait pour aujourd’hui. Demain, ça aura poussé.', es: 'Listo por hoy. Mañana habrá crecido.', pt: 'Pronto por hoje. Amanhã terá crescido.' },
    'too-full': { en: 'It is full! Try another one.', fr: 'C’est plein ! Essaie un autre.', es: '¡Está lleno! Prueba otro.', pt: 'Está cheio! Tente outro.' },
    'missing-ingredients': { en: 'We need more things in the basket for that.', fr: 'Il faut plus de choses dans le panier pour ça.', es: 'Necesitamos más cosas en la cesta.', pt: 'Precisamos de mais coisas na cesta.' },
    'no-workbench': { en: 'We make things at the workshop.', fr: 'On fabrique à l’atelier.', es: 'Fabricamos en el taller.', pt: 'Fabricamos na oficina.' },
    'no-station': { en: 'That is made somewhere else: look at the picture to see where.', fr: 'Ça se fabrique ailleurs : regarde l’image pour savoir où.', es: 'Eso se hace en otro sitio: mira la imagen para saber dónde.', pt: 'Isso se faz em outro lugar: veja a imagem para saber onde.' },
    'nothing-on-stage': { en: 'Put something on the stage first, then we can show it!', fr: 'Pose d’abord quelque chose sur l’estrade, et on fait le spectacle !', es: '¡Pon algo en la tarima primero y hacemos el espectáculo!', pt: 'Coloque algo no palco primeiro e fazemos o show!' },
    'world-full': { en: 'Your world is very full! Put some things away first.', fr: 'Ton monde est très plein ! Range quelques objets d’abord.', es: '¡Tu mundo está muy lleno! Guarda algunas cosas.', pt: 'Seu mundo está muito cheio! Guarde algumas coisas.' },
    'bad-text': { en: 'Let’s choose words from the tiles.', fr: 'Choisissons des mots dans les étiquettes.', es: 'Elijamos palabras de las fichas.', pt: 'Vamos escolher palavras das fichas.' },
    cannot: { en: 'Hmm, that does not work here. Try something else!', fr: 'Hum, ça ne marche pas ici. Essaie autre chose !', es: 'Mmm, eso no funciona aquí. ¡Prueba otra cosa!', pt: 'Hum, isso não funciona aqui. Tente outra coisa!' },
    unknown: { en: 'Let’s try something else!', fr: 'Essayons autre chose !', es: '¡Probemos otra cosa!', pt: 'Vamos tentar outra coisa!' },
  };
  return L(lines[r]);
}

/** Leon presents what the child put on the stage: real objects, named one by one. */
export function showLine(kinds: string[], locale: Locale): string {
  const names = [...new Set(kinds)].slice(0, 4).map((k) => say(kind(k).name, locale));
  const and = say({ en: ' and ', fr: ' et ', es: ' y ', pt: ' e ' }, locale);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')}${and}${names.at(-1)}` : names[0] ?? '';
  return say(
    {
      en: `Ladies and gentlemen… on stage today: ${list}! Take a bow!`,
      fr: `Mesdames et messieurs… aujourd’hui sur scène : ${list} ! On salue !`,
      es: `Señoras y señores… hoy en el escenario: ${list}. ¡Una reverencia!`,
      pt: `Senhoras e senhores… hoje no palco: ${list}! Agradeçam!`,
    },
    locale,
  );
}

export const ACTION_TEXT: Record<string, L4> = {
  water: { en: 'Water', fr: 'Arroser', es: 'Regar', pt: 'Regar' },
  harvest: { en: 'Pick', fr: 'Récolter', es: 'Cosechar', pt: 'Colher' },
  pick: { en: 'Take', fr: 'Prendre', es: 'Tomar', pt: 'Pegar' },
  putAll: { en: 'Put in', fr: 'Ranger dedans', es: 'Meter', pt: 'Guardar' },
  takeOut: { en: 'Take out', fr: 'Sortir', es: 'Sacar', pt: 'Tirar' },
  write: { en: 'Write', fr: 'Écrire', es: 'Escribir', pt: 'Escrever' },
  travel: { en: 'Go', fr: 'Partir', es: 'Ir', pt: 'Ir' },
  craft: { en: 'Make', fr: 'Fabriquer', es: 'Fabricar', pt: 'Fabricar' },
  books: { en: 'Books', fr: 'Livres', es: 'Libros', pt: 'Livros' },
  move: { en: 'Move', fr: 'Déplacer', es: 'Mover', pt: 'Mover' },
  remove: { en: 'Put away', fr: 'Enlever', es: 'Quitar', pt: 'Tirar' },
  draw: { en: 'Draw', fr: 'Tracer', es: 'Dibujar', pt: 'Desenhar' },
  show: { en: 'Show time!', fr: 'Spectacle !', es: '¡Función!', pt: 'Hora do show!' },
  hang: { en: 'Hang a drawing', fr: 'Accrocher un dessin', es: 'Colgar un dibujo', pt: 'Pendurar um desenho' },
};

/** How Leon reacts to what just happened in the world (a pose of the teacher; never a scolding). */
export type WorldPose = 'idle' | 'celebrate' | 'encourage' | 'point' | 'think' | 'talk';
export function poseFor(events: WorldEvent[], refused = false): WorldPose {
  if (refused) return 'think';
  const kinds = new Set(events.map((e) => e.e));
  if (kinds.has('performed') || kinds.has('discovered')) return 'celebrate';
  if (kinds.has('crafted') || kinds.has('harvested')) return 'encourage';
  if (kinds.has('drawn') || kinds.has('written') || kinds.has('travelled')) return 'point';
  if (events.length) return 'talk';
  return 'idle';
}
