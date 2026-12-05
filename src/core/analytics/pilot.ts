import { chapterMedals } from '../progress/journey';
import type { LearnerMemory } from '../memory/schema';
import { metrics, type AppEvent } from './events';

/**
 * Pilot kit. A family taking part in a consented study can show (and, if they
 * choose, share themselves) one aggregated summary per child. It is built from
 * a fixed whitelist: no name, no id, no answers, no words, no dates — only
 * counts, rates, the age band, the language and the parent's own survey.
 * Nothing here is sent by the app.
 */

export const SURVEY_QUESTIONS = [
  { id: 'asks', en: 'My child asks to use LEON.', fr: 'Mon enfant demande à utiliser LEON.', es: 'Mi hijo/a pide usar LEON.', pt: 'Meu filho/minha filha pede para usar o LEON.' },
  { id: 'sees', en: 'I can see what my child has learned.', fr: 'Je vois ce que mon enfant a appris.', es: 'Veo lo que mi hijo/a ha aprendido.', pt: 'Consigo ver o que meu filho/minha filha aprendeu.' },
  { id: 'fits', en: 'LEON fits into our day without pressure.', fr: 'LEON trouve sa place dans notre journée sans pression.', es: 'LEON encaja en nuestro día sin presión.', pt: 'O LEON cabe no nosso dia sem pressão.' },
] as const;
export type SurveyId = (typeof SURVEY_QUESTIONS)[number]['id'];
/** Answers 1 (not at all) to 5 (completely). */
export type Survey = Partial<Record<SurveyId, 1 | 2 | 3 | 4 | 5>> & { at?: string };

export interface PilotSummary {
  format: 'leon-pilot-summary-v1';
  appVersion: string;
  ageBand: string;
  language: string;
  weeksSinceFirstOpen: number | null;
  activated: boolean;
  minutesToFirstActivity: number | null;
  completionRate: number | null;
  abandonsByKind: Record<string, number>;
  returnedDay1: boolean | null;
  returnedDay7: boolean | null;
  returnedDay30: boolean | null;
  activeDaysLast7: number;
  realLearningDays28: number;
  dailyPathsCompleted: number;
  voluntaryExtras: number;
  skillsMastered: number;
  masteredStillRemembered: string;
  chapterMedals: number;
  /** The living world (v0.11): counts only, from the child's own world on this device. */
  world: { missions: number; independent: number; assisted: number; notYet: number; projectsDone: number; skillsUsedInWorld: number };
  survey: Partial<Record<SurveyId, number>>;
}

const round2 = (v: number | null) => (v === null ? null : Math.round(v * 100) / 100);

export function pilotSummary(events: AppEvent[], learner: LearnerMemory, now: Date, appVersion: string, survey?: Survey): PilotSummary {
  const m = metrics(events, learner, now);
  const firstOpen = events.find((e) => e.e === 'app_open' && (!e.l || e.l === learner.profile.id));
  const s: Partial<Record<SurveyId, number>> = {};
  for (const q of SURVEY_QUESTIONS) if (survey?.[q.id]) s[q.id] = survey[q.id];
  return {
    format: 'leon-pilot-summary-v1',
    appVersion,
    ageBand: learner.profile.ageBand,
    language: learner.profile.locale,
    weeksSinceFirstOpen: firstOpen ? Math.floor((now.getTime() - Date.parse(firstOpen.at)) / (7 * 86_400_000)) : null,
    activated: m.activated,
    minutesToFirstActivity: m.secondsToFirstActivity === null ? null : Math.round(m.secondsToFirstActivity / 6) / 10,
    completionRate: round2(m.completionRate),
    abandonsByKind: m.abandonsByKind,
    returnedDay1: m.retention.d1,
    returnedDay7: m.retention.d7,
    returnedDay30: m.retention.d30,
    activeDaysLast7: m.activeDaysLast7,
    realLearningDays28: m.realLearningDays28,
    dailyPathsCompleted: m.dailyCompletions,
    voluntaryExtras: m.voluntaryExtras,
    skillsMastered: m.skillsMastered,
    masteredStillRemembered: `${m.stillRemembered.kept}/${m.stillRemembered.ofMastered}`,
    chapterMedals: chapterMedals(learner, 'reading').length + chapterMedals(learner, 'math').length,
    world: worldCounts(learner),
    survey: s,
  };
}

function worldCounts(learner: LearnerMemory): PilotSummary['world'] {
  const done = learner.world?.done ?? [];
  const used = new Set<string>();
  for (const e of learner.episodes) {
    if (e.provider !== 'world') continue;
    for (const o of e.observations) if (o.context === 'world' && o.outcome === 'correct' && !o.assisted) used.add(o.skillId);
  }
  return {
    missions: done.length,
    independent: done.filter((d) => d.outcome === 'independent').length,
    assisted: done.filter((d) => d.outcome === 'assisted').length,
    notYet: done.filter((d) => d.outcome === 'not-yet').length,
    projectsDone: (learner.world?.projects ?? []).filter((p) => p.doneAt).length,
    skillsUsedInWorld: used.size,
  };
}
