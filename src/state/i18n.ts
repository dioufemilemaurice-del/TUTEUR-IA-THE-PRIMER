import type { Locale } from '@/core/types';

const en = {
  start: 'Start',
  continue: 'Continue',
  next: 'Next',
  back: 'Back',
  skip: 'Skip for now',
  myTeacher: 'Teacher',
  myJourney: 'Journey',
  myLibrary: 'Library',
  parents: 'Parents',
  letsRead: 'Read with me',
  letsCount: 'Numbers',
  demoBadge: 'Demo mode · scripted teacher, no AI connected',
  connectedBadge: 'Connected · AI explanations via LEON gateway',
  tapToRead: 'Tap, then read',
  listening: 'Listening…',
  cantTalk: 'I can’t talk right now',
  close: 'Leave lesson',
  sessionDone: 'Back to Leon',
  mastered: 'Mastered',
  learning: 'Learning',
  discovered: 'Started',
  reviewDue: 'Review today',
  locked: 'Coming up',
  readToMe: 'Read to me',
  readMyself: 'I’ll read',
  question: 'Question',
};
export type StringKey = keyof typeof en;

const fr: Record<StringKey, string> = {
  start: 'Commencer',
  continue: 'Continuer',
  next: 'Suivant',
  back: 'Retour',
  skip: 'Plus tard',
  myTeacher: 'Professeur',
  myJourney: 'Parcours',
  myLibrary: 'Bibliothèque',
  parents: 'Parents',
  letsRead: 'Lire avec moi',
  letsCount: 'Les nombres',
  demoBadge: 'Mode démo · professeur scénarisé, aucune IA connectée',
  connectedBadge: 'Connecté · explications IA via la passerelle LEON',
  tapToRead: 'Touche, puis lis',
  listening: 'J’écoute…',
  cantTalk: 'Je ne peux pas parler',
  close: 'Quitter la leçon',
  sessionDone: 'Retour à Léon',
  mastered: 'Maîtrisé',
  learning: 'En cours',
  discovered: 'Commencé',
  reviewDue: 'À revoir',
  locked: 'Bientôt',
  readToMe: 'Lis-moi',
  readMyself: 'Je lis',
  question: 'Question',
};

export function t(locale: Locale, key: StringKey): string {
  return (locale === 'fr-FR' ? fr : en)[key];
}
