import type { PictureId, Story } from '../curriculum/content';
import type { Locale } from '../types';
import { kind, say, SHAPE_NAMES, ZONES, type SandShape, type Theme, type ZoneId } from './catalog';
import { adventure } from './adventures';
import { THEME_BOOK_TITLE } from './themes';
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
const WHERE: Record<ZoneId, { en: string; fr: string; es: string; pt: string }> = {
  garden: { en: 'In my garden', fr: 'Dans mon jardin', es: 'En mi jardín', pt: 'No meu jardim' },
  house: { en: 'In my house', fr: 'Dans ma maison', es: 'En mi casa', pt: 'Na minha casa' },
  village: { en: 'In the Village of Sounds', fr: 'Au village des sons', es: 'En el pueblo de los sonidos', pt: 'Na vila dos sons' },
  forest: { en: 'In the Number Forest', fr: 'Dans la forêt des nombres', es: 'En el bosque de los números', pt: 'Na floresta dos números' },
  workshop: { en: 'At the workshop', fr: 'À l’atelier', es: 'En el taller', pt: 'Na oficina' },
  library: { en: 'In the library', fr: 'Dans la bibliothèque', es: 'En la biblioteca', pt: 'Na biblioteca' },
  stage: { en: 'On the stage', fr: 'Sur la scène', es: 'En el escenario', pt: 'No palco' },
  harbour: { en: 'At the harbour', fr: 'Au port', es: 'En el puerto', pt: 'No porto' },
  beach: { en: 'On the beach', fr: 'Sur la plage', es: 'En la playa', pt: 'Na praia' },
};
/** Things that are part of the places themselves, not the child's story. */
const SCENERY = new Set(['workbench', 'wood-pile', 'shelf', 'sign', 'basket', 'sand-drawing', 'picture', 'toy-chest', 'bed', 'stall', 'oven', 'log', 'stage-floor', 'sand-pile']);

export function worldBook(w: WorldState, locale: Locale, now: Date, opts: { teacherName: string; projectTemplate?: string; theme?: Theme }): Story | null {
  const L = (l: { en: string; fr: string; es: string; pt: string }) => say(l, locale);
  const pages: Story['pages'] = [];
  for (const zone of ZONES.map((z) => z.id)) {
    const counts = new Map<string, number>();
    for (const e of onGround(w, zone)) {
      if (SCENERY.has(e.kind)) continue;
      counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1);
    }
    for (const [k, n] of [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, zone === 'garden' ? 2 : 1)) {
      const name = say(n === 1 ? kind(k).name : kind(k).plural, locale);
      const isThere = L({ en: n === 1 ? 'there is' : 'there are', fr: 'il y a', es: 'hay', pt: 'há' });
      pages.push({ text: `${L(WHERE[zone])}, ${isThere} ${n} ${name}.`, picture: PIC[k] ?? 'star', sprite: { id: kind(k).sprite } });
    }
  }
  // The child's own drawings: framed in the house, traced in the sand.
  const framed = Object.values(w.entities).find((e) => e.kind === 'picture' && e.drawingId && !e.in);
  if (framed) pages.push({ text: L({ en: 'My drawing hangs in my house.', fr: 'Mon dessin est accroché dans ma maison.', es: 'Mi dibujo está colgado en mi casa.', pt: 'Meu desenho está pendurado na minha casa.' }), picture: 'flower', sprite: { id: 'picture', drawingId: framed.drawingId } });
  const traced = onGround(w, 'beach').find((e) => e.kind === 'sand-drawing' && e.label);
  if (traced) {
    const sh = say(SHAPE_NAMES[traced.label as SandShape] ?? SHAPE_NAMES.circle, locale);
    pages.push({ text: L({ en: `I drew ${sh} in the sand.`, fr: `J’ai tracé ${sh} dans le sable.`, es: `Dibujé ${sh} en la arena.`, pt: `Desenhei ${sh} na areia.` }), picture: 'star', sprite: { id: 'sand-drawing', label: traced.label } });
  }
  // The last show, as it was logged (who was on stage).
  const show = [...w.log].reverse().find((l) => l.t === 'perform' && l.d);
  if (show) {
    const kinds = show.d.split(',').filter((k) => { try { kind(k); return true; } catch { return false; } });
    const names = [...new Set(kinds)].slice(0, 3).map((k) => say(kind(k).name, locale));
    if (names.length) pages.push({ text: L({ en: `We put on a show with ${names.join(', ')}. Everyone clapped!`, fr: `On a joué un spectacle avec ${names.join(', ')}. Tout le monde a applaudi !`, es: `Hicimos una función con ${names.join(', ')}. ¡Todos aplaudieron!`, pt: `Fizemos um show com ${names.join(', ')}. Todo mundo aplaudiu!` }), picture: 'star', sprite: { id: 'stage-floor', label: undefined } });
  }
  const signs = Object.values(w.entities).filter((e) => e.kind === 'sign' && e.label && !e.in);
  if (signs[0]) pages.push({ text: L({ en: `My sign says: “${signs[0].label}”.`, fr: `Mon panneau dit : « ${signs[0].label} ».`, es: `Mi letrero dice: «${signs[0].label}».`, pt: `Minha placa diz: “${signs[0].label}”.` }), picture: 'map', sprite: { id: 'sign', label: signs[0].label } });
  const doneProjects = (w.projects ?? []).filter((p) => p.doneAt).slice(-2);
  for (const p of doneProjects) {
    const t = template(p.template);
    if (t) pages.push({ text: L({ en: `I built ${say(t.name, locale).toLowerCase()}.`, fr: `J’ai construit ${say(t.name, locale).toLowerCase()}.`, es: `Construí ${say(t.name, locale).toLowerCase()}.`, pt: `Eu construí ${say(t.name, locale).toLowerCase()}.` }), picture: PIC[t.sprite] ?? 'star', sprite: { id: t.sprite } });
  }
  for (const a of (w.adventures ?? []).filter((x) => x.doneAt).slice(-2)) {
    const ad = adventure(a.id);
    if (ad) pages.push({ text: L({ en: `I finished an adventure: “${say(ad.title, locale)}”.`, fr: `J’ai fini une aventure : « ${say(ad.title, locale)} ».`, es: `Terminé una aventura: «${say(ad.title, locale)}».`, pt: `Terminei uma aventura: “${say(ad.title, locale)}”.` }), picture: 'star', sprite: { id: 'trophy' } });
  }
  const helped = (w.done ?? []).filter((d) => d.outcome !== 'not-yet').length;
  if (helped) pages.push({ text: L({ en: `I helped my friends ${helped} ${helped === 1 ? 'time' : 'times'}.`, fr: `J’ai aidé mes amis ${helped} fois.`, es: `Ayudé a mis amigos ${helped} ${helped === 1 ? 'vez' : 'veces'}.`, pt: `Ajudei meus amigos ${helped} ${helped === 1 ? 'vez' : 'vezes'}.` }), picture: 'ant', sprite: { id: 'basket' } });
  if (pages.length < 2) return null;
  pages.splice(10);
  pages.push({ text: L({ en: `${opts.teacherName} and I will build more soon!`, fr: `Bientôt, ${opts.teacherName} et moi, on construira encore !`, es: `¡${opts.teacherName} y yo construiremos más pronto!`, pt: `Logo eu e ${opts.teacherName} vamos construir mais!` }), picture: 'island' });
  return {
    id: `world-${now.getTime().toString(36)}`,
    locale,
    title: L(THEME_BOOK_TITLE[opts.theme ?? 'nature']),
    requires: '',
    allowedGraphemes: [],
    heartWords: [],
    pages,
  };
}
