import type { StepKind } from '../daily/ritual';
import { tr, type Locale } from '../types';

/**
 * Leon's state machine for the moments outside the lesson engine. Events from
 * the app map to a pose (what the drawing does) and, sometimes, a short line.
 * Lines rotate without repeating the previous one. Leon never shows sadness or
 * guilt about the child leaving or being away (non-negotiable 7).
 */

export type LeonPose = 'idle' | 'listen' | 'talk' | 'think' | 'point' | 'encourage' | 'celebrate' | 'oops' | 'wave';
export type LeonEvent =
  | { type: 'greet'; hour: number; name: string }
  | { type: 'welcome-back'; days: number; name: string }
  | { type: 'next-step'; step: StepKind }
  | { type: 'day-complete' }
  | { type: 'poke' }
  | { type: 'goodbye' };

export interface LeonReaction {
  pose: LeonPose;
  line?: string;
}

type L4 = { en: string; fr: string; es: string; pt: string };

const POKE: L4[] = [
  { en: 'Hee hee, that tickles!', fr: 'Hi hi, ça chatouille !', es: '¡Ji, ji, me haces cosquillas!', pt: 'Hi hi, faz cócegas!' },
  { en: 'Did you know? An octopus has three hearts.', fr: 'Tu savais ? Une pieuvre a trois cœurs.', es: '¿Sabías que un pulpo tiene tres corazones?', pt: 'Sabia? O polvo tem três corações.' },
  { en: 'I like your thinking face.', fr: 'J’aime bien ta tête qui réfléchit.', es: 'Me gusta tu cara de pensar.', pt: 'Gosto da sua cara de quem está pensando.' },
  { en: 'Boop! Ready for something fun?', fr: 'Bip ! Prêt pour un truc rigolo ?', es: '¡Bip! ¿Listo para algo divertido?', pt: 'Bip! Pronto para algo divertido?' },
  { en: 'Did you know? Snails can sleep for days.', fr: 'Tu savais ? Les escargots peuvent dormir plusieurs jours.', es: '¿Sabías que los caracoles pueden dormir varios días?', pt: 'Sabia? Caracóis podem dormir vários dias.' },
];

const NEXT: Record<StepKind, L4> = {
  warmup: { en: 'First, a quick warm-up with things you know.', fr: 'D’abord, un petit échauffement avec ce que tu sais.', es: 'Primero, un calentamiento con lo que ya sabes.', pt: 'Primeiro, um aquecimento com o que você já sabe.' },
  reading: { en: 'Next, something new to read!', fr: 'Ensuite, quelque chose de nouveau à lire !', es: '¡Ahora, algo nuevo para leer!', pt: 'Agora, algo novo para ler!' },
  numbers: { en: 'Now a number puzzle!', fr: 'Maintenant, une énigme de nombres !', es: '¡Ahora un reto de números!', pt: 'Agora um desafio de números!' },
  play: { en: 'Play time! A little game with me.', fr: 'On joue ! Un petit jeu avec moi.', es: '¡A jugar! Un juego conmigo.', pt: 'Hora de brincar! Um joguinho comigo.' },
  story: { en: 'Story time! A book you can read by yourself.', fr: 'L’heure de l’histoire ! Un livre que tu peux lire tout seul.', es: '¡Hora del cuento! Un libro que puedes leer solo.', pt: 'Hora da história! Um livro que você pode ler sozinho.' },
};

export function leonReact(e: LeonEvent, locale: Locale, seed = 0, previous?: string): LeonReaction {
  const T = (l: L4) => tr(locale, l);
  switch (e.type) {
    case 'greet': {
      const part = e.hour < 12 ? { en: 'Good morning', fr: 'Bonjour', es: 'Buenos días', pt: 'Bom dia' } : e.hour < 18 ? { en: 'Hello', fr: 'Coucou', es: 'Hola', pt: 'Olá' } : { en: 'Good evening', fr: 'Bonsoir', es: 'Buenas tardes', pt: 'Boa noite' };
      return { pose: 'wave', line: `${T(part)}, ${e.name}!` };
    }
    case 'welcome-back':
      // Positive return: no "you missed N days", only warmth and an easy start.
      return {
        pose: 'wave',
        line: e.days >= 3
          ? T({ en: `${e.name}! I’m happy to see you. Let’s start with something easy.`, fr: `${e.name} ! Je suis content de te voir. On commence par quelque chose de facile.`, es: `¡${e.name}! Qué alegría verte. Empecemos con algo fácil.`, pt: `${e.name}! Que bom te ver. Vamos começar com algo fácil.` })
          : T({ en: `Hi again, ${e.name}!`, fr: `Re-bonjour, ${e.name} !`, es: `¡Hola otra vez, ${e.name}!`, pt: `Oi de novo, ${e.name}!` }),
      };
    case 'next-step':
      return { pose: 'point', line: T(NEXT[e.step]) };
    case 'day-complete':
      return { pose: 'celebrate', line: T({ en: 'You did today’s journey! A new flower grew in your garden.', fr: 'Tu as fini le parcours du jour ! Une nouvelle fleur a poussé dans ton jardin.', es: '¡Terminaste el camino de hoy! Creció una flor nueva en tu jardín.', pt: 'Você terminou o caminho de hoje! Nasceu uma flor nova no seu jardim.' }) };
    case 'poke': {
      const options = POKE.map(T).filter((l) => l !== previous);
      return { pose: seed % 2 ? 'celebrate' : 'think', line: options[Math.abs(seed) % options.length] };
    }
    case 'goodbye':
      return { pose: 'wave', line: T({ en: 'See you next time! I’ll be on the island.', fr: 'À la prochaine ! Je serai sur l’île.', es: '¡Hasta la próxima! Estaré en la isla.', pt: 'Até a próxima! Vou estar na ilha.' }) };
  }
}
