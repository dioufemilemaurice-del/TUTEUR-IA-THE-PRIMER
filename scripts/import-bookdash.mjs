#!/usr/bin/env node
/**
 * Import Book Dash picture books (https://bookdash.org) into LEON's
 * shared-reading library. Book Dash books are made in one day by volunteer
 * writers, illustrators and designers and released under CC BY 4.0; the
 * source is https://github.com/bookdash/bookdash-books (branch gh-pages).
 *
 * Each page keeps the picture's own description (the alt text written by
 * Book Dash) so a screen reader can describe it. Pictures are not bundled:
 * the app loads them on demand from the repository and works without them.
 *
 * Kept: books whose metadata says CC BY 4.0, 3–24 pages with text, at most
 * 60 words a page and 420 in all, nothing that trips the child-safety screen.
 *
 * Usage: node scripts/import-bookdash.mjs /path/to/bookdash-books
 * (a clone; only the index.md files and _data/meta.yml need to be checked out).
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';

const root = process.argv[2];
if (!root) {
  console.error('usage: import-bookdash.mjs <bookdash-books dir>');
  process.exit(1);
}
const OUT = new URL('../src/content/open-library/', import.meta.url).pathname;
const { BLOCKED } = JSON.parse(readFileSync(new URL('../src/core/library/blocked-words.json', import.meta.url), 'utf8'));
const meta = yaml.load(readFileSync(join(root, '_data', 'meta.yml'), 'utf8'));
const TITLES = meta.titles ?? {};

const clean = (s) =>
  s
    .replace(/\{:[^}]*\}/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\\([*_[\]()#])/g, '$1')
    .replace(/[*_]{1,2}([^*_]+)[*_]{1,2}/g, '$1')
    .replace(/\s+/g, ' ')
    .replace(/ ([,.])/g, '$1')
    .trim();
const words = (s) => s.split(/\s+/).filter((w) => /\p{L}/u.test(w));
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
function blockedHit(lang, text) {
  const list = BLOCKED[lang] ?? [];
  const toks = new Set(norm(text).split(/[^\p{L}]+/u));
  return list.find((w) => (w.includes(' ') ? norm(text).includes(w) : toks.has(w)));
}
function level(pages) {
  const n = pages.reduce((a, p) => a + words(p).length, 0);
  const per = n / pages.length;
  if (per <= 9 && n <= 90) return 1;
  if (per <= 16 && n <= 170) return 2;
  if (per <= 28 && n <= 300) return 3;
  return 4;
}

/** index.md → title + pages (picture file, its description, the text that follows it). */
export function parseBook(md) {
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(md);
  const front = fm ? yaml.load(fm[1]) ?? {} : {};
  const body = fm ? md.slice(fm[0].length) : md;
  const pages = [];
  let cur = null;
  for (const raw of body.split('\n')) {
    const line = raw.trim();
    const img = /^!\[([^\]]*)\]\([^)]*\/([^/)]+\.(?:jpe?g|png))\)/i.exec(line);
    if (img) {
      cur = { im: img[2], alt: clean(img[1]), text: [] };
      pages.push(cur);
      continue;
    }
    if (!line || line.startsWith('#') || /^\{:.*\}$/.test(line)) continue;
    if (cur) cur.text.push(line);
  }
  return {
    title: clean(String(front.title ?? (/^#\s+(.+)$/m.exec(body) ?? [])[1] ?? '')),
    pages: pages.map((p) => ({ ...p, text: clean(p.text.join(' ')) })).filter((p) => p.text && /\p{L}/u.test(p.text)),
  };
}

const report = {};
const out = { en: [], fr: [] };
for (const slug of readdirSync(root).filter((d) => !d.startsWith('_') && !d.startsWith('.')).sort()) {
  for (const lang of Object.keys(out)) {
    const f = join(root, slug, lang, 'index.md');
    if (!existsSync(f)) continue;
    const r = (report[lang] ??= { seen: 0, kept: 0, license: 0, size: 0, screen: 0, empty: 0 });
    r.seen++;
    const m = TITLES[slug];
    if (!m || !/creativecommons\.org\/licenses\/by\/4\.0/.test(String(m.rights ?? meta.titles?.[slug]?.rights ?? ''))) {
      r.license++;
      continue;
    }
    const b = parseBook(readFileSync(f, 'utf8'));
    if (!b.title || b.pages.length === 0) {
      r.empty++;
      continue;
    }
    const texts = b.pages.map((p) => p.text);
    const total = texts.reduce((a, p) => a + words(p).length, 0);
    if (texts.length < 3 || texts.length > 24 || total > 420 || texts.some((p) => words(p).length > 60)) {
      r.size++;
      continue;
    }
    if (blockedHit(lang, [b.title, ...texts, ...b.pages.map((p) => p.alt)].join(' '))) {
      r.screen++;
      continue;
    }
    const tr = m.translations?.[lang]?.translator;
    out[lang].push({
      id: `bd-${lang}-${slug}`,
      src: 'bd',
      n: slug,
      t: b.title,
      p: texts,
      im: b.pages.map((p) => p.im),
      alt: b.pages.map((p) => p.alt),
      lv: level(texts),
      w: total,
      img: 'files',
      by: { text: String(m.creator ?? 'Book Dash volunteers'), ill: '', tr: tr ? String(tr) : undefined, lic: 'CC-BY-4.0', link: `https://bookdash.org` },
    });
    r.kept++;
  }
}
// LEON-team adaptations (CC BY allows adaptations with credit): same pages, same pictures.
// scripts/bookdash-translations/{lang}.json: { slug: { t, p[] } }; alt-{lang}.json holds the
// picture descriptions translated from Book Dash's English alt text (same order), so a
// screen reader describes the pictures in the language of the book.
const TR_DIR = new URL('./bookdash-translations/', import.meta.url).pathname;
for (const f of readdirSync(TR_DIR).filter((x) => /^[a-z]{2}\.json$/.test(x))) {
  const lang = f.slice(0, -5);
  const tr = JSON.parse(readFileSync(join(TR_DIR, f), 'utf8'));
  const altFile = join(TR_DIR, `alt-${f}`);
  const alts = existsSync(altFile) ? JSON.parse(readFileSync(altFile, 'utf8')) : {};
  const list = (out[lang] ??= []);
  for (const [slug, v] of Object.entries(tr)) {
    if (slug.startsWith('_')) continue;
    const base = out.en.find((b) => b.n === slug);
    if (!base || base.p.length !== v.p.length) throw new Error(`adaptation ${lang}/${slug}: source missing or page count differs`);
    if (list.some((b) => b.n === slug)) continue;
    const alt = alts[slug];
    if (alt && alt.length !== base.p.length) throw new Error(`adaptation ${lang}/${slug}: ${alt.length} picture descriptions for ${base.p.length} pages`);
    const hit = blockedHit(lang, [v.t, ...v.p, ...(alt ?? [])].join(' '));
    if (hit) throw new Error(`adaptation ${lang}/${slug} trips the screen: ${hit}`);
    const total = v.p.reduce((a, p) => a + words(p).length, 0);
    const { alt: _alt, ...rest } = base;
    list.push({ ...rest, id: `bd-${lang}-${slug}`, t: v.t, p: v.p, ...(alt ? { alt } : {}), lv: level(v.p), w: total, by: { ...base.by, tr: 'LEON (adaptation, review pending)' }, ad: true });
  }
  (report[lang] ??= {}).adapted = list.filter((b) => b.ad).length;
}
for (const [lang, books] of Object.entries(out)) {
  books.sort((a, b) => a.lv - b.lv || a.w - b.w);
  writeFileSync(join(OUT, `bd-${lang}.json`), JSON.stringify(books));
}
writeFileSync(join(OUT, 'BOOKDASH_IMPORT_REPORT.json'), JSON.stringify({ importedAt: new Date().toISOString().slice(0, 10), report, totals: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])) }, null, 2) + '\n');
console.log(JSON.stringify(report), Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])));
