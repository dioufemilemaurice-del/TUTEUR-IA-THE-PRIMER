import { tr, type Locale } from '../types';

/**
 * The daily reminder is for the grown-up, set by the grown-up, off by default.
 * One a day at most, at a time they choose. The wording invites; it never
 * mentions missed days, streaks, loss or Leon being sad (non-negotiable 7).
 */
export const REMINDER_TIMES = [
  { hour: 8, minute: 0 },
  { hour: 16, minute: 30 },
  { hour: 18, minute: 0 },
  { hour: 19, minute: 0 },
] as const;

const LINES = [
  {
    en: { title: 'Leon is ready when you are', body: 'Today’s path takes a few minutes: a warm-up, something to read, a number puzzle.' },
    fr: { title: 'Léon est prêt quand vous l’êtes', body: 'Le chemin du jour prend quelques minutes : un échauffement, un peu de lecture, une énigme de nombres.' },
    es: { title: 'Leon está listo cuando quieran', body: 'El camino de hoy dura unos minutos: un calentamiento, algo para leer y un reto de números.' },
    pt: { title: 'O Leon está pronto quando vocês quiserem', body: 'O caminho de hoje leva poucos minutos: um aquecimento, algo para ler e um desafio de números.' },
  },
  {
    en: { title: 'A book is waiting on the shelf', body: 'If today suits you, a short moment with Leon. If not, the path will still be there tomorrow.' },
    fr: { title: 'Un livre attend sur l’étagère', body: 'Si c’est le bon moment, un petit temps avec Léon. Sinon, le chemin sera encore là demain.' },
    es: { title: 'Un libro espera en el estante', body: 'Si hoy es buen momento, un ratito con Leon. Si no, el camino seguirá ahí mañana.' },
    pt: { title: 'Um livro espera na estante', body: 'Se hoje for um bom momento, um pouquinho com o Leon. Se não, o caminho ainda estará lá amanhã.' },
  },
];

export function reminderText(locale: Locale, variant = 0): { title: string; body: string } {
  const l = LINES[Math.abs(variant) % LINES.length]!;
  return { title: tr(locale, { en: l.en.title, fr: l.fr.title, es: l.es.title, pt: l.pt.title }), body: tr(locale, { en: l.en.body, fr: l.fr.body, es: l.es.body, pt: l.pt.body }) };
}

export const allReminderTexts = (locale: Locale) => LINES.map((_, i) => reminderText(locale, i));

export const formatTime = (t: { hour: number; minute: number }) => `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`;

/** The trial reminder: plain facts, no pressure (D-049). */
export function trialReminderText(locale: Locale): { title: string; body: string } {
  return {
    title: tr(locale, { en: 'LEON Plus: your free trial ends in 2 days', fr: 'LEON Plus : votre essai gratuit se termine dans 2 jours', es: 'LEON Plus: tu prueba gratuita termina en 2 días', pt: 'LEON Plus: seu teste grátis termina em 2 dias' }),
    body: tr(locale, { en: 'If you want to keep it, nothing to do. To stop, cancel in your store account settings before the trial ends. Lessons stay free either way.', fr: 'Pour le garder, rien à faire. Pour arrêter, résiliez dans les réglages de votre compte store avant la fin de l’essai. Les leçons restent gratuites dans tous les cas.', es: 'Para mantenerlo, no hagas nada. Para pararlo, cancela en los ajustes de tu cuenta de la tienda antes del final. Las lecciones siguen gratis en cualquier caso.', pt: 'Para manter, não precisa fazer nada. Para parar, cancele nas configurações da sua conta da loja antes do fim. As lições continuam grátis de qualquer forma.' }),
  };
}
