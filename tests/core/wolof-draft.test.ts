import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { LOCALES } from '../../src/core/types';
import { WOLOF_DRAFT } from '../../src/core/curriculum/wolof-draft';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)]));
}

describe('Wolof draft', () => {
  it('stays a draft: not a teaching language, not imported by the app', () => {
    expect(WOLOF_DRAFT.status).toBe('needs-expert-review');
    expect(LOCALES.some((l) => l.startsWith('wo'))).toBe(false);
    const importers = files('src').filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('wolof-draft.ts') && readFileSync(f, 'utf8').includes('wolof-draft'));
    expect(importers).toEqual([]);
  });
});
