/**
 * Letter and number tracing (LEON originals). Each glyph is a list of strokes
 * in teaching order; each stroke is a polyline in a 100 × 110 box:
 * ascender line y=10, x-height y=40, baseline y=80, descender y=100.
 * Shapes are plain "ball and stick" forms drawn for LEON (no font is copied).
 *
 * Checking is deterministic and forgiving: a trace passes when it covers most
 * of the guide and stays mostly on it. Starting point and direction only
 * produce a hint, never a fail, so a child is not stopped for a habit.
 */

export type Pt = readonly [number, number];
export type Stroke = Pt[];
export interface Glyph {
  char: string;
  strokes: Stroke[];
}

export const BOX = { w: 100, h: 110, ascender: 10, xHeight: 40, baseline: 80, descender: 100 } as const;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Points along an ellipse arc; angles in degrees, 0 = right, 90 = down (screen coordinates). */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): Pt[] {
  const steps = Math.max(4, Math.ceil(Math.abs(to - from) / 15));
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    out.push([r1(cx + rx * Math.cos(a)), r1(cy + ry * Math.sin(a))]);
  }
  return out;
}

const L = (...pts: Pt[]): Stroke => pts;
const J = (...parts: Pt[][]): Stroke => parts.flat();
const dot = (x: number, y: number): Stroke => [[x, y], [x, y + 2]];

const BASE: Record<string, Stroke[]> = {
  a: [arc(50, 60, 20, 20, -20, -340), L([70, 40], [70, 80])],
  b: [L([30, 10], [30, 80]), arc(50, 60, 20, 20, 180, 540)],
  c: [arc(50, 60, 20, 20, -40, -320)],
  d: [arc(50, 60, 20, 20, -20, -340), L([70, 10], [70, 80])],
  e: [J(L([30, 60], [70, 60]), arc(50, 60, 20, 20, 0, -320))],
  f: [J(arc(60, 22, 12, 12, -30, -180), L([48, 80])), L([34, 40], [64, 40])],
  g: [arc(50, 60, 20, 20, -20, -340), J(L([70, 40], [70, 95]), arc(55, 95, 15, 8, 0, 170))],
  h: [L([30, 10], [30, 80]), J(arc(50, 58, 20, 18, 180, 360), L([70, 80]))],
  i: [L([50, 40], [50, 80]), dot(50, 24)],
  j: [J(L([56, 40], [56, 95]), arc(43, 95, 13, 8, 0, 170)), dot(56, 24)],
  k: [L([30, 10], [30, 80]), L([66, 40], [30, 62], [68, 80])],
  l: [L([50, 10], [50, 80])],
  m: [L([20, 40], [20, 80]), J(arc(32.5, 54, 12.5, 12, 180, 360), L([45, 80])), J(arc(57.5, 54, 12.5, 12, 180, 360), L([70, 80]))],
  n: [L([30, 40], [30, 80]), J(arc(50, 58, 20, 18, 180, 360), L([70, 80]))],
  o: [arc(50, 60, 20, 20, -90, -450)],
  p: [L([30, 40], [30, 100]), arc(50, 60, 20, 20, 180, 540)],
  q: [arc(50, 60, 20, 20, -20, -340), L([70, 40], [70, 100])],
  r: [L([35, 40], [35, 80]), arc(55, 58, 20, 18, 180, 300)],
  s: [J(arc(50, 50, 15, 10, -30, -270), arc(50, 70, 15, 10, -90, 150))],
  t: [L([50, 18], [50, 80]), L([35, 40], [65, 40])],
  u: [J(L([30, 40], [30, 62]), arc(50, 62, 20, 18, 180, 0)), L([70, 40], [70, 80])],
  v: [L([30, 40], [50, 80], [70, 40])],
  w: [L([18, 40], [32, 80], [50, 50], [68, 80], [82, 40])],
  x: [L([30, 40], [70, 80]), L([70, 40], [30, 80])],
  y: [L([30, 40], [50, 80]), L([70, 40], [40, 100])],
  z: [L([30, 40], [70, 40], [30, 80], [70, 80])],
  '0': [arc(50, 45, 22, 35, -90, -450)],
  '1': [L([38, 22], [52, 10], [52, 80])],
  '2': [J(arc(50, 30, 20, 20, 200, 360), L([30, 80], [70, 80]))],
  '3': [J(arc(50, 28, 18, 18, 200, 450), arc(50, 63, 20, 17, -90, 160))],
  '4': [L([56, 10], [26, 58], [76, 58]), L([60, 34], [60, 80])],
  '5': [L([68, 10], [35, 10], [33, 40]), arc(50, 58, 20, 20, 225, 500)],
  '6': [J(arc(60, 45, 25, 35, -110, -180), arc(52, 60, 18, 20, 180, 540))],
  '7': [L([30, 10], [70, 10], [42, 80])],
  '8': [J(arc(50, 28, 16, 18, -90, -270), arc(50, 63, 18, 17, -90, 270), arc(50, 28, 16, 18, 90, -90))],
  '9': [J(arc(50, 30, 20, 20, 0, -360), L([65, 80]))],
};

/** Marks drawn after the letter, above it (or below it for the cedilla). */
const MARKS: Record<string, Stroke> = {
  '́': L([46, 30], [58, 20]), // acute
  '̀': L([42, 20], [54, 30]), // grave
  '̂': L([38, 31], [50, 20], [62, 31]), // circumflex
  '̃': L([34, 28], [42, 22], [50, 26], [58, 30], [66, 24]), // tilde
  '̧': L([50, 80], [56, 88], [46, 96]), // cedilla
};

/** The glyph for one character, or null when LEON has no tracing shape for it. */
export function glyphFor(ch: string): Glyph | null {
  const [base, ...marks] = [...ch.toLowerCase().normalize('NFD')];
  if (!base || !BASE[base]) return null;
  let strokes = BASE[base]!;
  if (marks.length) {
    // An accented i or j has the accent instead of the dot.
    if (base === 'i' || base === 'j') strokes = strokes.slice(0, 1);
    for (const m of marks) {
      const s = MARKS[m];
      if (!s) return null;
      strokes = [...strokes, s];
    }
  }
  return { char: ch.toLowerCase(), strokes };
}

export const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/** Points spaced about `step` apart along a stroke (both ends kept). */
export function densify(s: readonly Pt[], step = 3): Pt[] {
  if (s.length < 2) return [...s];
  const out: Pt[] = [s[0]!];
  for (let i = 1; i < s.length; i++) {
    const [x0, y0] = s[i - 1]!;
    const [x1, y1] = s[i]!;
    const d = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.ceil(d / step));
    for (let k = 1; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  return out;
}

const near = (p: Pt, pts: readonly Pt[], tol: number) => pts.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= tol);

export interface TraceResult {
  pass: boolean;
  /** Share of the guide the child went over (0–1). */
  coverage: number;
  /** Share of the child's line that stayed on the guide (0–1). */
  onPath: number;
  /** Gentle hint when the first stroke did not start at the green dot. */
  hint?: 'start-at-dot';
}

export const TOLERANCE = 11;

export function scoreTrace(g: Glyph, drawn: readonly (readonly Pt[])[]): TraceResult {
  const guide = g.strokes.flatMap((s) => densify(s));
  const mine = drawn.flatMap((s) => densify(s));
  if (mine.length === 0) return { pass: false, coverage: 0, onPath: 0 };
  const coverage = guide.filter((p) => near(p, mine, TOLERANCE)).length / guide.length;
  const onPath = mine.filter((p) => near(p, guide, TOLERANCE * 1.3)).length / mine.length;
  // Every stroke must be mostly covered, so a circle alone is not a "d".
  const eachStroke = g.strokes.every((st) => {
    const pts = densify(st);
    return pts.filter((p) => near(p, mine, TOLERANCE)).length / pts.length >= 0.7;
  });
  const pass = coverage >= 0.8 && onPath >= 0.75 && eachStroke;
  const first = drawn[0]?.[0];
  const start = g.strokes[0]![0]!;
  const hint = first && Math.hypot(first[0] - start[0], first[1] - start[1]) > 18 ? ('start-at-dot' as const) : undefined;
  return { pass, coverage: r1(coverage * 100) / 100, onPath: r1(onPath * 100) / 100, hint };
}

/** Single letters of a teaching alphabet, in teaching order, that LEON can trace. */
export function traceableLetters(graphemes: readonly string[]): string[] {
  const out: string[] = [];
  for (const g of graphemes) {
    for (const ch of [...g.toLowerCase()]) if (!out.includes(ch) && glyphFor(ch)) out.push(ch);
  }
  return out;
}
