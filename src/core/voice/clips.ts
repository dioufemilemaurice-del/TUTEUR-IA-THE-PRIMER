import { graphemeTable, programmeFor, inventory } from '../curriculum/programme';
import { STORIES } from '../curriculum/content';
import type { Locale } from '../types';

/**
 * Pre-rendered voice clips (D-043). Every fixed line LEON speaks — isolated
 * sounds, taught words, heart words, the hand-written stories — can be
 * rendered once at build time with a natural voice (scripts/voice/render.mts,
 * ElevenLabs; the key stays on the build machine) and bundled as small MP3s.
 * At run time, speak() plays the clip when one exists for the exact line and
 * falls back to the phone's voice otherwise. Lines that contain the child's
 * name are never pre-rendered or sent anywhere.
 */

export type LineKind = 'sound' | 'word' | 'story';
export interface VoiceLine {
  text: string;
  kind: LineKind;
  /** Needs a human listening check before release (isolated phonemes are hard for any TTS). */
  qa?: boolean;
}

export const normalizeLine = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Stable id of a line (FNV-1a, 32 bit, hex). Same function in the app and the render script. */
export function clipId(locale: Locale, text: string): string {
  let h = 0x811c9dc5;
  const s = `${locale}|${normalizeLine(text)}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** Every fixed line worth a natural voice, deduplicated, for one language. */
export function voiceLines(locale: Locale): VoiceLine[] {
  const out = new Map<string, VoiceLine>();
  const add = (text: string, kind: LineKind, qa = false) => {
    const t = normalizeLine(text);
    if (t && !out.has(t)) out.set(t, { text: t, kind, qa });
  };
  const table = graphemeTable(locale);
  for (const g of Object.values(table)) {
    add(g.say, 'sound', true);
    add(g.keyword, 'word');
  }
  const p = programmeFor(locale);
  if (p) {
    for (const g of inventory(p)) {
      add(g.say, 'sound', true);
      add(g.key, 'word');
    }
    for (const u of p.units) for (const w of u.words.split(/\s+/).filter(Boolean)) add(w, 'word');
    for (const group of p.heartWords) for (const w of group) add(w, 'word');
  }
  for (const s of STORIES.filter((x) => x.locale === locale)) {
    add(s.title, 'story');
    for (const pg of s.pages) {
      add(pg.text, 'story');
      for (const w of pg.text.split(/\s+/)) add(w.replace(/[^\p{L}'’-]/gu, ''), 'word');
    }
    if (s.question) {
      add(s.question.prompt, 'story');
      for (const c of s.question.choices) add(c, 'word');
    }
  }
  return [...out.values()];
}

export function voiceBudget(lines: VoiceLine[]): { lines: number; characters: number } {
  return { lines: lines.length, characters: lines.reduce((a, l) => a + l.text.length, 0) };
}
