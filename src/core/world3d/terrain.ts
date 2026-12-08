import { createNoise2D } from 'simplex-noise';

/**
 * The open 3D world's ground (docs/WORLD_3D.md, D-086).
 *
 * The terrain is never stored: it is computed from the world's seed by a
 * versioned generator, chunk by chunk, on demand. Only what the child changes
 * is saved (see `state.ts`). `GEN_VERSION` is kept in each world so a later
 * generator never reshapes an existing child's land: old worlds keep using
 * the generator they were born with (every version stays in `GENERATORS`).
 *
 * Built on simplex-noise (MIT, pinned in package.json). Heights are smooth
 * rolling hills, a winding river, and a flat village at the centre.
 */

export const CHUNK = 16;
export const WATER = 0;
export const GEN_VERSION = 1;

export type Biome = 'meadow' | 'forest' | 'hills' | 'beach' | 'flowers' | 'village' | 'water';

/** Small fast seeded PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer hash of a tile, stable across platforms. */
export function hash3(x: number, z: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(seed | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export interface Generator {
  version: number;
  height(x: number, z: number): number;
  biome(x: number, z: number): Biome;
  /** 0 = dry land, 1 = river centre. */
  river(x: number, z: number): number;
}

/** The village sits on flat ground of this radius (tiles), blending out to VILLAGE_FADE. */
export const VILLAGE_R = 15;
export const VILLAGE_FADE = 27;
export const VILLAGE_H = 1.6;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function generatorV1(seed: number): Generator {
  const n1 = createNoise2D(rng(seed));
  const n2 = createNoise2D(rng(seed + 1));
  const n3 = createNoise2D(rng(seed + 2));
  const fbm = (n: typeof n1, x: number, z: number) => n(x, z) * 0.6 + n(x * 2.1, z * 2.1) * 0.28 + n(x * 4.3, z * 4.3) * 0.12;
  // The river: a winding band where a low-frequency noise crosses zero,
  // bent so it passes beside (never through) the village.
  const river = (x: number, z: number) => {
    const v = n2(x / 95, z / 95) + 0.18 * Math.sin(z / 23);
    const d = Math.abs(v - 0.12);
    const r = Math.hypot(x, z);
    const band = 1 - smooth(0.03, 0.075, d);
    return r < VILLAGE_R + 3 ? 0 : band * smooth(VILLAGE_R + 3, VILLAGE_FADE + 4, r);
  };
  const raw = (x: number, z: number) => {
    const hills = fbm(n1, x / 70, z / 70);
    return 2.2 + hills * 5.5 + Math.max(0, fbm(n1, x / 30 + 9, z / 30)) * 2.2;
  };
  const height = (x: number, z: number) => {
    const r = Math.hypot(x, z);
    const w = smooth(VILLAGE_R, VILLAGE_FADE, r);
    let h = VILLAGE_H * (1 - w) + raw(x, z) * w;
    const rv = river(x, z);
    if (rv > 0) h = h * (1 - rv) + (WATER - 0.7) * rv;
    return h;
  };
  const biome = (x: number, z: number): Biome => {
    const r = Math.hypot(x, z);
    const h = height(x, z);
    if (h < WATER + 0.05) return 'water';
    if (r < VILLAGE_R) return 'village';
    if (h < WATER + 0.45) return 'beach';
    if (h > 6.4) return 'hills';
    const m = n3(x / 55, z / 55);
    if (m > 0.22) return 'forest';
    if (m < -0.38) return 'flowers';
    return 'meadow';
  };
  return { version: 1, height, biome, river };
}

const GENERATORS: Record<number, (seed: number) => Generator> = { 1: generatorV1 };
const cache = new Map<string, Generator>();
export function generator(seed: number, version = GEN_VERSION): Generator {
  const key = `${seed}:${version}`;
  let g = cache.get(key);
  if (!g) {
    const make = GENERATORS[version] ?? GENERATORS[GEN_VERSION];
    g = make(seed);
    cache.set(key, g);
  }
  return g;
}

/** What nature put on a tile (before the child changed anything). */
export type PropKind = 'tree' | 'pine' | 'apple-tree' | 'rock' | 'flower' | 'bush' | 'reed';
export interface Prop {
  key: string;
  kind: PropKind;
  x: number;
  z: number;
  /** 0..1, for size and tint variety. */
  v: number;
}

export interface Chunk {
  cx: number;
  cz: number;
  /** (CHUNK+1)² corner heights, row-major by z then x. */
  heights: Float32Array;
  /** CHUNK² tile biomes. */
  biomes: Biome[];
  props: Prop[];
}

export const propKey = (kind: string, x: number, z: number) => `${kind}@${x},${z}`;

/** Tiles kept free of natural props: the village and its paths. */
export const isVillageTile = (x: number, z: number) => Math.hypot(x, z) < VILLAGE_R + 1;

export function makeChunk(seed: number, cx: number, cz: number, version = GEN_VERSION): Chunk {
  const g = generator(seed, version);
  const heights = new Float32Array((CHUNK + 1) * (CHUNK + 1));
  for (let j = 0; j <= CHUNK; j++) for (let i = 0; i <= CHUNK; i++) heights[j * (CHUNK + 1) + i] = g.height(cx * CHUNK + i, cz * CHUNK + j);
  const biomes: Biome[] = [];
  const props: Prop[] = [];
  for (let j = 0; j < CHUNK; j++)
    for (let i = 0; i < CHUNK; i++) {
      const x = cx * CHUNK + i;
      const z = cz * CHUNK + j;
      const b = g.biome(x + 0.5, z + 0.5);
      biomes.push(b);
      if (isVillageTile(x, z) || b === 'water') continue;
      const r = hash3(x, z, seed);
      const v = hash3(z, x, seed + 7);
      const add = (kind: PropKind) => props.push({ key: propKey(kind, x, z), kind, x: x + 0.5, z: z + 0.5, v });
      if (b === 'forest') {
        if (r < 0.13) add(v < 0.55 ? 'pine' : 'tree');
        else if (r < 0.16) add('bush');
        else if (r < 0.175) add('rock');
      } else if (b === 'meadow') {
        if (r < 0.018) add('tree');
        else if (r < 0.026) add('apple-tree');
        else if (r < 0.05) add('flower');
        else if (r < 0.058) add('bush');
        else if (r < 0.064) add('rock');
      } else if (b === 'flowers') {
        if (r < 0.2) add('flower');
        else if (r < 0.215) add('apple-tree');
      } else if (b === 'hills') {
        if (r < 0.07) add('rock');
        else if (r < 0.1) add('pine');
      } else if (b === 'beach') {
        if (r < 0.06 && g.river(x, z) > 0.05) add('reed');
        else if (r < 0.02) add('rock');
      }
    }
  return { cx, cz, heights, biomes, props };
}

/** Height at any point, interpolated like the rendered mesh. */
export function groundAt(seed: number, x: number, z: number, version = GEN_VERSION): number {
  return generator(seed, version).height(x, z);
}

/** Steepest rise across a w×d footprint starting at tile (x, z). */
export function slopeOf(seed: number, x: number, z: number, w = 1, d = 1, version = GEN_VERSION): { min: number; max: number } {
  const g = generator(seed, version);
  let min = Infinity;
  let max = -Infinity;
  for (let j = 0; j <= d; j++)
    for (let i = 0; i <= w; i++) {
      const h = g.height(x + i, z + j);
      min = Math.min(min, h);
      max = Math.max(max, h);
    }
  return { min, max };
}

export const chunkOf = (x: number, z: number) => ({ cx: Math.floor(x / CHUNK), cz: Math.floor(z / CHUNK) });
