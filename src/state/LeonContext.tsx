import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { DeterministicProvider, RemoteProvider, type ReasoningProvider } from '@/core/agent/providers';
import { logEvent, type AppEvent } from '@/core/analytics/events';
import { allows, applyStoreCheck, needsStoreCheck } from '@/core/commerce/plans';
import type { Household, LearnerMemory, LearnerProfile, TeacherIdentity } from '@/core/memory/schema';
import { EncryptedStorage } from '@/core/memory/encrypted';
import { MemoryStore, defaultHousehold, type KeyValueStorage } from '@/core/memory/store';
import { clearBookCache } from '@/services/bookCache';
import { deviceKey, deviceRandom } from '@/services/deviceKey';
import { webSealer } from '@/services/webKey';
import { setSfxMuted } from '@/services/sound';
import { familyToken, onTokenIssued, setFamilyToken } from '@/services/gatewayAuth';
import { setMuted, setVoiceGateway } from '@/services/voice';
import { restore, watchLatePurchases } from '@/services/purchases';

const plain: KeyValueStorage = {
  getItem: (k) => AsyncStorage.getItem(k),
  setItem: (k, v) => AsyncStorage.setItem(k, v),
  removeItem: (k) => AsyncStorage.removeItem(k),
};
// Records sealed at rest: on phones with a key from the OS secure store (D-052),
// on the web with a non-extractable WebCrypto key kept in IndexedDB (D-057).
const storage: KeyValueStorage = Platform.OS === 'web' ? new EncryptedStorage(plain, webSealer) : new EncryptedStorage(plain, deviceKey, deviceRandom);


/** Book pages may be voiced by the family's gateway only in connected mode, with the grown-up's consent. */
function voiceGatewayFor(h: Household): string | null {
  return h.settings.mode === 'connected' && h.settings.serverUrl && h.consent?.cloudAI && allows('natural-voice', h.entitlement, new Date()) ? h.settings.serverUrl : null;
}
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
  /** Records an on-device analytics event (no names, no answers; never sent anywhere). */
  track: (ev: Omit<AppEvent, 'at' | 'l'>) => void;
}

let openedThisLaunch = false;

const Ctx = createContext<LeonState | null>(null);

export function LeonProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [household, setHousehold] = useState<Household>(defaultHousehold());
  const [learner, setLearner] = useState<LearnerMemory | null>(null);
  const [learners, setLearners] = useState<LearnerMemory[]>([]);
  const hRef = useRef<Household>(household);
  const lRef = useRef<string | undefined>(undefined);

  const reload = useCallback(async () => {
    try {
      const h = await store.loadHousehold();
      const all: LearnerMemory[] = [];
      for (const id of h.learnerIds) {
        const m = await store.loadLearner(id);
        if (m) all.push(m);
      }
      const active = all.find((m) => m.profile.id === h.activeLearnerId) ?? all[0] ?? null;
      if (active && !openedThisLaunch) {
        openedThisLaunch = true;
        h.events = logEvent(h.events, { e: 'app_open', at: new Date().toISOString(), l: active.profile.id });
        await store.saveHousehold(h);
      }
      hRef.current = h;
      lRef.current = active?.profile.id;
      setHousehold(h);
      setLearners(all);
      setLearner(active);
      setMuted(!h.settings.soundOn);
      setSfxMuted(!h.settings.soundOn);
      setVoiceGateway(voiceGatewayFor(h));
      setFamilyToken(h.family?.deviceToken ?? h.gatewayToken);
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
    // Events may have been logged since the caller read the household: keep them.
    const events = h.events?.length === 0 ? [] : (hRef.current.events?.length ?? 0) > (h.events?.length ?? 0) ? hRef.current.events : h.events;
    // (An explicit empty list clears them: the parent's “delete usage data”.)
    h = { ...h, events };
    hRef.current = h;
    setHousehold(h);
    setMuted(!h.settings.soundOn);
    setSfxMuted(!h.settings.soundOn);
    setVoiceGateway(voiceGatewayFor(h));
    setFamilyToken(h.family?.deviceToken ?? h.gatewayToken);
    await store.saveHousehold(h);
  }, []);

  useEffect(() => {
    // Subscription lifecycle (D-084): purchases that complete later turn Plus on; the store is asked
    // again daily and when the period ends (renewal, expiry, refund, revocation). Offline keeps what we had.
    const gw = () => (hRef.current.settings.mode === 'connected' ? hRef.current.settings.serverUrl : null);
    const stop = watchLatePurchases((e) => void saveHousehold({ ...hRef.current, entitlement: { ...e, checkedAt: new Date().toISOString() } }), gw);
    if (ready && needsStoreCheck(hRef.current.entitlement, new Date())) {
      void restore(gw()).then((fresh) => {
        const next = applyStoreCheck(hRef.current.entitlement, fresh, new Date());
        if (next !== hRef.current.entitlement) void saveHousehold({ ...hRef.current, entitlement: next });
      });
    }
    return stop;
  }, [ready, saveHousehold]);

  useEffect(() => {
    // A token the gateway issues with a confirmed purchase is kept with the household (D-079).
    onTokenIssued((t) => void saveHousehold({ ...hRef.current, gatewayToken: t }));
    return () => onTokenIssued(null);
  }, [saveHousehold]);

  const track = useCallback((ev: Omit<AppEvent, 'at' | 'l'>) => {
    const h = { ...hRef.current, events: logEvent(hRef.current.events, { ...ev, at: new Date().toISOString(), l: lRef.current }) };
    hRef.current = h;
    setHousehold(h);
    void store.saveHousehold(h).catch(() => {});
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
    clearBookCache();
    await reload();
  }, [reload]);

  const provider = useMemo<ReasoningProvider>(() => {
    const s = household.settings;
    if (s.mode === 'connected' && s.serverUrl && household.consent?.cloudAI) {
      const model = s.provider.startsWith('claude-') ? s.provider : 'claude-opus-5-5';
      return new RemoteProvider(s.serverUrl, model, fetch, familyToken);
    }
    return new DeterministicProvider();
  }, [household]);

  const value = useMemo(
    () => ({ ready, memoryError, household, learner, learners, provider, saveHousehold, saveLearner, createLearner, switchLearner, deleteLearner, deleteEverything, reload, track }),
    [ready, memoryError, household, learner, learners, provider, saveHousehold, saveLearner, createLearner, switchLearner, deleteLearner, deleteEverything, reload, track],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLeon(): LeonState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLeon outside LeonProvider');
  return v;
}
