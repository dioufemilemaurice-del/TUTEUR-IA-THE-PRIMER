import { describe, expect, it } from 'vitest';

import { clipId, voiceBudget, voiceLines } from '../../src/core/voice/clips';

describe('pre-rendered voice lines', () => {
  it('ids are stable and depend on locale and normalised text', () => {
    expect(clipId('fr-FR', 'Le  chat ')).toBe(clipId('fr-FR', 'Le chat'));
    expect(clipId('fr-FR', 'chat')).not.toBe(clipId('en-US', 'chat'));
    expect(clipId('en-US', 'cat')).toMatch(/^[0-9a-f]{8}$/);
  });

  it('cover sounds (flagged for human QA), words and stories, within a small budget', () => {
    for (const l of ['en-US', 'fr-FR', 'es-ES', 'pt-BR'] as const) {
      const lines = voiceLines(l);
      expect(lines.some((x) => x.kind === 'sound' && x.qa)).toBe(true);
      expect(lines.some((x) => x.kind === 'word')).toBe(true);
      expect(new Set(lines.map((x) => x.text)).size).toBe(lines.length);
      // The whole fixed voice of one language costs less than 10 000 characters to render.
      expect(voiceBudget(lines).characters).toBeLessThan(10_000);
    }
  });
});
