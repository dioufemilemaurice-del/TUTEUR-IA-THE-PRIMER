import type { AgeBand, Locale, Observation, Provenance, SkillState } from '../types';

/**
 * LEON Memory — five kinds of durable memory (docs/MEMORY_ARCHITECTURE.md).
 *
 * A long context window is not memory, and chat history is not pedagogical
 * knowledge. Everything here is structured, timestamped, attributed to a
 * source, and carries a confidence. Model-produced items are always
 * provenance 'model' and never override observed facts.
 */
export const MEMORY_SCHEMA_VERSION = 2;

export interface TeacherIdentity {
  name: string;
  skin: number;
  hairStyle: number;
  hairColor: number;
  outfit: number;
  outfitColor: number;
  accessory: number;
  /** Optional (added in v0.2 without a schema bump): 0 = none / default. */
  hat?: number;
  eyes?: number;
  voice: 'warm' | 'bright' | 'calm';
  style: 'playful' | 'calm' | 'curious';
}

export interface MemoryFact<T = string> {
  id: string;
  value: T;
  provenance: Provenance;
  confidence: number; // 0..1
  createdAt: string;
  updatedAt: string;
  /** Previous values, newest first — corrections never erase history silently. */
  history: { value: T; provenance: Provenance; at: string; reason: string }[];
  /** Set when a fact was retracted (e.g. parent corrected it). */
  retractedAt?: string;
}

export interface LessonEpisode {
  id: string;
  lessonId: string;
  skillIds: string[];
  startedAt: string;
  endedAt?: string;
  completed: boolean;
  /** Explanations tried, in order, with whether an independent success followed. */
  explanations: { skillId: string; explanationId: string; followedBySuccess: boolean }[];
  observations: Observation[];
  /** Deterministic, data-derived summary. Never written by a model. */
  summary: {
    independentCorrect: number;
    assistedCorrect: number;
    incorrect: number;
    uncertain: number;
    struggledWith: string[];
    succeededWith: string[];
  };
  /** Which reasoning provider ran the session (for model-switch audits). */
  provider: string;
}

export interface PlanItem {
  id: string;
  skillId: string;
  reason: 'next-in-sequence' | 'review-due' | 'remediate' | 'parent-goal';
  createdAt: string;
  provenance: Provenance;
}

export interface LearnerProfile {
  id: string;
  /** Display name chosen by the parent. Optional; never sent to AI providers. */
  displayName: string;
  ageBand: AgeBand;
  locale: Locale;
  createdAt: string;
  /** Visual experience chosen explicitly — never changed automatically. */
  experience: 'storybook' | 'explorer' | 'studio';
}

export interface LearnerMemory {
  schemaVersion: number;
  profile: LearnerProfile;
  /** 11.1 Identity memory */
  identity: TeacherIdentity;
  /** 11.2 Skill memory */
  skills: Record<string, SkillState>;
  /** 11.3 Pedagogical experience memory */
  episodes: LessonEpisode[];
  /** 11.4 Personal memory (only learning-relevant interests) */
  interests: MemoryFact[];
  /** 11.5 Prospective memory */
  goals: MemoryFact[];
  plan: PlanItem[];
  /** Stories finished (question answered), with when. Recorded facts only; used for the daily story and the garden. */
  storyLog?: { storyId: string; at: string }[];
  /** Ids of stories finished at least once (derived from storyLog, kept for quick lookup). */
  storiesRead?: string[];
  /** Free play finished (a traced letter, a game played to the end). Never changes mastery. */
  playLog?: { kind: 'trace' | 'game'; id: string; at: string }[];
  /** Read-aloud fluency samples (words heard per minute), observed only; never changes mastery (D-059). */
  fluency?: import('../reading/fluency').FluencySample[];
  /** Spelling levels finished, best stars (practice only; never changes mastery, D-062). */
  spelling?: Record<string, { stars: number; at: string }>;
  /** Levelled mini-games: best stars per game level (practice only, D-064). */
  arcade?: Record<string, number>;
  /** Index of recordings kept on this device only (audio is never in memory, never exported or synced; D-067). */
  recordings?: import('../media/recordings').RecordingMeta[];
  /** The child's drawings and coloured pages (D-066). */
  drawings?: import('../media/recordings').Drawing[];
  /** Books the child made with Leon (deterministic, decodable; D-068). */
  myBooks?: import('../curriculum/content').Story[];
  /** The child's living world (D-073): objects, plants, projects, missions. Own version + repair (core/world/engine.ts). */
  world?: import('../world/engine').WorldState;
  /** The open 3D world (D-086): seed, generator version and the child's changes only. */
  world3d?: import('../world3d/state').World3DState;
  /** Decorations the child chose for Leon's house with sparks (optional: older memories have none). */
  house?: { owned: string[] };
  /** Audit log of memory changes (no raw audio, no raw transcripts). */
  audit: { at: string; action: string; detail: string }[];
}

export interface ConsentRecord {
  parentVerifiedAt: string;
  /** Version of the privacy notice that was accepted. */
  noticeVersion: string;
  voiceProcessing: boolean;
  cloudAI: boolean;
}

export interface Household {
  schemaVersion: number;
  consent?: ConsentRecord;
  activeLearnerId?: string;
  learnerIds: string[];
  settings: {
    mode: 'demo' | 'connected';
    provider: string;
    serverUrl?: string;
    sessionMinutes: number;
    soundOn: boolean;
    reduceMotion: boolean;
    /** Daily lesson time in minutes chosen by a grown-up; 0 or unset = no limit. */
    dailyMinutes?: number;
    /** The family's gentle weekly aim in learning days (garden), default 3. Not a streak. */
    weeklyAim?: number;
    /** A parent-chosen daily reminder on this device (off when absent). Local notification only, never a push server. */
    reminder?: { hour: number; minute: number };
    /** Extra minutes a grown-up gave for one day. */
    extraToday?: { date: string; minutes: number };
    /** A grown-up sits with the child and judges read-aloud words (no microphone needed). */
    grownUpListens?: boolean;
    /** Pictures of the shared-reading books are downloaded from open libraries (on unless a parent turns it off). */
    bookPictures?: boolean;
    /** Connected mode only, off by default: read-aloud recordings are scored by the gateway (Azure pronunciation assessment), never stored (D-044). */
    cloudSpeech?: boolean;
    /** Language of the parent space (the child's language when unset). */
    parentLocale?: Locale;
    /** The family's daily learning goal in minutes, chosen at setup (a target, not a limit; see dailyMinutes). */
    dailyGoal?: number;
    /** A grown-up chose to keep the child's read-aloud recordings on this device (off by default, 30 days, D-067). */
    keepReadings?: boolean;
  };
  /** LEON Plus (D-049). Absent = free. Learning itself is never behind it. */
  entitlement?: import('../commerce/plans').Entitlement;
  /** When the grown-up last saw the paywall offered after the first lesson (it opens by itself only once). */
  paywallSeenAt?: string;
  /** Setup answers (stay on the device; used to tailor the plan and the first lesson, never sent). */
  onboarding?: {
    heardFrom?: 'family' | 'school' | 'store' | 'social' | 'search' | 'other';
    why?: 'school' | 'confidence' | 'books' | 'language' | 'fun';
    level?: 'new' | 'letters' | 'words' | 'sentences';
    completedAt?: string;
  };
  /** Family sync (optional). The secret never leaves the family's devices (D-023). */
  family?: {
    familyId: string;
    deviceToken: string;
    secret: string;
    versions: Record<string, number>;
    /** Classes a child was added to, with the alias the parent chose (D-025). */
    classes?: { classCode: string; memberId: string; learnerId: string; alias: string }[];
  };
  /**
   * Device token the gateway issued when it confirmed a LEON Plus purchase on a
   * device without family sync (D-079). Random; names a device, never a child.
   * Lets the gateway apply the subscription's AI allowance.
   */
  gatewayToken?: string;
  /** On-device product events (no names, answers or audio; never sent). See core/analytics/events.ts. */
  events?: import('../analytics/events').AppEvent[];
  /** The parent's optional pilot survey answers (stay on the device). */
  survey?: import('../analytics/pilot').Survey;
  /** Classes this device teaches (teacher space). The token only opens the class view. */
  teaching?: { classId: string; classCode: string; teacherToken: string }[];
}

export const DEFAULT_IDENTITY: TeacherIdentity = {
  name: 'Leon',
  skin: 2,
  hairStyle: 0,
  hairColor: 0,
  outfit: 0,
  outfitColor: 0,
  accessory: 1,
  hat: 0,
  eyes: 0,
  voice: 'warm',
  style: 'playful',
};
