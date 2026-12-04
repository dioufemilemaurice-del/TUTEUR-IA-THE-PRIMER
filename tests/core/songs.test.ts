import { describe, expect, it } from 'vitest';

import { LOCALES } from '../../src/core/types';
import { countingSong, lettersSong, songsFor } from '../../src/core/songs/songs';

describe('Leon’s songs', () => {
  it('sings only the sounds this child has met', () => {
    const s = lettersSong('en-US', ['m', 'a', 's']);
    const body = s.lines.slice(1).map((l) => l.text).join(' ');
    expect(body).toMatch(/moon/);
    expect(body).toMatch(/apple/);
    expect(body).not.toMatch(/pig|nest/);
  });

  it('has three songs in every language, with short lines and no pressure words', () => {
    for (const locale of LOCALES) {
      const songs = songsFor(locale, ['m', 'a']);
      expect(songs).toHaveLength(3);
      for (const s of songs) {
        expect(s.lines.length).toBeGreaterThanOrEqual(3);
        for (const l of s.lines) {
          expect(l.text.length).toBeLessThan(120);
          expect(l.text).not.toMatch(/hurry|streak|lose|vite|perds|pierdes|perde/i);
        }
      }
    }
  });

  it('counts to ten in the child’s language', () => {
    expect(countingSong('pt-BR').lines.map((l) => l.text).join(' ')).toMatch(/um, dois, três, quatro, cinco/);
    expect(countingSong('es-ES').lines.map((l) => l.text).join(' ')).toMatch(/seis, siete, ocho, nueve, diez/);
  });
});
