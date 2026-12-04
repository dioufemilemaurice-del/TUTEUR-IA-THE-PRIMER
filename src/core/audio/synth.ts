/**
 * LEON sound kit — every sound effect is synthesised here from sine waves,
 * envelopes and seeded noise. No sample libraries, no recordings: the assets
 * in assets/sounds/ are rendered from these recipes (tests/core/sounds.test.ts,
 * `UPDATE_SOUNDS=1 npx vitest run tests/core/sounds.test.ts`) and are original
 * by construction (CLAUDE.md non-negotiable 8).
 *
 * Sound rules (docs/DECISIONS.md D-019):
 * - soft attacks, nothing louder than -3 dBFS, short tails;
 * - a "try again" sound is warm and quiet, never a buzzer (no guilt);
 * - everything sits in one key (C major pentatonic) so sounds that overlap
 *   still agree with each other and with Leon's songs.
 */

export const SAMPLE_RATE = 22050;

export type SoundId = 'tap' | 'pop' | 'chime' | 'tryAgain' | 'sparkle' | 'spark' | 'fanfare' | 'page' | 'whoosh' | 'count';

export const SOUND_IDS: SoundId[] = ['tap', 'pop', 'chime', 'tryAgain', 'sparkle', 'spark', 'fanfare', 'page', 'whoosh', 'count'];

/** Pentatonic C major, by name, in Hz. */
export const N = {
  C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0,
  C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, A6: 1760.0, C7: 2093.0,
} as const;

/** Deterministic PRNG (mulberry32) so renders are byte-identical. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Buf = Float32Array;
const len = (sec: number) => Math.round(sec * SAMPLE_RATE);

/** A bell-ish tone: fundamental plus soft partials, exponential decay, 4 ms attack. */
export function bell(out: Buf, at: number, freq: number, dur: number, gain: number, bright = 0.35) {
  const start = len(at);
  const n = len(dur);
  const attack = len(0.004);
  for (let i = 0; i < n && start + i < out.length; i++) {
    const t = i / SAMPLE_RATE;
    const env = (i < attack ? i / attack : 1) * Math.exp((-5.5 * t) / dur);
    const s =
      Math.sin(2 * Math.PI * freq * t) +
      bright * Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-8 * t) +
      bright * 0.4 * Math.sin(2 * Math.PI * freq * 3.01 * t) * Math.exp(-14 * t);
    out[start + i] += gain * env * s;
  }
}

/** A soft rounded tone (sine with a gentle swell), for warm sounds. */
export function hum(out: Buf, at: number, freq: number, dur: number, gain: number) {
  const start = len(at);
  const n = len(dur);
  for (let i = 0; i < n && start + i < out.length; i++) {
    const p = i / n;
    const env = Math.sin(Math.PI * Math.min(1, p * 1.6)) * (1 - p);
    out[start + i] += gain * env * Math.sin((2 * Math.PI * freq * i) / SAMPLE_RATE);
  }
}

/** A pitch glide (sine), from f0 to f1, with a quick attack and smooth release. */
function glide(out: Buf, at: number, f0: number, f1: number, dur: number, gain: number) {
  const start = len(at);
  const n = len(dur);
  let phase = 0;
  for (let i = 0; i < n && start + i < out.length; i++) {
    const p = i / n;
    const f = f0 * Math.pow(f1 / f0, p);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const env = Math.min(1, p * 25) * Math.pow(1 - p, 1.6);
    out[start + i] += gain * env * Math.sin(phase);
  }
}

/** Band-shaped noise (one-pole low-pass of seeded noise) with a swell envelope. */
function breath(out: Buf, at: number, dur: number, gain: number, seed: number, cutoff: number) {
  const r = rng(seed);
  const start = len(at);
  const n = len(dur);
  const k = 1 - Math.exp((-2 * Math.PI * cutoff) / SAMPLE_RATE);
  let lp = 0;
  let lp2 = 0;
  for (let i = 0; i < n && start + i < out.length; i++) {
    const p = i / n;
    lp += k * (r() * 2 - 1 - lp);
    lp2 += k * (lp - lp2);
    const env = Math.sin(Math.PI * Math.pow(p, 0.6));
    out[start + i] += gain * env * (lp - lp2) * 6;
  }
}

const RECIPES: Record<SoundId, { dur: number; draw: (o: Buf) => void }> = {
  // A light wooden-ish tap for any button.
  tap: { dur: 0.09, draw: (o) => { bell(o, 0, N.A5, 0.08, 0.35, 0.1); bell(o, 0, N.A6, 0.03, 0.12, 0); } },
  // Something appears on the board.
  pop: { dur: 0.14, draw: (o) => glide(o, 0, 320, 980, 0.12, 0.45) },
  // Correct answer: a rising three-note bell (C-E-G).
  chime: { dur: 0.75, draw: (o) => { bell(o, 0, N.C6, 0.5, 0.32); bell(o, 0.08, N.E6, 0.5, 0.3); bell(o, 0.16, N.G6, 0.55, 0.3); } },
  // Not yet: two warm, quiet notes, falling gently. Never a buzzer.
  tryAgain: { dur: 0.5, draw: (o) => { hum(o, 0, N.E5, 0.22, 0.28); hum(o, 0.16, N.C5, 0.3, 0.26); } },
  // Sticker or gift: a scatter of high bells.
  sparkle: {
    dur: 0.9,
    draw: (o) => {
      const r = rng(7);
      const notes = [N.C6, N.D6, N.E6, N.G6, N.A6, N.C7];
      for (let i = 0; i < 9; i++) bell(o, i * 0.065 + r() * 0.02, notes[Math.floor(r() * notes.length)]!, 0.35, 0.16, 0.5);
    },
  },
  // Collecting an étincelle: a quick upward glide that lands on a bell.
  spark: { dur: 0.5, draw: (o) => { glide(o, 0, N.G5, N.G6, 0.16, 0.3); bell(o, 0.13, N.C7, 0.35, 0.22, 0.2); } },
  // End of a session: a short happy arpeggio and a held chord.
  fanfare: {
    dur: 1.6,
    draw: (o) => {
      [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => bell(o, i * 0.11, f, 0.4, 0.26, 0.3));
      [N.C5, N.E5, N.G5, N.C6].forEach((f) => bell(o, 0.5, f, 1.05, 0.15, 0.25));
    },
  },
  // Turning a page in a book.
  page: { dur: 0.3, draw: (o) => breath(o, 0, 0.28, 0.5, 11, 2600) },
  // Moving between places on the island.
  whoosh: { dur: 0.45, draw: (o) => { breath(o, 0, 0.42, 0.45, 23, 900); glide(o, 0.05, N.C4, N.G4, 0.35, 0.08); } },
  // One soft tick per counted object.
  count: { dur: 0.12, draw: (o) => bell(o, 0, N.G5, 0.11, 0.3, 0.15) },
};

/** Render a sound to float samples in [-1, 1], peak-normalised to at most -3 dBFS. */
export function renderSound(id: SoundId): Float32Array {
  const r = RECIPES[id];
  const out = new Float32Array(len(r.dur));
  r.draw(out);
  // Fade the last 8 ms so no sound ends with a click.
  const fade = Math.min(out.length, len(0.008));
  for (let i = 0; i < fade; i++) out[out.length - 1 - i]! *= i / fade;
  let peak = 0;
  for (const s of out) peak = Math.max(peak, Math.abs(s));
  const ceiling = 0.708; // -3 dBFS
  if (peak > ceiling) for (let i = 0; i < out.length; i++) out[i]! *= ceiling / peak;
  return out;
}

/** 16-bit mono PCM WAV. */
export function encodeWav(samples: Float32Array, sampleRate = SAMPLE_RATE): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const v = new DataView(bytes.buffer);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]!));
    v.setInt16(44 + i * 2, Math.round(s * 32767), true);
  }
  return bytes;
}
