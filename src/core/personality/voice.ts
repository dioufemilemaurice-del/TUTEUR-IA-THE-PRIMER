import { graphemesFor } from '../curriculum/content';
import { mathTitle } from '../curriculum/math';
import { getSkill, hasSkill } from '../curriculum/skills';
import type { LearnerMemory, LessonEpisode } from '../memory/schema';
import { tr, type Locale } from '../types';

/**
 * LEON Personality — warm, specific, never gushing.
 *
 * Rules (docs/VOICE_PERSONALITY.md):
 * - Praise names what the learner DID ("you slid the sounds"), not who they are.
 * - Not every correct answer gets praise; we vary and sometimes just move on.
 * - Never reveal an answer before the learner tries twice.
 * - A recognition problem is LEON's problem ("I didn't catch that"), never the child's.
 * - LEON says it is a program (an AI teacher only when AI is really connected); no claims about the child's feelings,
 *   no exclusivity, no guilt when the child leaves.
 */

type Lines = Record<Locale, string[]>;

const pick = (arr: string[], seed: number) => arr[Math.abs(seed) % arr.length]!;

const CORRECT_SPECIFIC: Record<string, Lines> = {
  'initial-sound': {
    'en-US': ['You heard that first sound.', 'Good listening. That first sound gave it away.'],
    'fr-FR': ['Tu as bien entendu le premier son.', 'Bonne écoute !'],
    'es-ES': ['Oíste bien el primer sonido.', '¡Buen oído!'],
    'pt-BR': ['Você ouviu bem o primeiro som.', 'Que ouvido bom!'],
  },
  letter: {
    'en-US': ['Yes. You know that letter’s sound.', 'That’s the one.'],
    'fr-FR': ['Oui, tu connais le son de cette lettre.', 'C’est bien elle.'],
    'es-ES': ['Sí, conoces el sonido de esa letra.', 'Esa es.'],
    'pt-BR': ['Isso, você conhece o som dessa letra.', 'É essa mesma.'],
  },
  'oral-blend': {
    'en-US': ['You glued the robot sounds into a word.', 'Right. Robot talk, decoded.'],
    'fr-FR': ['Tu as recollé les sons du robot.', 'Bravo, tu as reconstitué le mot.'],
    'es-ES': ['Juntaste los sonidos del robot.', 'Sí, armaste la palabra.'],
    'pt-BR': ['Você juntou os sons do robô.', 'Isso, você montou a palavra.'],
  },
  decode: {
    'en-US': ['You read that by sliding the sounds. That’s real reading.', 'You read it yourself.'],
    'fr-FR': ['Tu l’as lu en glissant les sons. C’est ça, lire.', 'Tu l’as lu tout seul.'],
    'es-ES': ['La leíste deslizando los sonidos. Eso es leer.', 'La leíste tú solo.'],
    'pt-BR': ['Você leu deslizando os sons. Isso é ler.', 'Você leu sozinho.'],
  },
  add: {
    'en-US': ['Exactly. Putting the groups together worked.', 'Yes, that’s how many.'],
    'fr-FR': ['Exactement.', 'Oui, c’est bien ça.'],
    'es-ES': ['Exacto.', 'Sí, son esos.'],
    'pt-BR': ['Exatamente.', 'Isso mesmo.'],
  },
  count: {
    'en-US': ['One number for each one. Nice counting.', 'Yes.'],
    'fr-FR': ['Un nombre pour chacun. Bien compté.', 'Oui.'],
    'es-ES': ['Un número para cada uno. Bien contado.', 'Sí.'],
    'pt-BR': ['Um número para cada um. Bem contado.', 'Isso.'],
  },
};

// New target kinds (programme v2)
CORRECT_SPECIFIC['heart-word'] = {
  'en-US': ['You know that word by heart.', 'Yes, that one.'],
  'fr-FR': ['Ce mot-là, tu le connais par cœur.', 'Oui, c’est lui.'],
  'es-ES': ['Esa palabra ya te la sabes.', 'Sí, esa.'],
  'pt-BR': ['Essa palavra você já sabe de cor.', 'Isso, essa.'],
};
CORRECT_SPECIFIC['number'] = {
  'en-US': ['Yes, that’s the number.', 'You know your numbers.'],
  'fr-FR': ['Oui, c’est ce nombre.', 'Tu connais bien les nombres.'],
  'es-ES': ['Sí, ese es el número.', 'Conoces bien los números.'],
  'pt-BR': ['Isso, é esse número.', 'Você conhece bem os números.'],
};
CORRECT_SPECIFIC['sub'] = {
  'en-US': ['Yes. Take some away, and that’s what is left.', 'Right, that many are left.'],
  'fr-FR': ['Oui. On en enlève, et voilà ce qui reste.', 'Exact, il en reste autant.'],
  'es-ES': ['Sí. Quitamos algunos y eso es lo que queda.', 'Eso, quedan esos.'],
  'pt-BR': ['Isso. Tiramos alguns e é isso que sobra.', 'Certo, sobram esses.'],
};

const NEUTRAL_NEXT: Lines = {
  'en-US': ['Next one.', 'Okay, here’s another.', 'Let’s keep going.'],
  'fr-FR': ['Le suivant.', 'On continue.', 'Encore un.'],
  'es-ES': ['El siguiente.', 'Seguimos.', 'Otro más.'],
  'pt-BR': ['O próximo.', 'Vamos continuar.', 'Mais um.'],
};

const FIRST_MISS: Lines = {
  'en-US': ['Hmm, not that one. Let me show you another way.', 'Close. Let’s look at it differently.'],
  'fr-FR': ['Hmm, pas celui-là. Je te montre autrement.', 'Presque. Regardons ça autrement.'],
  'es-ES': ['Mmm, ese no. Te lo muestro de otra manera.', 'Casi. Mirémoslo de otra forma.'],
  'pt-BR': ['Hum, esse não. Vou te mostrar de outro jeito.', 'Quase. Vamos ver de outro jeito.'],
};

const SECOND_MISS: Lines = {
  'en-US': ['This one is tricky. Let’s do it together.', 'That’s okay — tricky ones help us learn. Together now.'],
  'fr-FR': ['Celui-là est difficile. On le fait ensemble.', 'Ce n’est pas grave, on le fait ensemble.'],
  'es-ES': ['Este es difícil. Lo hacemos juntos.', 'No pasa nada, lo hacemos juntos.'],
  'pt-BR': ['Esse é difícil. Vamos fazer juntos.', 'Tudo bem, vamos fazer juntos.'],
};

const DIDNT_HEAR: Lines = {
  'en-US': ['I didn’t quite catch that — that’s my ears, not you. Can you say it again?', 'Hmm, my microphone missed it. One more time?'],
  'fr-FR': ['Je n’ai pas bien entendu — c’est ma faute, pas la tienne. Tu peux répéter ?', 'Mon micro a raté ça. Encore une fois ?'],
  'es-ES': ['No te oí bien; es culpa de mis oídos, no tuya. ¿Lo repites?', 'Mi micrófono no lo captó. ¿Otra vez?'],
  'pt-BR': ['Não ouvi direito; a culpa é do meu ouvido, não sua. Pode repetir?', 'Meu microfone não pegou. Mais uma vez?'],
};

export function praiseFor(kind: string, locale: Locale, seed: number, streak: number): string | null {
  // Every third correct answer in a row gets just a neutral transition: praise stays meaningful.
  if (streak > 0 && streak % 3 === 0) return pick(NEUTRAL_NEXT[locale], seed);
  const lines = CORRECT_SPECIFIC[kind]?.[locale];
  return lines ? pick(lines, seed) : null;
}
export const firstMiss = (locale: Locale, seed: number) => pick(FIRST_MISS[locale], seed);
export const secondMiss = (locale: Locale, seed: number) => pick(SECOND_MISS[locale], seed);
export const didntHear = (locale: Locale, seed: number) => pick(DIDNT_HEAR[locale], seed);

/** Human-friendly name for what a skill is about, built from the curriculum. */
export function skillPhrase(skillId: string, locale: Locale): string {
  if (!hasSkill(skillId)) return skillId;
  const s = getSkill(skillId);
  const letter = /\.ls\.(\w+)$/.exec(skillId)?.[1];
  if (letter) {
    const info = graphemesFor(locale)[letter];
    const say = info?.say ?? letter;
    return tr(locale, { en: `the ${say} sound`, fr: `le son ${say}`, es: `el sonido ${say}`, pt: `o som ${say}` });
  }
  const map: Record<string, { en: string; fr: string; es: string; pt: string }> = {
    'en.pa.initial-sound': { en: 'hearing first sounds', fr: 'entendre le premier son', es: 'oír el primer sonido', pt: 'ouvir o primeiro som' },
    'en.pa.blend-oral': { en: 'gluing sounds into words', fr: 'assembler les sons', es: 'juntar sonidos', pt: 'juntar sons' },
    'en.dec.blend-mast': { en: 'reading words like mat', fr: 'lire des mots comme mat', es: 'leer palabras', pt: 'ler palavras' },
    'math.count.to5': { en: 'counting', fr: 'compter', es: 'contar', pt: 'contar' },
    'math.add.within5': { en: 'putting groups together', fr: 'additionner', es: 'sumar', pt: 'somar' },
  };
  if (map[skillId]) return tr(locale, map[skillId]);
  if (skillId.startsWith('math.')) return mathTitle(skillId, locale).toLowerCase();
  return s.title.toLowerCase();
}

function joinList(items: string[], locale: Locale): string {
  if (items.length <= 1) return items[0] ?? '';
  const and = tr(locale, { en: 'and', fr: 'et', es: 'y', pt: 'e' });
  return `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`;
}

function daysBetween(a: Date, b: Date) {
  return Math.floor((b.getTime() - a.getTime()) / 86400000);
}

/**
 * Builds the "last time we…" greeting STRICTLY from recorded episodes. If
 * there is no data, LEON says so instead of inventing a memory.
 */
export function buildRecall(memory: LearnerMemory, now: Date, opts: { ai?: boolean } = {}): { text: string; basedOn: string | null } {
  const locale = memory.profile.locale;
  const L = (lines: { en: string; fr: string; es: string; pt: string }) => tr(locale, lines);
  const name = memory.identity.name;
  const last: LessonEpisode | undefined = [...memory.episodes].reverse().find((e) => e.observations.length > 0);
  if (!last) {
    return {
      // Honest about what Leon is: AI only when an AI provider is really connected (non-negotiable 5).
      text: opts.ai
        ? L({
            en: `Hi! I'm ${name}, your personal teacher — I'm an AI teacher. Ready to start?`,
            fr: `Bonjour ! Moi, c'est ${name}. Je suis ton professeur personnel — un professeur IA. On commence ?`,
            es: `¡Hola! Soy ${name}, tu maestro personal; soy un maestro de IA. ¿Empezamos?`,
            pt: `Oi! Eu sou ${name}, seu professor pessoal; sou um professor de IA. Vamos começar?`,
          })
        : L({
            en: `Hi! I'm ${name}, your teacher in this app — a computer program, not a person. Ready to start?`,
            fr: `Bonjour ! Moi, c'est ${name}, ton professeur dans l’appli : un programme, pas une personne. On commence ?`,
            es: `¡Hola! Soy ${name}, tu maestro en la app: un programa, no una persona. ¿Empezamos?`,
            pt: `Oi! Eu sou ${name}, seu professor no app: um programa, não uma pessoa. Vamos começar?`,
          }),
      basedOn: null,
    };
  }
  const { succeededWith, struggledWith } = last.summary;
  const workedIds = [...new Set(last.observations.map((o) => o.skillId))];
  const worked = joinList(workedIds.slice(-2).map((s) => skillPhrase(s, locale)), locale);
  const good = succeededWith.filter((s) => !struggledWith.includes(s) && workedIds.slice(-2).includes(s)).map((s) => skillPhrase(s, locale));
  const hard = struggledWith.slice(0, 1).map((s) => skillPhrase(s, locale));
  const gap = daysBetween(new Date(last.endedAt ?? last.startedAt), now);
  const when =
    gap <= 0
      ? L({ en: 'Earlier today', fr: 'Tout à l’heure', es: 'Hace un rato', pt: 'Mais cedo' })
      : gap === 1
        ? L({ en: 'Yesterday', fr: 'Hier', es: 'Ayer', pt: 'Ontem' })
        : L({ en: `${gap} days ago`, fr: `Il y a ${gap} jours`, es: `Hace ${gap} días`, pt: `Há ${gap} dias` });
  const parts: string[] = [];
  parts.push(L({ en: `Welcome back! ${when}, we worked on ${worked}.`, fr: `Re-bonjour ! ${when}, on a travaillé ensemble : ${worked}.`, es: `¡Hola otra vez! ${when} practicamos ${worked}.`, pt: `Que bom te ver! ${when} a gente praticou ${worked}.` }));
  if (good.length) {
    const same = good.length === worked.split(/, | and | et | y | e /).length && hard.length === 0;
    const list = joinList(good, locale);
    parts.push(
      same
        ? L({ en: 'You did it all on your own.', fr: 'Tu as tout réussi seul.', es: 'Lo hiciste todo tú solo.', pt: 'Você fez tudo sozinho.' })
        : L({ en: `You did ${list} on your own.`, fr: `Tu as réussi ${list} seul.`, es: `Hiciste ${list} tú solo.`, pt: `Você fez ${list} sozinho.` }),
    );
  }
  if (hard.length) {
    const h = hard[0]!.charAt(0).toUpperCase() + hard[0]!.slice(1);
    parts.push(
      L({
        en: `${h} was still a bit tricky, so today I’ll show you another way.`,
        fr: `${h}, c’était encore difficile : aujourd’hui, je te montre autrement.`,
        es: `${h} todavía costaba un poco; hoy te lo muestro de otra manera.`,
        pt: `${h} ainda estava um pouco difícil; hoje vou te mostrar de outro jeito.`,
      }),
    );
  }
  if (!last.completed) parts.push(L({ en: 'Shall we pick up where we stopped?', fr: 'On reprend où on s’était arrêtés ?', es: '¿Seguimos donde lo dejamos?', pt: 'Vamos continuar de onde paramos?' }));
  return { text: parts.join(' '), basedOn: last.id };
}
