import { describe, expect, it } from 'vitest';

import { matchPageReading } from '../../src/core/agent/assessment';

describe('reading a page aloud', () => {
  it('matches words in order, ignoring case, punctuation and accents', () => {
    const r = matchPageReading('Le roi rit sous la pluie.', [{ transcript: 'le roi rit sous la pluie', confidence: 0.8 }]);
    expect(r.outcome).toBe('read');
    expect(r.heard.every(Boolean)).toBe(true);
    expect(matchPageReading('¡Ya está en casa!', [{ transcript: 'ya esta en casa', confidence: 0.6 }]).outcome).toBe('read');
  });

  it('uses the best hypothesis and tolerates a skipped or extra word', () => {
    const r = matchPageReading('Dot can nap on a mat.', [
      { transcript: 'dog can', confidence: 0.9 },
      { transcript: 'dot can um nap on the mat', confidence: 0.4 },
    ]);
    expect(r.heard).toEqual([true, true, true, true, false, true]);
    expect(r.outcome).toBe('read');
  });

  it('says partly or unclear, never wrong', () => {
    expect(matchPageReading('Gus the pup digs in the mud.', [{ transcript: 'gus the pup', confidence: 0.5 }]).outcome).toBe('partly');
    expect(matchPageReading('Gus the pup digs in the mud.', []).outcome).toBe('unclear');
  });
});
