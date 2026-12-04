import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { renderTune, TUNE_IDS, tuneSeconds } from '../../src/core/audio/music';
import { encodeWav, renderSound, SAMPLE_RATE, SOUND_IDS } from '../../src/core/audio/synth';

const DIR = join(__dirname, '../../assets/sounds');

describe('sound kit', () => {
  it('renders every sound deterministically, below -3 dBFS, ending in silence', () => {
    for (const id of SOUND_IDS) {
      const a = renderSound(id);
      const b = renderSound(id);
      expect(a).toEqual(b);
      expect(a.length).toBeGreaterThan(SAMPLE_RATE * 0.05);
      expect(a.length).toBeLessThan(SAMPLE_RATE * 2);
      const peak = a.reduce((m, s) => Math.max(m, Math.abs(s)), 0);
      expect(peak).toBeGreaterThan(0.05);
      expect(peak).toBeLessThanOrEqual(0.7081);
      expect(Math.abs(a[a.length - 1]!)).toBeLessThan(0.01);
    }
  });

  it('keeps the "try again" sound quieter than the "correct" sound (no punishment)', () => {
    const rms = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
    expect(rms(renderSound('tryAgain'))).toBeLessThan(rms(renderSound('chime')));
  });

  it('assets/sounds matches the recipes (UPDATE_SOUNDS=1 to re-render)', () => {
    if (process.env.UPDATE_SOUNDS) mkdirSync(DIR, { recursive: true });
    for (const id of SOUND_IDS) {
      const file = join(DIR, `${id}.wav`);
      const wav = encodeWav(renderSound(id));
      if (process.env.UPDATE_SOUNDS) writeFileSync(file, wav);
      expect(existsSync(file)).toBe(true);
      expect(Buffer.compare(readFileSync(file), Buffer.from(wav))).toBe(0);
    }
  });

  it('renders the backing tunes as seamless loops that sit under Leon’s voice', () => {
    if (process.env.UPDATE_SOUNDS) mkdirSync(DIR, { recursive: true });
    for (const id of TUNE_IDS) {
      const a = renderTune(id);
      expect(a).toEqual(renderTune(id));
      expect(a.length).toBe(Math.round(tuneSeconds(id) * SAMPLE_RATE));
      const peak = a.reduce((m, s) => Math.max(m, Math.abs(s)), 0);
      expect(peak).toBeCloseTo(0.5, 3); // -6 dBFS
      // Seamless: the jump from the last sample back to the first is small.
      expect(Math.abs(a[a.length - 1]! - a[0]!)).toBeLessThan(0.05);
      const file = join(DIR, `music-${id}.wav`);
      const wav = encodeWav(a);
      if (process.env.UPDATE_SOUNDS) writeFileSync(file, wav);
      expect(Buffer.compare(readFileSync(file), Buffer.from(wav))).toBe(0);
    }
  });
});
