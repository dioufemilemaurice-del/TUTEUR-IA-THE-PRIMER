import { applyObservation, initialSkillState, refreshReviewStatus } from '../knowledge/bkt';
import { getSkill, hasSkill } from '../curriculum/skills';
import type { Observation, Provenance } from '../types';
import {
  DEFAULT_IDENTITY,
  MEMORY_SCHEMA_VERSION,
  type Household,
  type LearnerMemory,
  type LearnerProfile,
  type LessonEpisode,
  type MemoryFact,
  type TeacherIdentity,
} from './schema';

/** Minimal async key-value interface: AsyncStorage on device, a Map in tests. */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export class MemoryMap implements KeyValueStorage {
  readonly data = new Map<string, string>();
  async getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  async setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  async removeItem(key: string) {
    this.data.delete(key);
  }
}

const HOUSEHOLD_KEY = 'leon/household';
const ERRORS_KEY = 'leon/errors';

/** A technical problem the app recovered from (kept on the device, never sent; D-054). */
export interface ErrorRecord {
  at: string;
  /** The screen, e.g. "/lesson". */
  where: string;
  /** First line of the error message, cut to 160 characters. */
  message: string;
}
const MAX_ERRORS = 20;
const learnerKey = (id: string) => `leon/learner/${id}`;

let idCounter = 0;
export function newId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function defaultHousehold(): Household {
  return {
    schemaVersion: MEMORY_SCHEMA_VERSION,
    learnerIds: [],
    settings: { mode: 'demo', provider: 'demo-deterministic', sessionMinutes: 10, soundOn: true, reduceMotion: false },
  };
}

/** Upgrades stored data written by older app versions. */
export function migrateLearner(raw: unknown): LearnerMemory {
  const m = raw as Partial<LearnerMemory> & { schemaVersion?: number };
  if (!m || typeof m !== 'object' || !m.profile) throw new Error('corrupt learner memory');
  let v = m.schemaVersion ?? 1;
  // An older app must not rewrite memory saved by a newer one: refuse, don't guess.
  if (v > MEMORY_SCHEMA_VERSION) throw new Error(`learner memory is schema v${v}; this app understands up to v${MEMORY_SCHEMA_VERSION}`);
  const out = { ...m } as LearnerMemory;
  if (v < 2) {
    // v1 had no interests/goals/audit and stored identity without voice/style.
    out.interests = out.interests ?? [];
    out.goals = out.goals ?? [];
    out.audit = out.audit ?? [];
    out.identity = { ...DEFAULT_IDENTITY, ...(out.identity ?? {}) };
    out.profile = { ...out.profile, experience: out.profile.experience ?? 'storybook' } as LearnerProfile;
    v = 2;
  }
  out.schemaVersion = v;
  // Drop skill states for skills that no longer exist in the curriculum.
  out.skills = Object.fromEntries(Object.entries(out.skills ?? {}).filter(([id]) => hasSkill(id)));
  return out;
}

export class MemoryStore {
  constructor(private readonly storage: KeyValueStorage, private readonly now: () => Date = () => new Date()) {}

  private iso() {
    return this.now().toISOString();
  }

  async loadHousehold(): Promise<Household> {
    const raw = await this.storage.getItem(HOUSEHOLD_KEY);
    if (!raw) return defaultHousehold();
    try {
      const parsed = JSON.parse(raw) as Household;
      return { ...defaultHousehold(), ...parsed, settings: { ...defaultHousehold().settings, ...parsed.settings } };
    } catch {
      return defaultHousehold();
    }
  }

  async saveHousehold(h: Household): Promise<void> {
    await this.storage.setItem(HOUSEHOLD_KEY, JSON.stringify(h));
  }

  async createLearner(input: Pick<LearnerProfile, 'displayName' | 'ageBand' | 'locale'>, identity?: Partial<TeacherIdentity>): Promise<LearnerMemory> {
    const at = this.iso();
    const memory: LearnerMemory = {
      schemaVersion: MEMORY_SCHEMA_VERSION,
      profile: { id: newId('learner'), createdAt: at, experience: 'storybook', ...input },
      identity: { ...DEFAULT_IDENTITY, ...identity },
      skills: {},
      episodes: [],
      interests: [],
      goals: [],
      plan: [],
      audit: [{ at, action: 'create', detail: 'profile created' }],
    };
    await this.saveLearner(memory);
    const h = await this.loadHousehold();
    h.learnerIds = [...new Set([...h.learnerIds, memory.profile.id])];
    h.activeLearnerId = memory.profile.id;
    await this.saveHousehold(h);
    return memory;
  }

  async loadLearner(id: string): Promise<LearnerMemory | null> {
    const raw = await this.storage.getItem(learnerKey(id));
    if (!raw) return null;
    const memory = migrateLearner(JSON.parse(raw));
    if (memory.profile.id !== id) throw new Error('profile isolation violation');
    const now = this.now();
    for (const [skillId, state] of Object.entries(memory.skills)) {
      memory.skills[skillId] = refreshReviewStatus(state, now);
    }
    return memory;
  }

  async saveLearner(memory: LearnerMemory): Promise<void> {
    await this.storage.setItem(learnerKey(memory.profile.id), JSON.stringify(memory));
  }

  /** Records an observation and updates the skill model. Pure on the input. */
  recordObservation(memory: LearnerMemory, obs: Observation): LearnerMemory {
    const skill = getSkill(obs.skillId);
    const prev = memory.skills[obs.skillId] ?? initialSkillState(skill);
    const next = applyObservation(prev, skill, obs);
    const audit = [...memory.audit];
    if (prev.status !== next.status) {
      audit.push({ at: obs.at, action: 'skill-status', detail: `${obs.skillId}: ${prev.status} → ${next.status}` });
    }
    return { ...memory, skills: { ...memory.skills, [obs.skillId]: next }, audit: audit.slice(-500) };
  }

  startEpisode(memory: LearnerMemory, lessonId: string, skillIds: string[], provider: string): { memory: LearnerMemory; episode: LessonEpisode } {
    const episode: LessonEpisode = {
      id: newId('ep'),
      lessonId,
      skillIds,
      startedAt: this.iso(),
      completed: false,
      explanations: [],
      observations: [],
      summary: { independentCorrect: 0, assistedCorrect: 0, incorrect: 0, uncertain: 0, struggledWith: [], succeededWith: [] },
      provider,
    };
    return { memory: { ...memory, episodes: [...memory.episodes, episode].slice(-200) }, episode };
  }

  /** Updates the episode with an observation and recomputes its data-derived summary. */
  logToEpisode(memory: LearnerMemory, episodeId: string, obs: Observation, explanationId?: string): LearnerMemory {
    const episodes = memory.episodes.map((ep) => {
      if (ep.id !== episodeId) return ep;
      const observations = [...ep.observations, obs];
      const explanations = [...ep.explanations];
      if (explanationId && !explanations.some((e) => e.skillId === obs.skillId && e.explanationId === explanationId)) {
        explanations.push({ skillId: obs.skillId, explanationId, followedBySuccess: false });
      }
      if (obs.outcome === 'correct' && !obs.assisted) {
        for (const e of explanations) if (e.skillId === obs.skillId) e.followedBySuccess = true;
      }
      return { ...ep, observations, explanations, summary: summarize(observations) };
    });
    return { ...memory, episodes };
  }

  endEpisode(memory: LearnerMemory, episodeId: string, completed: boolean): LearnerMemory {
    return {
      ...memory,
      episodes: memory.episodes.map((ep) => (ep.id === episodeId ? { ...ep, endedAt: this.iso(), completed } : ep)),
    };
  }

  /** Adds or corrects a fact. Contradictions keep history; observed beats model. */
  upsertFact(list: MemoryFact[], key: string, value: string, provenance: Provenance, confidence: number, reason: string): MemoryFact[] {
    const at = this.iso();
    const existing = list.find((f) => f.id === key && !f.retractedAt);
    if (!existing) {
      return [...list, { id: key, value, provenance, confidence, createdAt: at, updatedAt: at, history: [] }];
    }
    const rank: Record<Provenance, number> = { parent: 4, observed: 3, learner: 2, system: 2, model: 1 };
    if (rank[provenance] < rank[existing.provenance] && existing.value !== value) {
      // A weaker source cannot overwrite a stronger one: keep, but lower confidence (contradiction).
      return list.map((f) => (f === existing ? { ...f, confidence: Math.max(0.2, f.confidence - 0.2), updatedAt: at } : f));
    }
    return list.map((f) =>
      f === existing
        ? {
            ...f,
            value,
            provenance,
            confidence,
            updatedAt: at,
            history: [{ value: f.value, provenance: f.provenance, at: f.updatedAt, reason }, ...f.history].slice(0, 20),
          }
        : f,
    );
  }

  retractFact(list: MemoryFact[], key: string): MemoryFact[] {
    const at = this.iso();
    return list.map((f) => (f.id === key && !f.retractedAt ? { ...f, retractedAt: at } : f));
  }

  async exportLearner(id: string): Promise<string> {
    const memory = await this.loadLearner(id);
    if (!memory) throw new Error('not found');
    return JSON.stringify({ exportedAt: this.iso(), format: 'leon-learner-export', ...memory }, null, 2);
  }

  /** Effective deletion: removes the record and every reference to it. */
  async deleteLearner(id: string): Promise<void> {
    await this.storage.removeItem(learnerKey(id));
    const h = await this.loadHousehold();
    h.learnerIds = h.learnerIds.filter((x) => x !== id);
    if (h.activeLearnerId === id) h.activeLearnerId = h.learnerIds[0];
    await this.saveHousehold(h);
  }

  async deleteEverything(): Promise<void> {
    const h = await this.loadHousehold();
    for (const id of h.learnerIds) await this.storage.removeItem(learnerKey(id));
    await this.storage.removeItem(HOUSEHOLD_KEY);
    await this.storage.removeItem(ERRORS_KEY);
  }

  async loadErrors(): Promise<ErrorRecord[]> {
    try {
      const list = JSON.parse((await this.storage.getItem(ERRORS_KEY)) ?? '[]') as ErrorRecord[];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  /** Keeps the last 20 problems: time, screen and the first line of the message only. */
  async logError(where: string, message: string): Promise<void> {
    const rec: ErrorRecord = { at: this.iso(), where: where.slice(0, 60), message: (message.split('\n')[0] ?? '').slice(0, 160) };
    await this.storage.setItem(ERRORS_KEY, JSON.stringify([...(await this.loadErrors()), rec].slice(-MAX_ERRORS)));
  }

  async clearErrors(): Promise<void> {
    await this.storage.removeItem(ERRORS_KEY);
  }
}

function summarize(observations: Observation[]): LessonEpisode['summary'] {
  const s: LessonEpisode['summary'] = { independentCorrect: 0, assistedCorrect: 0, incorrect: 0, uncertain: 0, struggledWith: [], succeededWith: [] };
  const struggle = new Map<string, number>();
  const succeed = new Set<string>();
  for (const o of observations) {
    if (o.outcome === 'uncertain') s.uncertain += 1;
    else if (o.outcome === 'incorrect') {
      s.incorrect += 1;
      struggle.set(o.skillId, (struggle.get(o.skillId) ?? 0) + 1);
    } else if (o.assisted) {
      s.assistedCorrect += 1;
      struggle.set(o.skillId, (struggle.get(o.skillId) ?? 0) + 1);
    } else {
      s.independentCorrect += 1;
      succeed.add(o.skillId);
    }
  }
  s.struggledWith = [...struggle.keys()];
  s.succeededWith = [...succeed];
  return s;
}
