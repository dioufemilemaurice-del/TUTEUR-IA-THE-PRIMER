import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { DeterministicProvider, RemoteProvider, type ReasoningProvider } from '@/core/agent/providers';
import type { Household, LearnerMemory, LearnerProfile, TeacherIdentity } from '@/core/memory/schema';
import { MemoryStore, defaultHousehold, type KeyValueStorage } from '@/core/memory/store';
import { setSfxMuted } from '@/services/sound';
import { setMuted } from '@/services/voice';

const storage: KeyValueStorage = {
  getItem: (k) => AsyncStorage.getItem(k),
  setItem: (k, v) => AsyncStorage.setItem(k, v),
  removeItem: (k) => AsyncStorage.removeItem(k),
};

export const store = new MemoryStore(storage);

interface LeonState {
  ready: boolean;
  /** Set when stored memory could not be read: the app keeps working, but says so. */
  memoryError: string | null;
  household: Household;
  learner: LearnerMemory | null;
  learners: LearnerMemory[];
  provider: ReasoningProvider;
  saveHousehold: (h: Household) => Promise<void>;
  saveLearner: (m: LearnerMemory) => Promise<void>;
  createLearner: (p: Pick<LearnerProfile, 'displayName' | 'ageBand' | 'locale'>, identity?: Partial<TeacherIdentity>) => Promise<LearnerMemory>;
  switchLearner: (id: string) => Promise<void>;
  deleteLearner: (id: string) => Promise<void>;
  deleteEverything: () => Promise<void>;
  reload: () => Promise<void>;
}

const Ctx = createContext<LeonState | null>(null);

export function LeonProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [household, setHousehold] = useState<Household>(defaultHousehold());
  const [learner, setLearner] = useState<LearnerMemory | null>(null);
  const [learners, setLearners] = useState<LearnerMemory[]>([]);

  const reload = useCallback(async () => {
    try {
      const h = await store.loadHousehold();
      const all: LearnerMemory[] = [];
      for (const id of h.learnerIds) {
        const m = await store.loadLearner(id);
        if (m) all.push(m);
      }
      setHousehold(h);
      setLearners(all);
      setLearner(all.find((m) => m.profile.id === h.activeLearnerId) ?? all[0] ?? null);
      setMuted(!h.settings.soundOn);
      setSfxMuted(!h.settings.soundOn);
      setMemoryError(null);
    } catch (e) {
      setMemoryError((e as Error).message);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    // Loading persisted memory from device storage is a genuine external sync;
    // all state updates happen after the awaited reads.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  const saveHousehold = useCallback(async (h: Household) => {
    setHousehold(h);
    setMuted(!h.settings.soundOn);
    setSfxMuted(!h.settings.soundOn);
    await store.saveHousehold(h);
  }, []);

  const saveLearner = useCallback(async (m: LearnerMemory) => {
    setLearner((cur) => (cur && cur.profile.id === m.profile.id ? m : cur));
    setLearners((list) => list.map((x) => (x.profile.id === m.profile.id ? m : x)));
    try {
      await store.saveLearner(m);
    } catch (e) {
      setMemoryError((e as Error).message);
    }
  }, []);

  const createLearner = useCallback<LeonState['createLearner']>(async (p, identity) => {
    const m = await store.createLearner(p, identity);
    await reload();
    return m;
  }, [reload]);

  const switchLearner = useCallback(async (id: string) => {
    const h = await store.loadHousehold();
    h.activeLearnerId = id;
    await store.saveHousehold(h);
    await reload();
  }, [reload]);

  const deleteLearner = useCallback(async (id: string) => {
    await store.deleteLearner(id);
    await reload();
  }, [reload]);

  const deleteEverything = useCallback(async () => {
    await store.deleteEverything();
    await reload();
  }, [reload]);

  const provider = useMemo<ReasoningProvider>(() => {
    const s = household.settings;
    if (s.mode === 'connected' && s.serverUrl && household.consent?.cloudAI) {
      const model = s.provider.startsWith('claude-') ? s.provider : 'claude-opus-5-5';
      return new RemoteProvider(s.serverUrl, model);
    }
    return new DeterministicProvider();
  }, [household]);

  const value = useMemo(
    () => ({ ready, memoryError, household, learner, learners, provider, saveHousehold, saveLearner, createLearner, switchLearner, deleteLearner, deleteEverything, reload }),
    [ready, memoryError, household, learner, learners, provider, saveHousehold, saveLearner, createLearner, switchLearner, deleteLearner, deleteEverything, reload],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLeon(): LeonState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLeon outside LeonProvider');
  return v;
}
