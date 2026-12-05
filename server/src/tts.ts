import { screenTeacherText } from '../../src/core/safety/content-filter';
import type { Locale } from '../../src/core/types';
import { fallbackResponse, type CostGuard, type Fallback, type Meter } from './costs';

/**
 * Natural voice for book text, connected mode only (D-043).
 *
 * The app asks GET /v1/tts?locale=fr-FR&text=… for the page of a book it is
 * reading aloud. The gateway — never the app — holds the ElevenLabs key
 * (ELEVENLABS_API_KEY), checks the text (book text only: max 280 characters,
 * passes the child-safety screen, no digits-heavy strings that could carry
 * personal data), caches the audio in memory, and streams MP3 back. Fixed
 * lines (sounds, words, Leon's phrases) are pre-rendered at build time by
 * scripts/voice/render.mts instead, so most speech needs no network at all.
 */

export interface TtsVoiceConfig {
  /** ElevenLabs voice id per language (a voice the publisher has the right to use). */
  voices: Record<Locale, string>;
  model: string;
}

export const DEFAULT_TTS: TtsVoiceConfig = {
  // Placeholders: set LEON_TTS_VOICE_EN/FR/ES/PT to voices from the publisher's ElevenLabs library.
  voices: { 'en-US': '', 'fr-FR': '', 'es-ES': '', 'pt-BR': '' },
  model: 'eleven_multilingual_v2',
};

export interface TtsProvider {
  /** Model id used for pricing (server/src/costs.ts); default eleven_multilingual_v2. */
  readonly model?: string;
  synthesize(text: string, locale: Locale, signal: AbortSignal, meter?: Meter): Promise<Uint8Array>;
}

export class ElevenLabsTts implements TtsProvider {
  constructor(
    private readonly key: string,
    private readonly cfg: TtsVoiceConfig,
  ) {}
  get model() {
    return this.cfg.model;
  }
  async synthesize(text: string, locale: Locale, signal: AbortSignal, meter?: Meter): Promise<Uint8Array> {
    const voice = this.cfg.voices[locale];
    if (!voice) throw new Error('no_voice');
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_22050_32`, {
      method: 'POST',
      headers: { 'xi-api-key': this.key, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: this.cfg.model, language_code: locale.slice(0, 2), voice_settings: { stability: 0.55, similarity_boost: 0.75, speed: 0.9 } }),
      signal,
    });
    if (!r.ok) throw new Error(`tts_${r.status}`);
    // Billed per character of text sent.
    meter?.({ characters: text.length });
    return new Uint8Array(await r.arrayBuffer());
  }
}

const LOCALES = new Set(['en-US', 'fr-FR', 'es-ES', 'pt-BR']);

/** Book text only: short, screened, no long digit runs (phone numbers, ids). */
export function checkTtsText(locale: string, text: string): { ok: true; text: string; locale: Locale } | { ok: false; error: string } {
  if (!LOCALES.has(locale)) return { ok: false, error: 'bad_locale' };
  const t = text.replace(/\s+/g, ' ').trim();
  if (!t || t.length > 280) return { ok: false, error: 'bad_text' };
  if (/\d{4,}/.test(t) || /@|https?:/i.test(t)) return { ok: false, error: 'bad_text' };
  const screened = screenTeacherText(t);
  if (!screened.ok) return { ok: false, error: 'screened' };
  return { ok: true, text: t, locale: locale as Locale };
}

/** Small in-memory LRU so a page read by many children is synthesised once. */
export class AudioCache {
  private map = new Map<string, Uint8Array>();
  private bytes = 0;
  constructor(private readonly maxBytes = 64 << 20) {}
  get(k: string) {
    const v = this.map.get(k);
    if (v) {
      this.map.delete(k);
      this.map.set(k, v);
    }
    return v;
  }
  set(k: string, v: Uint8Array) {
    if (this.map.has(k)) return;
    this.map.set(k, v);
    this.bytes += v.length;
    while (this.bytes > this.maxBytes) {
      const [old, buf] = this.map.entries().next().value!;
      this.map.delete(old);
      this.bytes -= buf.length;
    }
  }
}

export async function handleTts(
  url: string,
  provider: TtsProvider,
  cache: AudioCache,
  opts: { timeoutMs?: number; guard?: CostGuard } = {},
): Promise<{ status: number; audio?: Uint8Array; error?: string; fallback?: Fallback }> {
  const q = new URL(url, 'http://x').searchParams;
  const c = checkTtsText(q.get('locale') ?? '', q.get('text') ?? '');
  if (!c.ok) return { status: 400, error: c.error };
  const key = `${c.locale}|${c.text}`;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), opts.timeoutMs ?? 15000);
  try {
    if (opts.guard) {
      // Screened book text, no child data: safe to cache and to share across families.
      const out = await opts.guard.engine.run(
        { provider: 'elevenlabs', model: provider.model ?? DEFAULT_TTS.model, accountId: opts.guard.accountId, estimate: { characters: c.text.length }, cacheKey: `tts|${key}`, dedupeKey: `tts|${key}`, signal: ac.signal },
        (meter) => provider.synthesize(c.text, c.locale, ac.signal, meter),
      );
      if (out.ok) return { status: 200, audio: out.value };
      if (out.fallback === 'provider') return { status: 502, error: 'tts_unavailable', fallback: 'provider' };
      const f = fallbackResponse(out.fallback);
      return { status: f.status, error: 'connected_feature_unavailable', fallback: out.fallback };
    }
    const hit = cache.get(key);
    if (hit) return { status: 200, audio: hit };
    const audio = await provider.synthesize(c.text, c.locale, ac.signal);
    cache.set(key, audio);
    return { status: 200, audio };
  } catch {
    return { status: 502, error: 'tts_unavailable', fallback: 'provider' };
  } finally {
    clearTimeout(timer);
  }
}
