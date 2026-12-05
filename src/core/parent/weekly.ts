import { chooseNextSkill } from '../curriculum/engine';
import { mathTitle } from '../curriculum/math';
import { getSkill, hasSkill } from '../curriculum/skills';
import type { LearnerMemory } from '../memory/schema';
import { tr, type Locale } from '../types';

/**
 * The parents' weekly report (bible §9). Built ONLY from recorded episodes and
 * skill states — every number can be traced to an observation, and with no
 * data the report says so. It is written by LEON's code, never by a model.
 */

export interface WeeklyReport {
  since: string;
  lessons: number;
  minutes: number;
  answered: number;
  ownCorrect: number;
  started: string[];
  mastered: string[];
  helped: string[];
  next: string | null;
  tips: string[];
  empty: boolean;
  /** Days covered: 7 (weekly) or 30 (monthly). */
  days: number;
  /** In the child's world during the period (directive §31): friends helped, without help, projects and chapters finished. */
  world: { helped: number; alone: number; projects: number; chapters: number };
}

const DAY = 86_400_000;

function title(id: string, locale: Locale) {
  if (!hasSkill(id)) return id;
  return id.startsWith('math.') ? mathTitle(id, locale) : getSkill(id).title;
}

const STRATEGY_NAMES: Record<string, { en: string; fr: string; es: string; pt: string }> = {
  'keyword-picture': { en: 'a picture that starts with the sound', fr: 'une image qui commence par le son', es: 'un dibujo que empieza con el sonido', pt: 'uma figura que começa com o som' },
  'stretch-the-sound': { en: 'stretching the sound slowly', fr: 'étirer le son lentement', es: 'estirar el sonido despacio', pt: 'esticar o som devagar' },
  'sound-slide': { en: 'sliding the sounds together', fr: 'faire glisser les sons', es: 'deslizar los sonidos juntos', pt: 'deslizar os sons juntos' },
  'build-the-word': { en: 'building the word sound by sound', fr: 'construire le mot son par son', es: 'armar la palabra sonido a sonido', pt: 'montar a palavra som por som' },
  'objects-join': { en: 'joining two groups of objects', fr: 'réunir deux groupes d’objets', es: 'juntar dos grupos de objetos', pt: 'juntar dois grupos de objetos' },
  'number-line-hops': { en: 'hops on a number line', fr: 'des sauts sur une ligne de nombres', es: 'saltos en una recta numérica', pt: 'pulos numa reta numérica' },
  'count-on': { en: 'counting on from the bigger number', fr: 'compter à partir du plus grand nombre', es: 'seguir contando desde el número mayor', pt: 'continuar contando a partir do maior número' },
  'touch-each-once': { en: 'touching each object once', fr: 'toucher chaque objet une fois', es: 'tocar cada objeto una vez', pt: 'tocar cada objeto uma vez' },
  'take-away': { en: 'hiding the objects taken away', fr: 'cacher les objets enlevés', es: 'tapar los objetos que se quitan', pt: 'cobrir os objetos retirados' },
  'number-path': { en: 'a piece of the number path', fr: 'un morceau du chemin des nombres', es: 'un trozo del camino de números', pt: 'um pedaço do caminho dos números' },
  'look-say-spell': { en: 'spelling the word letter by letter', fr: 'épeler le mot lettre par lettre', es: 'deletrear la palabra letra por letra', pt: 'soletrar a palavra letra por letra' },
};

/** Home activities matched to what the child is working on. Original LEON wording. */
function tipsFor(skillIds: string[], locale: Locale): string[] {
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const out = new Set<string>();
  for (const id of skillIds) {
    if (/\.ls\./.test(id) || id.includes('.pa.'))
      out.add(T({ en: 'Play “I spy” with sounds: “I spy something that starts with mmm.”', fr: 'Jouez à « Je vois » avec les sons : « Je vois quelque chose qui commence par mmm. »', es: 'Jueguen a «Veo, veo» con sonidos: «Veo algo que empieza con mmm».', pt: 'Brinquem de “Eu vejo” com sons: “Eu vejo algo que começa com mmm.”' }));
    if (/\.dec\./.test(id))
      out.add(T({ en: 'Say a short word in “robot talk” (m… a… t) and let your child guess it.', fr: 'Dites un mot court en « parler robot » (m… a… r) et laissez votre enfant le deviner.', es: 'Digan una palabra corta «como un robot» (m… a… r) y que su hijo la adivine.', pt: 'Falem uma palavra curta “como um robô” (m… a… r) e deixem a criança adivinhar.' }));
    if (/\.hw\./.test(id))
      out.add(T({ en: 'Point to small words like “the” in a picture book and read them together.', fr: 'Montrez de petits mots comme « le » dans un album et lisez-les ensemble.', es: 'Señalen palabras cortas como «el» en un cuento y léanlas juntos.', pt: 'Apontem palavras curtas como “o” num livro e leiam juntos.' }));
    if (id.startsWith('math.count') || id.startsWith('math.compare') || id.startsWith('math.next'))
      out.add(T({ en: 'Count things on a walk: steps, cars, birds. Ask “how many?” and “one more?”', fr: 'Comptez pendant une promenade : marches, voitures, oiseaux. Demandez « combien ? » et « un de plus ? »', es: 'Cuenten cosas al pasear: escalones, coches, pájaros. Pregunten «¿cuántos?» y «¿uno más?».', pt: 'Contem coisas num passeio: degraus, carros, pássaros. Perguntem “quantos?” e “mais um?”' }));
    if (id.startsWith('math.add') || id.startsWith('math.sub'))
      out.add(T({ en: 'At snack time: “You have 4 grapes, I give you 2 more. How many now?”', fr: 'Au goûter : « Tu as 4 raisins, je t’en donne 2. Combien maintenant ? »', es: 'En la merienda: «Tienes 4 uvas, te doy 2 más. ¿Cuántas tienes?».', pt: 'No lanche: “Você tem 4 uvas, eu te dou mais 2. Quantas agora?”' }));
    if (id.startsWith('math.doubles') || id.startsWith('math.half') || id.startsWith('math.bonds'))
      out.add(T({ en: 'Use fingers: “show me 3 on each hand. How many?” or “how many fingers are still down?”', fr: 'Utilisez les doigts : « montre 3 sur chaque main. Combien ? » ou « combien de doigts sont encore baissés ? »', es: 'Usen los dedos: «muéstrame 3 en cada mano. ¿Cuántos son?» o «¿cuántos dedos siguen bajados?».', pt: 'Usem os dedos: “mostre 3 em cada mão. Quantos são?” ou “quantos dedos ainda estão abaixados?”' }));
    if (id.startsWith('math.place') || id.startsWith('math.skip') || id.startsWith('math.add.tens'))
      out.add(T({ en: 'Bundle 10 spoons or pencils with a rubber band: “one ten”. Count bundles and loose ones.', fr: 'Faites des paquets de 10 crayons avec un élastique : « une dizaine ». Comptez paquets et crayons seuls.', es: 'Hagan paquetes de 10 lápices con una goma: «una decena». Cuenten paquetes y sueltos.', pt: 'Façam pacotes de 10 lápis com um elástico: “uma dezena”. Contem pacotes e soltos.' }));
  }
  if (out.size === 0) out.add(T({ en: 'Read a picture book together for ten minutes and let your child turn the pages.', fr: 'Lisez un album ensemble dix minutes et laissez votre enfant tourner les pages.', es: 'Lean un cuento juntos diez minutos y dejen que su hijo pase las páginas.', pt: 'Leiam um livro juntos por dez minutos e deixem a criança virar as páginas.' }));
  return [...out].slice(0, 3);
}

/** The weekly report (7 days) or the monthly one (30 days), from the same observations. */
export function weeklyReport(m: LearnerMemory, now: Date, days: 7 | 30 = 7): WeeklyReport {
  const locale = m.profile.locale;
  const since = new Date(now.getTime() - days * DAY);
  const inPeriod = (iso?: string) => !!iso && new Date(iso) >= since && new Date(iso) <= now;
  const w = m.world;
  const helpedInWorld = (w?.done ?? []).filter((d) => inPeriod(d.at) && d.outcome !== 'not-yet');
  const week = m.episodes.filter((e) => new Date(e.startedAt) >= since);
  const minutes = Math.round(week.reduce((sum, e) => sum + (e.endedAt ? Math.max(0, new Date(e.endedAt).getTime() - new Date(e.startedAt).getTime()) : 0), 0) / 60000);
  const answered = week.reduce((s, e) => s + e.summary.independentCorrect + e.summary.assistedCorrect + e.summary.incorrect, 0);
  const ownCorrect = week.reduce((s, e) => s + e.summary.independentCorrect, 0);
  const touched = [...new Set(week.flatMap((e) => e.observations.map((o) => o.skillId)))];
  const firstSeen = (id: string) => m.episodes.find((e) => e.observations.some((o) => o.skillId === id));
  const started = touched.filter((id) => {
    const f = firstSeen(id);
    return f && new Date(f.startedAt) >= since;
  });
  const mastered = touched.filter((id) => ['mastered', 'review-due'].includes(m.skills[id]?.status ?? ''));
  const helped = [...new Set(week.flatMap((e) => e.explanations.filter((x) => x.followedBySuccess).map((x) => x.explanationId)))]
    .map((id) => (STRATEGY_NAMES[id] ? tr(locale, STRATEGY_NAMES[id]) : null))
    .filter((x): x is string => !!x);
  let next: string | null = null;
  if (m.episodes.length) {
    try {
      next = title(chooseNextSkill(m, 'reading').skillId, locale);
    } catch {
      next = null;
    }
  }
  return {
    since: since.toISOString(),
    lessons: week.filter((e) => e.completed).length,
    minutes,
    answered,
    ownCorrect,
    started: started.map((id) => title(id, locale)),
    mastered: mastered.map((id) => title(id, locale)),
    helped,
    next,
    tips: tipsFor(touched.length ? touched : [], locale),
    empty: week.length === 0 && helpedInWorld.length === 0,
    days,
    world: {
      helped: helpedInWorld.length,
      alone: helpedInWorld.filter((d) => d.outcome === 'independent').length,
      projects: (w?.projects ?? []).filter((p) => inPeriod(p.doneAt)).length,
      chapters: (w?.adventures ?? []).filter((a) => inPeriod(a.doneAt)).length,
    },
  };
}
