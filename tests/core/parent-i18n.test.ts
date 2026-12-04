import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { PLANS } from '../../src/core/plans';
import { PARENT_STRINGS, parentT } from '../../src/state/parent-i18n';

describe('parent space translations', () => {
  it('has French, Spanish and Portuguese for every string the parent space uses', () => {
    const src = readFileSync('src/app/parent.tsx', 'utf8');
    const used = [...src.matchAll(/\bx\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1]!);
    const plans = PLANS.flatMap((p) => [p.name, p.price, ...p.includes]);
    const missing = [...new Set([...used, ...plans])].filter((k) => !PARENT_STRINGS[k]);
    expect(missing).toEqual([]);
    expect(used.length).toBeGreaterThan(60);
    for (const [k, v] of Object.entries(PARENT_STRINGS)) {
      for (const t of v) {
        expect(t.length).toBeGreaterThan(0);
        // Same placeholders in every language.
        expect((t.match(/\{\w+\}/g) ?? []).sort()).toEqual((k.match(/\{\w+\}/g) ?? []).sort());
      }
    }
  });

  it('fills placeholders and falls back to English', () => {
    expect(parentT('pt-BR')('Received {n} child profile(s).', { n: 2 })).toBe('2 perfil(is) recebido(s).');
    expect(parentT('en-US')('Delete {name}’s data', { name: 'Ana' })).toBe('Delete Ana’s data');
    expect(parentT('es-ES')('not a key')).toBe('not a key');
  });
});
