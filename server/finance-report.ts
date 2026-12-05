import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { renderReport } from './src/finance';

/**
 * Writes docs/FINANCE_MODEL.md from the pure model in src/finance.ts.
 *   cd server && npm run finance          (esbuild bundle + node, no extra dependency)
 *   npx tsx server/finance-report.ts      (if tsx is available)
 * Optional argument: output path.
 */
function repoRoot(from: string): string {
  let d = resolve(from);
  while (!existsSync(join(d, 'docs', 'DECISIONS.md'))) {
    const up = dirname(d);
    if (up === d) throw new Error('docs/DECISIONS.md not found above the current directory');
    d = up;
  }
  return d;
}

const out = process.argv[2] ?? join(repoRoot(process.cwd()), 'docs', 'FINANCE_MODEL.md');
writeFileSync(out, renderReport() + '\n');
console.log(`finance model written to ${out}`);
