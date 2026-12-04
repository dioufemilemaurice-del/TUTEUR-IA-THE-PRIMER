import type { Story } from '../curriculum/content';
import { inventory, programmeFor } from '../curriculum/programme';
import type { LearnerMemory } from '../memory/schema';
import { tr, type Locale } from '../types';

/**
 * Printable practice sheets (D-046), built as self-contained HTML (A4, no
 * external fonts or images) and printed or saved as PDF from the parent space.
 * Like everything a parent sees, they come only from recorded data: the
 * letters a child has met, the decodable books they can read. No name is
 * printed unless the parent types one on paper.
 */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const page = (title: string, body: string, locale: Locale) => `<!DOCTYPE html><html lang="${locale.slice(0, 2)}"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
@page { size: A4; margin: 14mm; }
body { font-family: "Lexend", "Andika", "Comic Sans MS", Arial, sans-serif; color: #1F2A56; }
h1 { font-size: 22pt; margin: 0 0 4mm; }
.sub { font-size: 10pt; color: #56608A; margin-bottom: 6mm; }
.row { display: flex; align-items: center; gap: 6mm; border-bottom: 1px solid #D7E3F0; padding: 3mm 0; page-break-inside: avoid; }
.model { font-size: 44pt; width: 26mm; text-align: center; font-weight: 600; }
.trace { font-size: 44pt; letter-spacing: 8mm; color: transparent; -webkit-text-stroke: 1.2px #8FA3C8; }
.lines { flex: 1; height: 18mm; background: repeating-linear-gradient(#fff 0 8.6mm, #B9C6DD 8.6mm 9mm); }
.book { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }
.bpage { border: 2px dashed #B9C6DD; border-radius: 4mm; height: 120mm; padding: 6mm; display: flex; flex-direction: column; justify-content: space-between; page-break-inside: avoid; }
.draw { flex: 1; border: 1px solid #E3EAF4; border-radius: 3mm; margin-bottom: 4mm; display: flex; align-items: center; justify-content: center; color: #B9C6DD; font-size: 9pt; }
.btext { font-size: 20pt; line-height: 1.35; }
.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; }
.card { border: 2px solid #1F2A56; border-radius: 4mm; height: 32mm; display: flex; align-items: center; justify-content: center; font-size: 26pt; page-break-inside: avoid; }
.foot { margin-top: 6mm; font-size: 8pt; color: #56608A; }
</style></head><body><h1>${esc(title)}</h1>${body}<div class="foot">LEON · ${esc(tr(locale, { en: 'printed practice — no screen needed', fr: 'entraînement imprimé — sans écran', es: 'práctica impresa — sin pantalla', pt: 'prática impressa — sem tela' }))}</div></body></html>`;

/** Graphemes the child has met (letter-sound skills with any record), in teaching order. */
export function metGraphemes(m: LearnerMemory): string[] {
  const p = programmeFor(m.profile.locale);
  if (!p) return [];
  return inventory(p)
    .map((g) => g.g)
    .filter((g) => !!m.skills[`${p.prefix}.ls.${g}`]);
}

export function tracingSheet(locale: Locale, letters: string[]): string {
  const list = (letters.length ? letters : ['a', 'm', 's', 't']).slice(-8);
  const body =
    `<div class="sub">${esc(tr(locale, { en: 'Say the sound, trace the letters, then write one on the line.', fr: 'Dis le son, repasse les lettres, puis écris-en une sur la ligne.', es: 'Di el sonido, repasa las letras y escribe una en la línea.', pt: 'Diga o som, cubra as letras e escreva uma na linha.' }))}</div>` +
    list.map((g) => `<div class="row"><div class="model">${esc(g)}</div><div class="trace">${esc(`${g} `.repeat(4))}</div><div class="lines"></div></div>`).join('');
  return page(tr(locale, { en: 'My letters', fr: 'Mes lettres', es: 'Mis letras', pt: 'Minhas letras' }), body, locale);
}

/** A decodable book as a paper mini-book: one page per panel, a space to draw. */
export function miniBook(story: Story): string {
  const locale = story.locale;
  const draw = esc(tr(locale, { en: 'Draw here', fr: 'Dessine ici', es: 'Dibuja aquí', pt: 'Desenhe aqui' }));
  const panels = [`<div class="bpage"><div class="draw">${draw}</div><div class="btext"><b>${esc(story.title)}</b></div></div>`, ...story.pages.map((p) => `<div class="bpage"><div class="draw">${draw}</div><div class="btext">${esc(p.text)}</div></div>`)];
  if (story.question) panels.push(`<div class="bpage"><div class="btext">${esc(story.question.prompt)}<br><br>${story.question.choices.map((c) => `☐ ${esc(c)}`).join('<br>')}</div></div>`);
  return page(story.title, `<div class="book">${panels.join('')}</div>`, locale);
}

export function wordCards(locale: Locale, words: string[]): string {
  const list = [...new Set(words)].slice(0, 18);
  const body = `<div class="sub">${esc(tr(locale, { en: 'Cut out the cards. Read one, then find the one that matches.', fr: 'Découpe les cartes. Lis-en une, puis trouve celle qui va avec.', es: 'Recorta las tarjetas. Lee una y busca su pareja.', pt: 'Recorte as cartas. Leia uma e encontre o par.' }))}</div><div class="cards">${list.map((w) => `<div class="card">${esc(w)}</div>`).join('')}</div>`;
  return page(tr(locale, { en: 'Word cards', fr: 'Cartes de mots', es: 'Tarjetas de palabras', pt: 'Cartas de palavras' }), body, locale);
}

/** Words of the units the child has started, for word cards. */
export function practiceWords(m: LearnerMemory): string[] {
  const p = programmeFor(m.profile.locale);
  if (!p) return [];
  const started = p.units.filter((u) => !!m.skills[`${p.prefix}.dec.${u.id}`]);
  const units = started.length ? started.slice(-2) : p.units.slice(0, 1);
  return units.flatMap((u) => u.words.split(/\s+/).filter(Boolean));
}
