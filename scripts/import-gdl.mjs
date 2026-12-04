#!/usr/bin/env node
/**
 * Import openly licensed picture books from the Global Digital Library
 * (https://digitallibrary.io, content API: https://content.digitallibrary.io/api/).
 *
 * For each CC-BY-4.0 book in en / fr / pt-br (levels 1–4, not "Test"), the
 * ePUB is downloaded once, its pages are read (text + picture file name), the
 * credits pages are dropped, and the same size and child-safety screens as
 * scripts/import-open-library.mjs apply. Only text and metadata are stored in
 * the app; pictures stay in the GDL ePUB, which the phone app downloads when a
 * child opens the book (see src/services/openBooks.ts).
 *
 * Usage: node scripts/import-gdl.mjs <work-dir>
 * Needs `unzip` on PATH. Writes src/content/open-library/gdl-{en,fr,pt}.json.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const work = process.argv[2];
if (!work) {
  console.error('usage: import-gdl.mjs <work-dir>');
  process.exit(1);
}
mkdirSync(work, { recursive: true });
const OUT = new URL('../src/content/open-library/', import.meta.url).pathname;
const API = 'https://content.digitallibrary.io/wp-json/content-api/v1/books/';
const { BLOCKED } = JSON.parse(readFileSync(new URL('../src/core/library/blocked-words.json', import.meta.url), 'utf8'));

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const words = (s) => s.split(/\s+/).filter((w) => /\p{L}/u.test(w));
const blockedHit = (lang, text) => {
  const t = norm(text);
  const toks = new Set(t.split(/[^\p{L}]+/u));
  return (BLOCKED[lang] ?? []).find((w) => (w.includes(' ') ? t.includes(w) : toks.has(w)));
};
const level = (pages) => {
  const n = pages.reduce((a, p) => a + words(p).length, 0);
  const per = n / pages.length;
  if (per <= 9 && n <= 90) return 1;
  if (per <= 16 && n <= 170) return 2;
  if (per <= 28 && n <= 300) return 3;
  return 4;
};
const decode = (s) =>
  s
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
const CREDIT = /(author|illustrator|translator|auteur|illustrat|traduct|autor|ilustra|tradu|licen[cs]|creative commons|storyweaver|room to read|copyright|©|isbn|www\.|http)/i;

const LANGS = [
  ['en', 'en'],
  ['fr', 'fr'],
  ['pt-br', 'pt'],
];

async function get(url, tries = 3) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${r.status}`);
      return r;
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((ok) => setTimeout(ok, 1500 * (i + 1)));
    }
  }
}

function readEpub(file) {
  const ls = (p) => execFileSync('unzip', ['-p', file, p], { encoding: 'utf8', maxBuffer: 16 << 20 });
  const opf = ls('OEBPS/package.opf');
  const hrefs = Object.fromEntries([...opf.matchAll(/<item id="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]));
  const spine = [...opf.matchAll(/<itemref idref="([^"]+)"/g)].map((m) => hrefs[m[1]]).filter(Boolean);
  const pages = [];
  for (const href of spine) {
    const x = ls(`OEBPS/${href}`);
    const text = decode([...x.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1]).join(' '));
    const img = (x.match(/<img[^>]*src="([^"]+)"/) ?? [])[1];
    pages.push({ text, img });
  }
  return pages;
}

const out = {};
const report = {};
for (const [gl, lang] of LANGS) {
  const list = (await (await get(API + gl)).json()).books;
  const r = (report[gl] = { listed: list.length, license: 0, level: 0, noEpub: 0, failed: 0, size: 0, screen: 0, kept: 0 });
  const keep = [];
  const todo = [];
  for (const b of list) {
    const lic = (b.license ?? []).map((x) => x.name.toUpperCase());
    if (!lic.includes('CC-BY-4.0')) {
      r.license++;
      continue;
    }
    const topics = (b.topic ?? []).map((t) => t.name);
    if (topics.includes('Test') || topics.includes('Level 5')) {
      r.level++;
      continue;
    }
    const id = (b.epubUrl ?? '').match(/book\/(\d+)/)?.[1];
    if (!id) {
      r.noEpub++;
      continue;
    }
    if (blockedHit(lang, `${b.title} ${b.description ?? ''}`)) {
      r.screen++;
      continue;
    }
    todo.push({ b, id });
  }
  let i = 0;
  const worker = async () => {
    while (i < todo.length) {
      const { b, id } = todo[i++];
      const file = join(work, `${gl}-${id}.epub`);
      try {
        // Downloads through a proxy can arrive truncated: test the zip and retry.
        for (let attempt = 0; attempt < 4; attempt++) {
          if (!existsSync(file)) writeFileSync(file, Buffer.from(await (await get(`https://content.digitallibrary.io/wp-json/epub-generator/v1/book/${id}`)).arrayBuffer()));
          try {
            execFileSync('unzip', ['-tqq', file], { stdio: 'ignore' });
            break;
          } catch {
            rmSync(file);
            await new Promise((ok) => setTimeout(ok, 2000 * (attempt + 1)));
          }
        }
        const raw = readEpub(file);
        rmSync(file);
        // Drop the title/credits pages and pages with no story text.
        const pages = raw.filter((p, k) => p.text && !(CREDIT.test(p.text) && (k === 0 || k >= raw.length - 3)));
        const total = pages.reduce((a, p) => a + words(p.text).length, 0);
        if (pages.length < 3 || pages.length > 24 || total > 420 || pages.some((p) => words(p.text).length > 60)) {
          r.size++;
          continue;
        }
        if (blockedHit(lang, pages.map((p) => p.text).join(' '))) {
          r.screen++;
          continue;
        }
        const credits = raw.filter((p) => CREDIT.test(p.text)).map((p) => p.text).join(' ').slice(0, 300);
        keep.push({
          id: `gdl-${lang}-${id}`,
          src: 'gdl',
          n: id,
          t: decode(b.title),
          p: pages.map((p) => p.text),
          im: pages.map((p) => p.img ?? ''),
          lv: level(pages.map((p) => p.text)),
          w: total,
          img: 'epub',
          by: { text: credits || (b.publisher ?? ''), ill: '', lic: 'CC-BY-4.0', pub: b.publisher || undefined, link: b.postLink },
        });
        r.kept++;
      } catch (e) {
        r.failed++;
        if (existsSync(file)) rmSync(file);
      }
      if ((r.kept + r.size + r.screen + r.failed) % 50 === 0) console.log(gl, JSON.stringify(r));
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  keep.sort((a, b) => a.lv - b.lv || a.w - b.w);
  out[lang] = keep;
  writeFileSync(join(OUT, `gdl-${lang}.json`), JSON.stringify(keep));
  console.log(gl, JSON.stringify(r));
}
writeFileSync(join(OUT, 'GDL_IMPORT_REPORT.json'), JSON.stringify({ importedAt: new Date().toISOString().slice(0, 10), report, totals: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])) }, null, 2) + '\n');
