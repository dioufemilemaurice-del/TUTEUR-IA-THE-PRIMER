import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule, ExpoWebSpeechRecognition } from 'expo-speech-recognition';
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
 * Input: on iOS/Android, the system recogniser through expo-speech-recognition
 * with `requiresOnDeviceRecognition` — audio never leaves the phone (Apple
 * guideline 1.3 / Google Families: no child data to third parties). Devices
 * without an on-device model report "unavailable" and lessons switch to touch.
 * On the web, the browser's SpeechRecognition (the parent consented to voice
 * processing; browsers may use a cloud service — docs/SAFETY_AND_PRIVACY.md).
 * Results are hints, never verdicts: an unsure match is 'uncertain' and is
 * never counted against the child (src/core/agent/assessment.ts).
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
  contextualStrings?: string[];
  requiresOnDeviceRecognition?: boolean;
  iosTaskHint?: 'unspecified' | 'dictation' | 'search' | 'confirmation';
  androidIntentOptions?: Record<string, unknown>;
  maxAlternatives: number;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};

function nativeOnDevice(): boolean {
  try {
    return ExpoSpeechRecognitionModule.isRecognitionAvailable() && ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
  } catch {
    return false; // Expo Go / module missing: touch alternatives instead.
  }
}

function getRecognitionCtor(): (new () => Recognition) | null {
  if (Platform.OS !== 'web') return nativeOnDevice() ? (ExpoWebSpeechRecognition as unknown as new () => Recognition) : null;
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function speechInputAvailable(): boolean {
  return getRecognitionCtor() !== null;
}

export type ListenResult = { kind: 'heard'; hypotheses: SpeechHypothesis[] } | { kind: 'denied' } | { kind: 'unavailable' } | { kind: 'silence' };

/** Native only: asks for the microphone (and, on iOS, speech) permission once. */
async function ensureNativePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  try {
    const r = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    return r.granted;
  } catch {
    return false;
  }
}

export function listenOnce(locale: Locale, timeoutMs = 7000, expected: string[] = []): { promise: Promise<ListenResult>; cancel: () => void } {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return { promise: Promise.resolve({ kind: 'unavailable' }), cancel: () => {} };
  let cancelled = false;
  let inner: { promise: Promise<ListenResult>; cancel: () => void } | null = null;
  const promise = ensureNativePermission().then((ok) => {
    if (!ok) return { kind: 'denied' } as ListenResult;
    if (cancelled) return { kind: 'silence' } as ListenResult;
    inner = startRecognition(Ctor, locale, timeoutMs, expected);
    return inner.promise;
  });
  return {
    promise,
    cancel: () => {
      cancelled = true;
      inner?.cancel();
    },
  };
}

function startRecognition(Ctor: new () => Recognition, locale: Locale, timeoutMs: number, expected: string[]): { promise: Promise<ListenResult>; cancel: () => void } {
  const rec = new Ctor();
  rec.lang = locale;
  if (Platform.OS !== 'web') {
    rec.requiresOnDeviceRecognition = true;
    // Short single words: bias towards the expected word and use a short-utterance model.
    if (expected.length) rec.contextualStrings = expected;
    rec.iosTaskHint = 'confirmation';
    rec.androidIntentOptions = { EXTRA_LANGUAGE_MODEL: 'web_search' };
  }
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
