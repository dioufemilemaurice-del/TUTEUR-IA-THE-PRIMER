#!/usr/bin/env node
/**
 * Import openly licensed picture books into LEON's shared-reading library.
 *
 * Sources (all from https://github.com/global-asp, texts in Markdown):
 *   - asp-source   African Storybook (https://africanstorybook.org) — en, fr, pt
 *   - pb-source    Pratham Books / StoryWeaver (https://storyweaver.org.in) — en
 *   - global-pb    community translations of Pratham Books stories — fr, es, pt
 *   - sbc-source   Storybooks Canada / Global Storybooks: African Storybook
 *                  stories retold by named translators — es, fr, pt (pictures
 *                  in gsn-imagebank; the README's table gives each licence)
 * Illustrations are NOT copied: the app loads them on demand from the matching
 * image bank (asp-imagebank, pb-imagebank) and works without them.
 *
 * Kept: CC-BY or public-domain books only (no NC/SA: LEON may be sold),
 * 3–24 pages, at most 60 words a page and 420 words in all, and nothing that
 * trips the child-safety screen (src/core/library/screen.ts mirrors this list
 * and its test re-checks every imported book).
 *
 * Usage: node scripts/import-open-library.mjs /path/to/dir-with-clones
 * (the dir holds asp-source, pb-source, global-pb, and optionally blob-less
 * clones of asp-imagebank and pb-imagebank to count each book's pictures).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
if (!root) {
  console.error('usage: import-open-library.mjs <libs-dir>');
  process.exit(1);
}
const OUT = new URL('../src/content/open-library/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const { BLOCKED } = JSON.parse(readFileSync(new URL('../src/core/library/blocked-words.json', import.meta.url), 'utf8'));

const SOURCES = [
  { dir: 'asp-source', src: 'asp', bank: 'asp-imagebank', langs: ['en', 'fr', 'pt'] },
  { dir: 'pb-source', src: 'pb', bank: 'pb-imagebank', langs: ['en'] },
  { dir: 'global-pb', src: 'gpb', bank: 'pb-imagebank', langs: ['fr', 'es', 'pt'] },
  { dir: 'sbc-source', src: 'sbc', bank: 'gsn-imagebank', langs: ['es', 'fr', 'pt'] },
];

// gsn-imagebank's README lists the exact CC licence version of each story's pictures.
function gsnLicences() {
  const f = join(root, 'gsn-imagebank', 'README.md');
  const m = new Map();
  if (!existsSync(f)) return m;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const r = /^(\d{4}) \|.*creativecommons\.org\/licenses\/([a-z-]+)\/(\d\.\d)/.exec(line);
    if (r) m.set(r[1], { kind: r[2], version: r[3] });
  }
  return m;
}
const GSN = gsnLicences();

function imageCounts(bank) {
  const dir = join(root, bank);
  const counts = new Map();
  if (!existsSync(dir)) return counts;
  const out = execFileSync('git', ['-C', dir, 'ls-tree', '-r', '--name-only', 'HEAD'], { encoding: 'utf8', maxBuffer: 64 << 20 });
  for (const line of out.split('\n')) {
    const m = /^(?:medium\/)?(\d{4})\/\d+\.jpg$/.exec(line);
    if (m) counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
  }
  return counts;
}

const clean = (s) =>
  s
    .replace(/\\([*_[\]()#])/g, '$1')
    .replace(/[*_]{1,2}([^*_]+)[*_]{1,2}/g, '$1')
    .replace(/\s+/g, ' ')
    .replace(/ ([,.!?;:])/g, (m, p) => (/[!?;:]/.test(p) ? m : p))
    .trim();

function parse(md) {
  const parts = md.split(/^##\s*$/m);
  const title = clean((parts[0].match(/^#\s+(.+)$/m) ?? [])[1] ?? '');
  const meta = parts[parts.length - 1];
  const field = (k) => clean((meta.match(new RegExp(`\\*\\s*${k}:\\s*(.+)`)) ?? [])[1] ?? '').replace(/^\[|\]$/g, '');
  const pages = parts.slice(1, -1).map(clean).filter(Boolean);
  return { title, pages, license: field('License'), text: field('Text'), illustration: field('Illustration'), translation: field('Translation') };
}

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

const report = {};
const byLang = { en: [], fr: [], es: [], pt: [] };
for (const s of SOURCES) {
  const imgs = imageCounts(s.bank);
  for (const lang of s.langs) {
    const dir = join(root, s.dir, lang);
    if (!existsSync(dir)) continue;
    const r = (report[`${s.src}/${lang}`] = { seen: 0, kept: 0, license: 0, size: 0, screen: 0, empty: 0 });
    for (const f of readdirSync(dir).filter((x) => /^\d{4}_.*\.md$/.test(x)).sort()) {
      r.seen++;
      const n = f.slice(0, 4);
      const b = parse(readFileSync(join(dir, f), 'utf8'));
      if (!b.title || b.pages.length === 0) {
        r.empty++;
        continue;
      }
      if (!/^(CC-BY|CC BY|Public Domain)$/i.test(b.license)) {
        r.license++;
        continue;
      }
      const total = b.pages.reduce((a, p) => a + words(p).length, 0);
      if (b.pages.length < 3 || b.pages.length > 24 || total > 420 || b.pages.some((p) => words(p).length > 60)) {
        r.size++;
        continue;
      }
      const hit = blockedHit(lang, [b.title, ...b.pages].join(' '));
      if (hit) {
        r.screen++;
        continue;
      }
      let lic = /public/i.test(b.license) ? 'PD' : 'CC-BY-4.0';
      if (s.src === 'sbc') {
        // The same story already came from African Storybook in this language: keep that one.
        if (byLang[lang].some((x) => x.src === 'asp' && x.n === n)) {
          (r.dup = (r.dup ?? 0) + 1);
          continue;
        }
        const g = GSN.get(n);
        if (!g || g.kind !== 'by') {
          r.license++;
          continue;
        }
        lic = g.version === '3.0' ? 'CC-BY-3.0' : 'CC-BY-4.0';
      }
      const ic = imgs.get(n) ?? 0;
      byLang[lang].push({
        id: `${s.src}-${lang}-${n}`,
        src: s.src,
        n,
        t: b.title,
        p: b.pages,
        lv: level(b.pages),
        w: total,
        // Pictures: 01.jpg is the cover, page i uses (i+1).jpg — only when the bank's count matches.
        img: ic === b.pages.length + 1 ? 'pages' : ic > 0 ? 'cover' : 'none',
        by: { text: b.text, ill: b.illustration, tr: b.translation || undefined, lic },
      });
      r.kept++;
    }
  }
}
// LEON-team adaptations (CC-BY allows adaptations with credit): same pages, same pictures.
const TR_DIR = new URL('./open-library-translations/', import.meta.url).pathname;
for (const lang of Object.keys(byLang)) {
  const file = join(TR_DIR, `${lang}.json`);
  if (!existsSync(file)) continue;
  const tr = JSON.parse(readFileSync(file, 'utf8'));
  for (const [src, books] of Object.entries(tr)) {
    if (src.startsWith('_')) continue;
    for (const [n, v] of Object.entries(books)) {
      const base = byLang.en.find((b) => b.src === src && b.n === n);
      if (!base || base.p.length !== v.p.length) throw new Error(`translation ${lang}/${src}/${n}: source missing or page count differs`);
      if (byLang[lang].some((b) => b.src === src && b.n === n)) continue;
      // A human translation of the same African Storybook story (Global Storybooks) wins over ours.
      if (src === 'asp' && byLang[lang].some((b) => b.src === 'sbc' && b.n === n)) continue;
      const hit = blockedHit(lang, [v.t, ...v.p].join(' '));
      if (hit) throw new Error(`translation ${lang}/${n} trips the screen: ${hit}`);
      const total = v.p.reduce((a, p) => a + words(p).length, 0);
      byLang[lang].push({ ...base, id: `${src}-${lang}-${n}`, t: v.t, p: v.p, lv: level(v.p), w: total, by: { ...base.by, tr: 'LEON (adaptation, review pending)' }, ad: true });
    }
  }
}
for (const [lang, books] of Object.entries(byLang)) {
  books.sort((a, b) => a.lv - b.lv || a.w - b.w);
  writeFileSync(join(OUT, `${lang}.json`), JSON.stringify(books));
}
writeFileSync(join(OUT, 'IMPORT_REPORT.json'), JSON.stringify({ importedAt: new Date().toISOString().slice(0, 10), report, totals: Object.fromEntries(Object.entries(byLang).map(([k, v]) => [k, v.length])) }, null, 2) + '\n');
console.log(JSON.stringify(report, null, 1));
console.log(Object.fromEntries(Object.entries(byLang).map(([k, v]) => [k, v.length])));
