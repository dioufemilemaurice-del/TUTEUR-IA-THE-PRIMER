import type { Story } from '../curriculum/content';
import type { LearnerMemory } from '../memory/schema';
import { tr, type Locale } from '../types';
import { adventure } from '../world/adventures';
import { template } from '../world/build';
import { kind, say, ZONES } from '../world/catalog';
import { inside, onGround, type Entity, type WorldState } from '../world/engine';
import { evidenceLadder, RUNG_TEXT } from '../world/knowledge';
import { esc, page } from './printables';

/**
 * Parent exports of the child's world (directive §32, D-082): a world book,
 * a picture of the world, a project summary. Printed or saved as PDF from
 * the parent space only (behind the parental gate), when the parent asks:
 * nothing is shared, uploaded or posted. Like every printable, no name is
 * printed, and everything comes from the world and from recorded answers.
 * Drawings come from `art` (ui/world/spriteSvg), so the core stays UI-free.
 */

export type ArtFn = (sprite: { id: string; label?: string; drawingId?: string; full?: number }) => string;

const EXTRA_CSS = `<style>
.place { page-break-inside: avoid; margin-bottom: 6mm; }
.place h2 { font-size: 14pt; margin: 0 0 2mm; }
.things { display: flex; flex-wrap: wrap; gap: 3mm; }
.thing { width: 26mm; text-align: center; font-size: 8pt; color: #56608A; }
.wpage { border: 2px solid #E3EAF4; border-radius: 4mm; padding: 6mm; margin-bottom: 6mm; display: flex; gap: 6mm; align-items: center; page-break-inside: avoid; }
.wpage .t { font-size: 18pt; line-height: 1.35; }
.facts td { padding: 1.5mm 3mm 1.5mm 0; font-size: 11pt; vertical-align: top; }
</style>`;
const withCss = (html: string) => html.replace('</head>', `${EXTRA_CSS}</head>`);

/** A world book (written from the world), with the child's real things drawn on each page. */
export function worldBookPrint(book: Story, art: ArtFn): string {
  const body = book.pages
    .map((p) => `<div class="wpage">${p.sprite ? art(p.sprite) : ''}<div class="t">${esc(p.text)}</div></div>`)
    .join('');
  const note = tr(book.locale, { en: 'Written by LEON from the child’s own world (no AI). Read it together.', fr: 'Écrit par LEON à partir du monde de l’enfant (sans IA). À lire ensemble.', es: 'Escrito por LEON a partir del mundo del niño (sin IA). Para leer juntos.', pt: 'Escrito pelo LEON a partir do mundo da criança (sem IA). Para ler juntos.' });
  return withCss(page(book.title, `<div class="sub">${esc(note)}</div>${body}`, book.locale));
}

const visible = (e: Entity) => e.kind !== 'basket';

/** A picture of the world: each place with what stands in it, drawn. */
export function worldPicturePrint(w: WorldState, locale: Locale, art: ArtFn): string {
  const blocks = ZONES.map((z) => {
    const things = onGround(w, z.id).filter(visible).sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0));
    if (!things.length) return '';
    const cells = things
      .map((e) => `<div class="thing">${art({ id: kind(e.kind).sprite, label: e.label, drawingId: e.drawingId, full: inside(w, e.id).length })}<br>${esc(say(kind(e.kind).name, locale))}${e.label && kind(e.kind).traits.includes('sign') ? ` « ${esc(e.label)} »` : ''}</div>`)
      .join('');
    return `<div class="place"><h2>${esc(say(z.name, locale))}</h2><div class="things">${cells}</div></div>`;
  }).join('');
  const title = tr(locale, { en: 'My world', fr: 'Mon monde', es: 'Mi mundo', pt: 'Meu mundo' });
  return withCss(page(title, blocks, locale));
}

/** A short presentation of what was built and which skills it used. Observed facts only. */
export function projectSummaryPrint(m: LearnerMemory, w: WorldState, locale: Locale, skillTitle: (id: string) => string, now: Date): string {
  const T = (l: { en: string; fr: string; es: string; pt: string }) => esc(tr(locale, l));
  const projects = (w.projects ?? []).filter((p) => p.doneAt).slice(-8);
  const chapters = (w.adventures ?? []).filter((a) => a.doneAt && adventure(a.id));
  const helped = (w.done ?? []).filter((d) => d.outcome !== 'not-yet');
  const skills = [...new Set(helped.map((d) => d.skillId))];
  const rows: string[] = [];
  rows.push(`<tr><td><b>${T({ en: 'Projects finished', fr: 'Projets terminés', es: 'Proyectos terminados', pt: 'Projetos concluídos' })}</b></td><td>${projects.length ? projects.map((p) => esc(template(p.template) ? say(template(p.template)!.name, locale) : p.template)).join('<br>') : '—'}</td></tr>`);
  rows.push(`<tr><td><b>${T({ en: 'Adventures finished', fr: 'Aventures terminées', es: 'Aventuras terminadas', pt: 'Aventuras concluídas' })}</b></td><td>${chapters.length ? chapters.map((a) => esc(say(adventure(a.id)!.title, locale))).join('<br>') : '—'}</td></tr>`);
  rows.push(`<tr><td><b>${T({ en: 'Friends helped', fr: 'Amis aidés', es: 'Amigos ayudados', pt: 'Amigos ajudados' })}</b></td><td>${helped.length} (${helped.filter((d) => d.outcome === 'independent').length} ${T({ en: 'without help', fr: 'sans aide', es: 'sin ayuda', pt: 'sem ajuda' })})</td></tr>`);
  const skillRows = skills
    .slice(0, 10)
    .map((id) => `<tr><td>${esc(skillTitle(id))}</td><td>${evidenceLadder(m, id).map((r) => `✓ ${esc(tr(locale, RUNG_TEXT[r]))}`).join(' · ')}</td></tr>`)
    .join('');
  const body = `<div class="sub">${T({ en: 'From what LEON observed on this device. Help from Leon is counted as help.', fr: 'D’après ce que LEON a observé sur cet appareil. L’aide de Léon est comptée comme une aide.', es: 'Según lo que LEON observó en este dispositivo. La ayuda de Leon cuenta como ayuda.', pt: 'Segundo o que o LEON observou neste aparelho. A ajuda do Leon conta como ajuda.' })} · ${esc(now.toLocaleDateString(locale))}</div>
<table class="facts">${rows.join('')}</table>
${skillRows ? `<h2>${T({ en: 'Skills used in the world', fr: 'Compétences utilisées dans le monde', es: 'Habilidades usadas en el mundo', pt: 'Habilidades usadas no mundo' })}</h2><table class="facts">${skillRows}</table>` : ''}`;
  return withCss(page(tr(locale, { en: 'What my child built', fr: 'Ce que mon enfant a construit', es: 'Lo que construyó mi hijo', pt: 'O que meu filho construiu' }), body, locale));
}
