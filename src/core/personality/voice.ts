import { EN_GRAPHEMES, FR_GRAPHEMES } from '../curriculum/content';
import { getSkill, hasSkill } from '../curriculum/skills';
import type { LearnerMemory, LessonEpisode } from '../memory/schema';
import type { Locale } from '../types';

/**
 * LEON Personality — warm, specific, never gushing.
 *
 * Rules (docs/VOICE_PERSONALITY.md):
 * - Praise names what the learner DID ("you slid the sounds"), not who they are.
 * - Not every correct answer gets praise; we vary and sometimes just move on.
 * - Never reveal an answer before the learner tries twice.
 * - A recognition problem is LEON's problem ("I didn't catch that"), never the child's.
 * - LEON is openly an AI teacher; no claims about the child's feelings,
 *   no exclusivity, no guilt when the child leaves.
 */

type Lines = Record<Locale, string[]>;

const pick = (arr: string[], seed: number) => arr[Math.abs(seed) % arr.length]!;

const CORRECT_SPECIFIC: Record<string, Lines> = {
  'initial-sound': {
    'en-US': ['You heard that first sound.', 'Good listening. That first sound gave it away.'],
    'fr-FR': ['Tu as bien entendu le premier son.', 'Bonne écoute !'],
  },
  letter: {
    'en-US': ['Yes. You know that letter’s sound.', 'That’s the one.'],
    'fr-FR': ['Oui, tu connais le son de cette lettre.', 'C’est bien elle.'],
  },
  'oral-blend': {
    'en-US': ['You glued the robot sounds into a word.', 'Right. Robot talk, decoded.'],
    'fr-FR': ['Tu as recollé les sons du robot.', 'Bravo, tu as reconstitué le mot.'],
  },
  decode: {
    'en-US': ['You read that by sliding the sounds. That’s real reading.', 'You read it yourself.'],
    'fr-FR': ['Tu l’as lu en glissant les sons. C’est ça, lire.', 'Tu l’as lu tout seul.'],
  },
  add: {
    'en-US': ['Exactly. Putting the groups together worked.', 'Yes, that’s how many.'],
    'fr-FR': ['Exactement.', 'Oui, c’est bien ça.'],
  },
  count: {
    'en-US': ['One number for each one. Nice counting.', 'Yes.'],
    'fr-FR': ['Un nombre pour chacun. Bien compté.', 'Oui.'],
  },
};

const NEUTRAL_NEXT: Lines = {
  'en-US': ['Next one.', 'Okay, here’s another.', 'Let’s keep going.'],
  'fr-FR': ['Le suivant.', 'On continue.', 'Encore un.'],
};

const FIRST_MISS: Lines = {
  'en-US': ['Hmm, not that one. Let me show you another way.', 'Close. Let’s look at it differently.'],
  'fr-FR': ['Hmm, pas celui-là. Je te montre autrement.', 'Presque. Regardons ça autrement.'],
};

const SECOND_MISS: Lines = {
  'en-US': ['This one is tricky. Let’s do it together.', 'That’s okay — tricky ones help us learn. Together now.'],
  'fr-FR': ['Celui-là est difficile. On le fait ensemble.', 'Ce n’est pas grave, on le fait ensemble.'],
};

const DIDNT_HEAR: Lines = {
  'en-US': ['I didn’t quite catch that — that’s my ears, not you. Can you say it again?', 'Hmm, my microphone missed it. One more time?'],
  'fr-FR': ['Je n’ai pas bien entendu — c’est ma faute, pas la tienne. Tu peux répéter ?', 'Mon micro a raté ça. Encore une fois ?'],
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
function skillPhrase(skillId: string, locale: Locale): string {
  if (!hasSkill(skillId)) return skillId;
  const s = getSkill(skillId);
  const letter = /\.ls\.(\w+)$/.exec(skillId)?.[1];
  if (letter) {
    const info = (locale === 'fr-FR' ? FR_GRAPHEMES : EN_GRAPHEMES)[letter];
    return locale === 'fr-FR' ? `le son ${info?.say ?? letter}` : `the ${info?.say ?? letter} sound`;
  }
  const map: Record<string, Record<Locale, string>> = {
    'en.pa.initial-sound': { 'en-US': 'hearing first sounds', 'fr-FR': 'entendre le premier son' },
    'en.pa.blend-oral': { 'en-US': 'gluing sounds into words', 'fr-FR': 'assembler les sons' },
    'en.dec.blend-mast': { 'en-US': 'reading words like mat', 'fr-FR': 'lire des mots comme mat' },
    'math.count.to5': { 'en-US': 'counting', 'fr-FR': 'compter' },
    'math.add.within5': { 'en-US': 'putting groups together', 'fr-FR': 'additionner' },
  };
  return map[skillId]?.[locale] ?? s.title.toLowerCase();
}

function joinList(items: string[], locale: Locale): string {
  if (items.length <= 1) return items[0] ?? '';
  const and = locale === 'fr-FR' ? 'et' : 'and';
  return `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`;
}

function daysBetween(a: Date, b: Date) {
  return Math.floor((b.getTime() - a.getTime()) / 86400000);
}

/**
 * Builds the "last time we…" greeting STRICTLY from recorded episodes. If
 * there is no data, LEON says so instead of inventing a memory.
 */
export function buildRecall(memory: LearnerMemory, now: Date): { text: string; basedOn: string | null } {
  const locale = memory.profile.locale;
  const fr = locale === 'fr-FR';
  const name = memory.identity.name;
  const last: LessonEpisode | undefined = [...memory.episodes].reverse().find((e) => e.observations.length > 0);
  if (!last) {
    return {
      text: fr
        ? `Bonjour ! Moi, c'est ${name}. Je suis ton professeur personnel — un professeur IA. On commence ?`
        : `Hi! I'm ${name}, your personal teacher — I'm an AI teacher. Ready to start?`,
      basedOn: null,
    };
  }
  const { succeededWith, struggledWith } = last.summary;
  const workedIds = [...new Set(last.observations.map((o) => o.skillId))];
  const worked = joinList(workedIds.slice(-2).map((s) => skillPhrase(s, locale)), locale);
  const good = succeededWith.filter((s) => !struggledWith.includes(s) && workedIds.slice(-2).includes(s)).map((s) => skillPhrase(s, locale));
  const hard = struggledWith.slice(0, 1).map((s) => skillPhrase(s, locale));
  const gap = daysBetween(new Date(last.endedAt ?? last.startedAt), now);
  const when = fr
    ? gap <= 0 ? 'Tout à l’heure' : gap === 1 ? 'Hier' : `Il y a ${gap} jours`
    : gap <= 0 ? 'Earlier today' : gap === 1 ? 'Yesterday' : `${gap} days ago`;
  const parts: string[] = [];
  parts.push(fr ? `Re-bonjour ! ${when}, on a travaillé ${worked}.` : `Welcome back! ${when}, we worked on ${worked}.`);
  if (good.length) {
    const same = good.length === worked.split(/, | and | et /).length && hard.length === 0;
    parts.push(
      same
        ? fr ? 'Tu as tout réussi seul.' : 'You did it all on your own.'
        : fr ? `Tu as réussi ${joinList(good, locale)} seul.` : `You did ${joinList(good, locale)} on your own.`,
    );
  }
  if (hard.length) {
    parts.push(
      fr
        ? `${hard[0]!.charAt(0).toUpperCase() + hard[0]!.slice(1)}, c’était encore difficile : aujourd’hui, je te montre autrement.`
        : `${hard[0]!.charAt(0).toUpperCase() + hard[0]!.slice(1)} was still a bit tricky, so today I’ll show you another way.`,
    );
  }
  if (!last.completed) parts.push(fr ? 'On reprend où on s’était arrêtés ?' : 'Shall we pick up where we stopped?');
  return { text: parts.join(' '), basedOn: last.id };
}
