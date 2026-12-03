import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

import type { SpeechHypothesis } from '@/core/agent/assessment';
import type { Locale } from '@/core/types';
import { VOICES } from '@/ui/avatar/parts';

/**
 * LEON Live — demo-mode voice layer.
 *
 * Output: on-device speech synthesis (expo-speech → AVSpeechSynthesizer on
 * iOS, Android TextToSpeech, Web Speech API in browsers). No audio leaves the
 * device.
 *
 * Input: the browser's SpeechRecognition where it exists. Native child-speech
 * recognition and the realtime conversational voice are connected-mode
 * features routed through the LEON gateway (docs/VOICE_PERSONALITY.md); they
 * are NOT simulated here. When no recogniser is available, lessons switch to
 * touch alternatives instead of pretending to listen.
 */

let muted = false;
export function setMuted(m: boolean) {
  muted = m;
  if (m) Speech.stop();
}

export function speak(text: string, opts: { locale: Locale; voice?: string; onStart?: () => void }): Promise<void> {
  const v = VOICES.find((x) => x.id === opts.voice) ?? VOICES[0];
  // Fallback timer: some engines (headless browsers, muted devices) never fire onDone.
  const estimateMs = Math.min(15000, 900 + text.length * 62);
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, muted ? Math.min(estimateMs, 400 + text.length * 45) : estimateMs + 2500);
    opts.onStart?.();
    if (muted) return;
    try {
      Speech.speak(text, {
        language: opts.locale,
        pitch: v.pitch,
        rate: v.rate,
        onDone: done,
        onStopped: done,
        onError: done,
      });
    } catch {
      done();
    }
  });
}

export function stopSpeaking() {
  Speech.stop();
}

type Recognition = {
  lang: string;
  maxAlternatives: number;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};

function getRecognitionCtor(): (new () => Recognition) | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function speechInputAvailable(): boolean {
  return getRecognitionCtor() !== null;
}

export type ListenResult = { kind: 'heard'; hypotheses: SpeechHypothesis[] } | { kind: 'denied' } | { kind: 'unavailable' } | { kind: 'silence' };

export function listenOnce(locale: Locale, timeoutMs = 7000): { promise: Promise<ListenResult>; cancel: () => void } {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return { promise: Promise.resolve({ kind: 'unavailable' }), cancel: () => {} };
  const rec = new Ctor();
  rec.lang = locale;
  rec.maxAlternatives = 5;
  rec.interimResults = false;
  rec.continuous = false;
  let finish: (r: ListenResult) => void = () => {};
  const promise = new Promise<ListenResult>((resolve) => {
    let done = false;
    finish = (r) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(r);
    };
    const timer = setTimeout(() => {
      rec.abort();
      finish({ kind: 'silence' });
    }, timeoutMs);
    rec.onresult = (e) => {
      const alts = e.results[0];
      const hypotheses: SpeechHypothesis[] = [];
      if (alts) for (let i = 0; i < alts.length; i++) hypotheses.push({ transcript: alts[i]!.transcript, confidence: alts[i]!.confidence || 0 });
      finish({ kind: 'heard', hypotheses });
    };
    rec.onerror = (e) => finish(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? { kind: 'denied' } : { kind: 'silence' });
    rec.onend = () => finish({ kind: 'silence' });
    try {
      rec.start();
    } catch {
      finish({ kind: 'unavailable' });
    }
  });
  return {
    promise,
    cancel: () => {
      try {
        rec.abort();
      } catch {
        /* ignore */
      }
      finish({ kind: 'silence' });
    },
  };
}
