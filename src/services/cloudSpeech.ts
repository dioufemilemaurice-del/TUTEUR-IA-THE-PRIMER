import { AudioModule, RecordingPresets, useAudioRecorder } from 'expo-audio';
import { useCallback } from 'react';

import type { ScoredWord } from '@/core/agent/pronunciation';
import { allows } from '@/core/commerce/plans';
import type { Household } from '@/core/memory/schema';
import type { Locale } from '@/core/types';
import { authHeader } from './gatewayAuth';

/**
 * Consented cloud scoring of a child's read-aloud (D-044). Used only when a
 * grown-up turned on "Cloud speech scoring" behind the parental gate, in
 * connected mode, with voice and cloud consent. The recording goes to the
 * family's LEON gateway (which forwards it to Azure pronunciation assessment)
 * and is never stored. Otherwise LEON uses the on-device recogniser.
 */
export function cloudSpeechOn(h: Household): boolean {
  return !!h.settings.cloudSpeech && allows('cloud-speech', h.entitlement, new Date()) && h.settings.mode === 'connected' && !!h.settings.serverUrl && !!h.consent?.voiceProcessing && !!h.consent?.cloudAI;
}

export type CloudRead = { kind: 'scored'; words: ScoredWord[]; confidence: number } | { kind: 'failed' } | { kind: 'denied' };

const mimeFor = (uri: string) => (/\.webm/i.test(uri) ? 'audio/webm' : /\.wav/i.test(uri) ? 'audio/wav' : /\.(m4a|mp4|aac)/i.test(uri) ? 'audio/mp4' : 'audio/mp4');

/** Record `ms` of the child reading, then ask the gateway for per-word scores. */
export function useCloudRead(base: string | undefined) {
  const recorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);
  return useCallback(
    async (locale: Locale, text: string, ms: number): Promise<CloudRead> => {
      if (!base) return { kind: 'failed' };
      try {
        const perm = await AudioModule.requestRecordingPermissionsAsync();
        if (!perm.granted) return { kind: 'denied' };
        await recorder.prepareToRecordAsync();
        recorder.record();
        await new Promise((ok) => setTimeout(ok, ms));
        await recorder.stop();
        const uri = recorder.uri;
        if (!uri) return { kind: 'failed' };
        const audio = await (await fetch(uri)).blob();
        const r = await fetch(`${base.replace(/\/+$/, '')}/v1/assess?locale=${encodeURIComponent(locale)}&text=${encodeURIComponent(text)}`, {
          method: 'POST',
          headers: { 'content-type': mimeFor(uri), ...authHeader() },
          body: audio,
        });
        if (!r.ok) return { kind: 'failed' };
        const body = (await r.json()) as { words?: ScoredWord[]; confidence?: number };
        return { kind: 'scored', words: body.words ?? [], confidence: body.confidence ?? 0 };
      } catch {
        return { kind: 'failed' };
      }
    },
    [base, recorder],
  );
}
