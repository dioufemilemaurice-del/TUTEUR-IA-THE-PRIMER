import type { LearnerMemory } from '../memory/schema';

/**
 * Recordings kept on the device (D-067): a page the child read aloud, for a
 * grown-up to listen to later (point 12), or the child's voice on a drawing
 * (point 9). Rules:
 *  - reading recordings only when a grown-up turned on "Keep my child's
 *    reading" behind the parental gate, with voice consent;
 *  - the audio never leaves the device (no upload, not in family sync, not in
 *    the data export);
 *  - each recording is deleted automatically after KEEP_DAYS, and at most
 *    MAX_KEPT are kept (oldest go first);
 *  - deleting the child's data deletes the files too.
 * Memory only holds this index (no audio, no transcript).
 */
export interface RecordingMeta {
  id: string;
  kind: 'reading' | 'drawing';
  /** Book id + page, or drawing id. */
  refId: string;
  label: string;
  at: string;
  seconds: number;
}

export const KEEP_DAYS = 30;
export const MAX_KEPT = 40;
export const MAX_SECONDS = 60;

/** Which recordings to keep and which files to delete now. */
export function pruneRecordings(list: RecordingMeta[] | undefined, now: Date): { keep: RecordingMeta[]; drop: RecordingMeta[] } {
  const cutoff = now.getTime() - KEEP_DAYS * 86_400_000;
  const sorted = [...(list ?? [])].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const keep: RecordingMeta[] = [];
  const drop: RecordingMeta[] = [];
  for (const r of sorted) (Date.parse(r.at) >= cutoff && keep.length < MAX_KEPT ? keep : drop).push(r);
  return { keep, drop };
}

export function addRecording(m: LearnerMemory, r: RecordingMeta, now: Date): { memory: LearnerMemory; drop: RecordingMeta[] } {
  const { keep, drop } = pruneRecordings([r, ...(m.recordings ?? [])], now);
  return { memory: { ...m, recordings: keep, audit: [...m.audit, { at: now.toISOString(), action: 'recording-kept', detail: `${r.kind} ${r.seconds}s (stays on this device)` }] }, drop };
}

export function removeRecording(m: LearnerMemory, id: string): LearnerMemory {
  return { ...m, recordings: (m.recordings ?? []).filter((r) => r.id !== id) };
}

/** Drawings: strokes and filled regions, small enough to keep in memory (at most MAX_DRAWINGS). */
export interface Drawing {
  id: string;
  at: string;
  /** Coloring page id, or 'free'. */
  page: string;
  fills: Record<string, string>;
  strokes: { color: string; width: number; d: string }[];
  /** Id of a voice note recorded on it, if any. */
  voice?: string;
}
export const MAX_DRAWINGS = 24;
export const MAX_STROKES = 400;

export function saveDrawing(m: LearnerMemory, d: Drawing): LearnerMemory {
  const rest = (m.drawings ?? []).filter((x) => x.id !== d.id);
  return { ...m, drawings: [{ ...d, strokes: d.strokes.slice(-MAX_STROKES) }, ...rest].slice(0, MAX_DRAWINGS) };
}

/** Smooth a list of points into an SVG path (quadratic midpoints). */
export function pathFrom(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  const r = (v: number) => Math.round(v * 10) / 10;
  if (points.length < 3) return `M${r(points[0]!.x)} ${r(points[0]!.y)} ` + points.map((p) => `L${r(p.x)} ${r(p.y)}`).join(' ');
  let d = `M${r(points[0]!.x)} ${r(points[0]!.y)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]!;
    const q = points[i + 1]!;
    d += ` Q${r(p.x)} ${r(p.y)} ${r((p.x + q.x) / 2)} ${r((p.y + q.y) / 2)}`;
  }
  const last = points[points.length - 1]!;
  return `${d} L${r(last.x)} ${r(last.y)}`;
}
