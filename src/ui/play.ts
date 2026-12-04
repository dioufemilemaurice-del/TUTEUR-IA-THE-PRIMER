import { useCallback } from 'react';

import { useLeon } from '@/state/LeonContext';

/**
 * Records finished free play (a traced letter, a game played to the end) for
 * the daily path and the garden. Free play never changes mastery or sparks.
 */
export function useRecordPlay() {
  const { learner, saveLearner, track } = useLeon();
  return useCallback(
    (kind: 'trace' | 'game', id: string) => {
      if (!learner) return;
      void saveLearner({ ...learner, playLog: [...(learner.playLog ?? []), { kind, id, at: new Date().toISOString() }].slice(-300) });
      track({ e: 'activity_done', k: kind });
    },
    [learner, saveLearner, track],
  );
}
