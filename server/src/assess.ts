import { spawn } from 'node:child_process';

import { scoresFromAzure, type ScoredWord } from '../../src/core/agent/pronunciation';
import type { Locale } from '../../src/core/types';
import { fallbackResponse, hashKey, type CostGuard } from './costs';

/**
 * Read-aloud scoring for children, connected mode only (D-044).
 *
 * POST /v1/assess?locale=fr-FR&text=<expected words>  body: the recording
 * (m4a/AAC from phones, webm/opus from browsers, wav), at most 15 s / 1 MB.
 *
 * The gateway converts it to 16 kHz mono WAV (ffmpeg), sends it with the
 * expected text to Azure AI Speech pronunciation assessment (keys:
 * AZURE_SPEECH_KEY, AZURE_SPEECH_REGION — server-side only) and returns only
 * per-word scores. The audio is held in memory for the request and never
 * written, logged or kept. Children's voices are not used for training
 * (Azure does not train on customer audio sent to this API; the publisher's
 * DPA with Microsoft must be in place before real use — docs/SPEECH.md).
 * The app decides what the scores mean (src/core/agent/pronunciation.ts).
 */

export interface PronunciationScorer {
  score(wav: Buffer, reference: string, locale: Locale, signal: AbortSignal): Promise<{ words: ScoredWord[]; confidence: number }>;
}

export class AzurePronunciation implements PronunciationScorer {
  constructor(
    private readonly key: string,
    private readonly region: string,
  ) {}
  async score(wav: Buffer, reference: string, locale: Locale, signal: AbortSignal) {
    const params = Buffer.from(JSON.stringify({ ReferenceText: reference, GradingSystem: 'HundredMark', Granularity: 'Word', Dimension: 'Comprehensive', EnableMiscue: true })).toString('base64');
    const r = await fetch(`https://${this.region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${locale}&format=detailed`, {
      method: 'POST',
      headers: { 'Ocp-Apim-Subscription-Key': this.key, 'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000', 'Pronunciation-Assessment': params, Accept: 'application/json' },
      body: new Uint8Array(wav),
      signal,
    });
    if (!r.ok) throw new Error(`azure_${r.status}`);
    return scoresFromAzure(await r.json());
  }
}

/** Any supported recording → 16 kHz mono 16-bit WAV, in memory. */
export function toWav(input: Buffer, timeoutMs = 8000): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', '-t', '15', '-ar', '16000', '-ac', '1', '-sample_fmt', 's16', '-f', 'wav', 'pipe:1'], { stdio: ['pipe', 'pipe', 'ignore'] });
    const out: Buffer[] = [];
    const timer = setTimeout(() => ff.kill('SIGKILL'), timeoutMs);
    ff.stdout.on('data', (c: Buffer) => out.push(c));
    ff.on('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
    ff.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(Buffer.concat(out));
      else reject(new Error('convert_failed'));
    });
    ff.stdin.on('error', () => {});
    ff.stdin.end(input);
  });
}

const LOCALES = new Set(['en-US', 'fr-FR', 'es-ES', 'pt-BR']);
export const MAX_AUDIO_BYTES = 1_000_000;

export function checkAssessQuery(url: string): { ok: true; locale: Locale; text: string } | { ok: false; error: string } {
  const q = new URL(url, 'http://x').searchParams;
  const locale = q.get('locale') ?? '';
  const text = (q.get('text') ?? '').replace(/\s+/g, ' ').trim();
  if (!LOCALES.has(locale)) return { ok: false, error: 'bad_locale' };
  // The expected text is book or lesson text: letters and light punctuation, short.
  if (!text || text.length > 200 || !/^[\p{L}\p{M}\s'’.,!?¿¡;:«»"“”-]+$/u.test(text)) return { ok: false, error: 'bad_text' };
  return { ok: true, locale: locale as Locale, text };
}

/** Seconds of audio in a 16 kHz mono 16-bit WAV (what Azure is billed on). */
export const wavSeconds = (wav: Buffer) => Math.max(0, wav.length - 44) / 32000;

export async function handleAssess(
  url: string,
  audio: Buffer,
  scorer: PronunciationScorer,
  convert: (b: Buffer) => Promise<Buffer> = toWav,
  opts: { guard?: CostGuard } = {},
): Promise<{ status: number; body: Record<string, unknown> }> {
  const q = checkAssessQuery(url);
  if (!q.ok) return { status: 400, body: { error: q.error } };
  if (audio.length < 1000 || audio.length > MAX_AUDIO_BYTES) return { status: 400, body: { error: 'bad_audio' } };
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 15000);
  try {
    const wav = await convert(audio);
    let r: { words: ScoredWord[]; confidence: number };
    if (opts.guard) {
      // The child's voice: never cached; dedupe only an identical recording from the same account.
      const out = await opts.guard.engine.run(
        {
          provider: 'azure-speech',
          model: 'pronunciation-assessment',
          accountId: opts.guard.accountId,
          estimate: { seconds: Math.min(15, Math.max(1, wavSeconds(wav))) },
          dedupeKey: `assess|${opts.guard.accountId}|${q.locale}|${q.text}|${hashKey(wav.toString('base64'))}`,
          signal: ac.signal,
        },
        () => scorer.score(wav, q.text, q.locale, ac.signal),
      );
      if (!out.ok) return out.fallback === 'provider' ? { status: 502, body: { error: 'assess_unavailable', fallback: 'provider' } } : fallbackResponse(out.fallback);
      r = out.value;
    } else {
      r = await scorer.score(wav, q.text, q.locale, ac.signal);
    }
    // Only words and scores go back: no transcript of anything else the child said.
    return { status: 200, body: { words: r.words.filter((w) => w.error !== 'Insertion').slice(0, 60), confidence: r.confidence } };
  } catch {
    return { status: 502, body: { error: 'assess_unavailable', fallback: 'provider' } };
  } finally {
    clearTimeout(timer);
  }
}
