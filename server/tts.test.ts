import { describe, expect, it } from 'vitest';

import { AudioCache, checkTtsText, handleTts, type TtsProvider } from './src/tts';

describe('gateway TTS (book text only, key server-side)', () => {
  it('accepts short screened book text and refuses anything else', () => {
    expect(checkTtsText('fr-FR', 'Le chat dort sur le tapis.').ok).toBe(true);
    expect(checkTtsText('de-DE', 'Hallo').ok).toBe(false);
    expect(checkTtsText('en-US', 'x'.repeat(281)).ok).toBe(false);
    expect(checkTtsText('en-US', 'Call 0612345678').ok).toBe(false);
    expect(checkTtsText('en-US', 'see https://example.com').ok).toBe(false);
    expect(checkTtsText('en-US', '   ').ok).toBe(false);
  });

  it('synthesises once and serves later requests from the cache', async () => {
    let calls = 0;
    const p: TtsProvider = { synthesize: async () => (calls++, new Uint8Array([1, 2, 3])) };
    const cache = new AudioCache();
    const url = '/v1/tts?locale=en-US&text=' + encodeURIComponent('The cat naps.');
    expect((await handleTts(url, p, cache)).status).toBe(200);
    expect((await handleTts(url, p, cache)).audio).toEqual(new Uint8Array([1, 2, 3]));
    expect(calls).toBe(1);
  });

  it('a provider failure is a 502 (the app falls back to the phone voice)', async () => {
    const p: TtsProvider = { synthesize: async () => Promise.reject(new Error('down')) };
    expect((await handleTts('/v1/tts?locale=en-US&text=Hi', p, new AudioCache())).status).toBe(502);
  });

  it('the LRU cache evicts the oldest clips past its byte cap', () => {
    const c = new AudioCache(5);
    c.set('a', new Uint8Array(3));
    c.set('b', new Uint8Array(3));
    expect(c.get('a')).toBeUndefined();
    expect(c.get('b')).toBeDefined();
  });
});
