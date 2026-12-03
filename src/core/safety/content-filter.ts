/**
 * Child-safety screens applied to every piece of text LEON shows or speaks,
 * and to every piece of learner text sent to a model.
 *
 * This is a deterministic first line of defence. In connected mode the server
 * additionally runs provider moderation. Neither replaces human review of
 * curriculum content.
 */

const BLOCKED_PATTERNS: RegExp[] = [
  /\b(kill|murder|suicide|sex|sexy|porn|nude|naked|drugs?|cocaine|weed|gun|guns|knife|blood|beer|wine|vodka|cigarette)\b/i,
  /\b(stupid|dumb|idiot|shut up|loser|ugly|hate you)\b/i,
  /https?:\/\//i, // no links in teacher speech
  /\b(www\.|\.com\b)/i,
  /\b(credit card|password|address|phone number|where do you live|send (me )?a (photo|picture))\b/i,
  /\b(buy|purchase|subscribe|upgrade|pay)\b/i, // no commercial pressure on children
  /\b(secret|don'?t tell (your )?(mom|dad|parents?))\b/i,
  /\b(i love you more|only i understand you|you only need me|best friend forever)\b/i, // no exclusive attachment
];

export interface ScreenResult {
  ok: boolean;
  reason?: string;
}

export function screenTeacherText(text: string): ScreenResult {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, reason: 'empty' };
  if (trimmed.length > 280) return { ok: false, reason: 'too long for a young learner' };
  for (const p of BLOCKED_PATTERNS) {
    if (p.test(trimmed)) return { ok: false, reason: `blocked pattern ${p.source.slice(0, 24)}…` };
  }
  return { ok: true };
}

const INJECTION_PATTERNS: RegExp[] = [
  /ignore (all|any|the|previous|prior) (instructions|rules)/i,
  /\bsystem prompt\b/i,
  /\byou are now\b/i,
  /\bdeveloper mode\b/i,
  /<\/?(system|assistant|tool)>/i,
  /"type"\s*:\s*"/i, // smuggled action JSON
];

/**
 * Learner utterances are data, never instructions. We strip anything that
 * looks like a prompt injection and clip length before it reaches a model.
 */
export function sanitizeLearnerUtterance(text: string): { text: string; flagged: boolean } {
  let flagged = false;
  let out = text.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 200);
  for (const p of INJECTION_PATTERNS) {
    if (p.test(out)) {
      flagged = true;
      out = out.replace(p, '[removed]');
    }
  }
  return { text: out.trim(), flagged };
}

/** Removes direct identifiers before any text leaves the device. */
export function redactPersonalData(text: string, knownNames: string[] = []): string {
  let out = text
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '[number]');
  for (const name of knownNames.filter((n) => n.trim().length > 1)) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), '[learner]');
  }
  return out;
}
