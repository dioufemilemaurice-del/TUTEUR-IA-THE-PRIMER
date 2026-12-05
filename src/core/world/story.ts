import type { PictureId, Story } from '../curriculum/content';
import type { Locale } from '../types';
import { kind, say } from './catalog';
import { template } from './build';
import { onGround, type WorldState } from './engine';

/**
 * "A book about my world" (D-077): written on the device from what is really
 * in the child's world (plants grown, things made, signs written, projects
 * finished). A small sentence grammar per language; no model, no invented
 * events. It is a read-together book (Leon reads it aloud), not a decodable
 * practice book, and is labelled that way.
 */

const PIC: Record<string, PictureId> = {
  'apple-tree': 'apple',
  'flower-plant': 'flower',
  'carrot-plant': 'sun',
  bench: 'block',
  fence: 'block',
  birdhouse: 'bird',
  jam: 'cake',
  bouquet: 'flower',
  cart: 'train',
  crate: 'block',
  dino: 'frog',
  tower: 'crown',
  flag: 'crown',
  rocket: 'star',
  'fish-toy': 'fish',
  boat: 'boat',
  shell: 'fish',
};
const WHERE = {
  garden: { en: 'In my garden', fr: 'Dans mon jardin', es: 'En mi jardín', pt: 'No meu jardim' },
  workshop: { en: 'At the workshop', fr: 'À l’atelier', es: 'En el taller', pt: 'Na oficina' },
  harbour: { en: 'At the harbour', fr: 'Au port', es: 'En el puerto', pt: 'No porto' },
  library: { en: 'In the library', fr: 'Dans la bibliothèque', es: 'En la biblioteca', pt: 'Na biblioteca' },
};

export function worldBook(w: WorldState, locale: Locale, now: Date, opts: { teacherName: string; projectTemplate?: string }): Story | null {
  const L = (l: { en: string; fr: string; es: string; pt: string }) => say(l, locale);
  const pages: Story['pages'] = [];
  for (const zone of ['garden', 'workshop', 'harbour'] as const) {
    const counts = new Map<string, number>();
    for (const e of onGround(w, zone)) {
      if (['workbench', 'wood-pile', 'shelf', 'sign', 'basket'].includes(e.kind)) continue;
      counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1);
    }
    for (const [k, n] of [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2)) {
      const name = say(n === 1 ? kind(k).name : kind(k).plural, locale);
      const isThere = L({ en: n === 1 ? 'there is' : 'there are', fr: 'il y a', es: 'hay', pt: 'há' });
      pages.push({ text: `${L(WHERE[zone])}, ${isThere} ${n} ${name}.`, picture: PIC[k] ?? 'star' });
    }
  }
  const signs = Object.values(w.entities).filter((e) => e.kind === 'sign' && e.label && !e.in);
  if (signs[0]) pages.push({ text: L({ en: `My sign says: “${signs[0].label}”.`, fr: `Mon panneau dit : « ${signs[0].label} ».`, es: `Mi letrero dice: «${signs[0].label}».`, pt: `Minha placa diz: “${signs[0].label}”.` }), picture: 'map' });
  const doneProjects = (w.projects ?? []).filter((p) => p.doneAt).slice(-2);
  for (const p of doneProjects) {
    const t = template(p.template);
    if (t) pages.push({ text: L({ en: `I built ${say(t.name, locale).toLowerCase()}.`, fr: `J’ai construit ${say(t.name, locale).toLowerCase()}.`, es: `Construí ${say(t.name, locale).toLowerCase()}.`, pt: `Eu construí ${say(t.name, locale).toLowerCase()}.` }), picture: PIC[t.sprite] ?? 'star' });
  }
  const helped = (w.done ?? []).filter((d) => d.outcome !== 'not-yet').length;
  if (helped) pages.push({ text: L({ en: `I helped my friends ${helped} ${helped === 1 ? 'time' : 'times'}.`, fr: `J’ai aidé mes amis ${helped} fois.`, es: `Ayudé a mis amigos ${helped} ${helped === 1 ? 'vez' : 'veces'}.`, pt: `Ajudei meus amigos ${helped} ${helped === 1 ? 'vez' : 'vezes'}.` }), picture: 'ant' });
  if (pages.length < 2) return null;
  pages.splice(7);
  pages.push({ text: L({ en: `${opts.teacherName} and I will build more soon!`, fr: `Bientôt, ${opts.teacherName} et moi, on construira encore !`, es: `¡${opts.teacherName} y yo construiremos más pronto!`, pt: `Logo eu e ${opts.teacherName} vamos construir mais!` }), picture: 'island' });
  return {
    id: `world-${now.getTime().toString(36)}`,
    locale,
    title: L({ en: 'My world', fr: 'Mon monde', es: 'Mi mundo', pt: 'Meu mundo' }),
    requires: '',
    allowedGraphemes: [],
    heartWords: [],
    pages,
  };
}
