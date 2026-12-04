import { bell, hum, N, SAMPLE_RATE } from './synth';

/**
 * Leon's backing tunes — original melodies written for LEON, synthesised from
 * the same bell/hum voices as the sound kit, all in C major pentatonic (D-026).
 * Each tune is a seamless loop of 16 beats; Leon chants the words over it.
 * Rendered to assets/sounds/music-*.wav by tests/core/sounds.test.ts.
 */

export type TuneId = 'bounce' | 'march' | 'lullaby';
export const TUNE_IDS: TuneId[] = ['bounce', 'march', 'lullaby'];

type Note = keyof typeof N | null;

interface Tune {
  bpm: number;
  /** One entry per half beat (32 for 16 beats); null = rest. */
  melody: Note[];
  /** One root per bar (4 bars of 4 beats). */
  bass: number[];
  gain: number;
}

const _ = null;

export const TUNES: Record<TuneId, Tune> = {
  // Letters song: hopping thirds, ends back home on C.
  bounce: {
    bpm: 116,
    melody: ['C5', _, 'E5', _, 'G5', 'E5', 'D5', _, 'E5', _, 'G5', _, 'A5', 'G5', 'E5', _, 'D5', _, 'E5', 'D5', 'C5', _, 'D5', _, 'E5', 'G5', 'E5', 'D5', 'C5', _, _, _],
    bass: [N.C4 / 2, N.A4 / 4, N.D4 / 2, N.G4 / 4],
    gain: 0.22,
  },
  // Counting song: steady steps up, one note per number.
  march: {
    bpm: 104,
    melody: ['C5', _, 'D5', _, 'E5', _, 'G5', _, 'A5', _, 'G5', _, 'E5', _, 'D5', _, 'C5', _, 'E5', _, 'G5', _, 'C6', _, 'A5', _, 'G5', _, 'E5', 'D5', 'C5', _],
    bass: [N.C4 / 2, N.G4 / 4, N.A4 / 4, N.C4 / 2],
    gain: 0.2,
  },
  // Goodnight song: slow and low, long notes.
  lullaby: {
    bpm: 80,
    melody: ['E5', _, _, 'D5', 'C5', _, _, _, 'D5', _, 'E5', _, 'G5', _, _, _, 'A5', _, 'G5', _, 'E5', _, 'D5', _, 'C5', _, _, _, _, _, _, _],
    bass: [N.C4 / 2, N.A4 / 4, N.G4 / 4, N.C4 / 2],
    gain: 0.17,
  },
};

export function tuneSeconds(id: TuneId) {
  return (16 * 60) / TUNES[id].bpm;
}

export function renderTune(id: TuneId): Float32Array {
  const t = TUNES[id];
  const beat = 60 / t.bpm;
  const total = Math.round(tuneSeconds(id) * SAMPLE_RATE);
  // Render 1 bar longer, then fold the tail onto the start so the loop is seamless.
  const out = new Float32Array(total + Math.round(4 * beat * SAMPLE_RATE));
  t.melody.forEach((n, i) => {
    if (!n) return;
    let held = 1;
    while (i + held < t.melody.length && t.melody[i + held] === null && held < 4) held++;
    bell(out, (i * beat) / 2, N[n], Math.max(0.35, (held * beat) / 2 + 0.2), t.gain, id === 'lullaby' ? 0.15 : 0.3);
  });
  t.bass.forEach((f, bar) => hum(out, bar * 4 * beat, f * 2, 4 * beat * 0.95, t.gain * 0.8));
  for (let b = 0; b < 16; b++) if (id !== 'lullaby') bell(out, b * beat, N.C7, 0.05, b % 4 === 0 ? 0.035 : 0.02, 0);
  const loop = out.slice(0, total);
  for (let i = total; i < out.length; i++) loop[i - total] += out[i]!;
  // Normalise to -6 dBFS: music sits under Leon's voice.
  const peak = loop.reduce((m, s) => Math.max(m, Math.abs(s)), 0) || 1;
  for (let i = 0; i < loop.length; i++) loop[i] = (loop[i]! / peak) * 0.5;
  return loop;
}
