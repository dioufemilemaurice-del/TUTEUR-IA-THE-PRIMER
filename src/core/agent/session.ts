import { tr } from '../types';
import { assessScoredWord, type ScoredWord } from './pronunciation';
import { validateModelActions, type CanvasAction } from '../canvas/actions';
import { chooseNextSkill } from '../curriculum/engine';
import { getSkill } from '../curriculum/skills';
import type { LearnerMemory } from '../memory/schema';
import { MemoryStore, newId } from '../memory/store';
import { didntHear, firstMiss, praiseFor, secondMiss } from '../personality/voice';
import { sanitizeLearnerUtterance } from '../safety/content-filter';
import type { Observation, ResponseOutcome } from '../types';
import { assessChoice, assessSpokenWord, type SpeechHypothesis } from './assessment';
import type { ExerciseItem, LessonPlan } from './lesson-types';
import { DeterministicProvider, type ExplainContext, type ReasoningProvider } from './providers';

/**
 * LEON Agent — one teaching session.
 *
 *   Observe → Understand → Plan → Teach → Evaluate → Adapt → Memorize
 *
 * The session is a deterministic state machine. AI providers are consulted
 * only to propose alternative explanations; their output is validated against
 * the canvas contract and replaced by the deterministic engine when invalid,
 * slow or unavailable. Assessment and mastery are never delegated to a model.
 */

export type LearnerResponse =
  | { kind: 'choice'; choiceId: string }
  | { kind: 'speech'; hypotheses: SpeechHypothesis[] }
  | { kind: 'speech-unavailable' }
  /** Per-word pronunciation scores from the consented cloud path (D-044); judged here, not by the vendor. */
  | { kind: 'speech-scored'; words: ScoredWord[]; confidence: number }
  /** A grown-up sitting with the child judged the read-aloud (Reading.com-style co-play). */
  | { kind: 'grown-up'; readRight: boolean };

export interface AgentEvent {
  phase: 'observe' | 'understand' | 'plan' | 'teach' | 'evaluate' | 'adapt' | 'memorize';
  detail: string;
  at: string;
}

export interface Turn {
  actions: CanvasAction[];
  exercise: ExerciseItem | null;
  done: boolean;
  /** Which part of the current item the learner is on (for the UI). */
  attempt: number;
  progress: { index: number; total: number };
  /** How the last answer went, for the answer banner (data only; the line is still spoken by the engine). */
  feedback?: { outcome: 'correct' | 'incorrect' | 'uncertain'; streak: number; finalMiss?: boolean };
}

export interface SessionOptions {
  plan: LessonPlan;
  memory: LearnerMemory;
  store: MemoryStore;
  provider?: ReasoningProvider;
  speechAvailable: boolean;
  persist: (m: LearnerMemory) => Promise<void> | void;
  now?: () => Date;
  providerTimeoutMs?: number;
  seed?: number;
}

export class LessonSession {
  readonly plan: LessonPlan;
  memory: LearnerMemory;
  readonly events: AgentEvent[] = [];
  readonly episodeId: string;
  private index = 0;
  private attempt = 0;
  private uncertain = 0;
  private current: ExerciseItem | null = null;
  private taught = new Set<string>();
  private triedExplanations = new Map<string, string[]>();
  private currentExplanation: string | undefined;
  /** Explanation given on an earlier item, credited on the next independent success. */
  private pendingExplanation = new Map<string, string>();
  private streak = 0;
  private finished = false;
  private readonly fallback = new DeterministicProvider();
  private readonly provider: ReasoningProvider;
  private readonly now: () => Date;
  private seed: number;

  constructor(private readonly opts: SessionOptions) {
    this.plan = opts.plan;
    this.provider = opts.provider ?? this.fallback;
    this.now = opts.now ?? (() => new Date());
    this.seed = opts.seed ?? 7;
    const started = opts.store.startEpisode(opts.memory, opts.plan.id, opts.plan.skillIds, this.provider.id);
    this.memory = started.memory;
    this.episodeId = started.episode.id;
    this.log('plan', `lesson ${opts.plan.id} with ${opts.plan.items.length} items via ${this.provider.id}`);
  }

  get isFinished() {
    return this.finished;
  }

  private log(phase: AgentEvent['phase'], detail: string) {
    this.events.push({ phase, detail, at: this.now().toISOString() });
  }

  private turn(actions: CanvasAction[], feedback?: Turn['feedback']): Turn {
    return {
      feedback,
      actions,
      exercise: this.finished ? null : this.current,
      done: this.finished,
      attempt: this.attempt,
      progress: { index: Math.min(this.index, this.plan.items.length), total: this.plan.items.length },
    };
  }

  async start(): Promise<Turn> {
    await this.opts.persist(this.memory);
    const actions = [...this.plan.intro, ...this.present(this.plan.items[0])];
    return this.turn(actions);
  }

  /** Builds the actions that show an item; swaps speech items for touch when needed. */
  private present(item: ExerciseItem | undefined, opts: { reteach?: boolean } = {}): CanvasAction[] {
    if (!item) return this.finish();
    let shown = item;
    if (item.kind === 'say-word' && item.speech && !this.opts.speechAvailable) {
      shown = { ...item.speech.fallback };
      this.log('adapt', `speech unavailable → touch alternative for ${item.id}`);
    }
    this.current = shown;
    const actions: CanvasAction[] = [];
    if (item.teach && !this.taught.has(item.id) && !opts.reteach) {
      this.taught.add(item.id);
      actions.push(...item.teach);
      this.log('teach', `introduce ${item.skillId}`);
    }
    actions.push(...shown.setup);
    actions.push({
      type: 'create_interactive_exercise',
      id: 'exercise',
      kind: shown.kind,
      skillId: shown.skillId,
      prompt: shown.prompt,
      choices: shown.choices?.map((c) => ({ id: c.id.slice(0, 32), label: c.label, picture: c.picture })),
      answer: shown.answer,
    });
    actions.push({ type: 'say', pose: shown.kind === 'say-word' ? 'talk' : 'point', text: shown.prompt });
    actions.push({ type: 'wait_for_user_action', exerciseId: 'exercise', timeoutMs: 60000 });
    actions.push({ type: 'set_teacher_pose', pose: 'listen' });
    return actions;
  }

  private errorTagFor(item: ExerciseItem, choiceId: string): string | undefined {
    const t = item.target;
    if (t.kind === 'add') {
      const got = Number(choiceId.replace(/^n/, ''));
      if (Math.abs(got - (t.a + t.b)) === 1) return 'off-by-one';
      if (got === Math.max(t.a, t.b)) return 'counts-one-group-only';
    }
    if (t.kind === 'count') {
      const got = Number(choiceId.replace(/^n/, ''));
      return got > t.n ? 'double-count' : 'skips-object';
    }
    if (t.kind === 'decode' || t.kind === 'oral-blend') {
      const chosen = item.choices?.find((c) => c.id === choiceId)?.label ?? choiceId;
      const answer = item.choices?.find((c) => c.id === item.answer)?.label ?? item.answer;
      if (chosen[0]?.toLowerCase() === answer[0]?.toLowerCase()) return 'guesses-from-first-letter';
      return 'vowel-swap';
    }
    if (t.kind === 'letter') return 'visual-confusion';
    return undefined;
  }

  async respond(response: LearnerResponse): Promise<Turn> {
    const item = this.current;
    if (!item || this.finished) return this.turn([]);
    this.log('observe', `${item.id}: ${response.kind}`);

    if (response.kind === 'speech-unavailable' && item.kind === 'say-word') {
      const original = this.plan.items[this.index];
      if (original?.speech) {
        this.current = { ...original.speech.fallback };
        this.log('adapt', 'microphone unavailable → touch alternative');
        const fb = this.current;
        return this.turn([
          { type: 'say', pose: 'talk', text: tr(this.plan.locale, { en: 'No microphone? No problem — let’s do it with taps.', fr: 'Pas de micro ? Pas de souci, on fait autrement.', es: '¿Sin micrófono? No pasa nada, lo hacemos tocando.', pt: 'Sem microfone? Tudo bem, vamos fazer tocando.' }) },
          ...fb.setup,
          { type: 'create_interactive_exercise', id: 'exercise', kind: fb.kind, skillId: fb.skillId, prompt: fb.prompt, choices: fb.choices, answer: fb.answer },
          { type: 'say', pose: 'point', text: fb.prompt },
          { type: 'wait_for_user_action', exerciseId: 'exercise', timeoutMs: 60000 },
        ]);
      }
    }

    let outcome: ResponseOutcome;
    let captureConfidence = 1;
    let errorTag: string | undefined;
    let modality: Observation['modality'] = item.kind === 'drag-join' ? 'drag' : 'touch';
    if (response.kind === 'choice') {
      outcome = assessChoice(item.answer, response.choiceId);
      if (outcome === 'incorrect') errorTag = this.errorTagFor(item, response.choiceId);
    } else if (response.kind === 'speech') {
      modality = 'speech';
      const clean = response.hypotheses.map((h) => ({ ...h, transcript: sanitizeLearnerUtterance(h.transcript).text }));
      const res = assessSpokenWord(item.speech?.word ?? item.answer, clean);
      outcome = res.outcome;
      captureConfidence = Math.max(0, ...clean.map((h) => h.confidence));
    } else if (response.kind === 'speech-scored') {
      modality = 'speech';
      outcome = assessScoredWord(item.speech?.word ?? item.answer, response.words, response.confidence).outcome;
      captureConfidence = Math.max(0, Math.min(1, response.confidence));
    } else if (response.kind === 'grown-up') {
      modality = 'parent-report';
      outcome = response.readRight ? 'correct' : 'incorrect';
    } else {
      outcome = 'uncertain';
    }
    this.log('understand', `${item.id} → ${outcome}${errorTag ? ` (${errorTag})` : ''}`);

    const obs: Observation = {
      skillId: item.skillId,
      outcome,
      assisted: this.attempt > 0,
      hintsUsed: this.attempt,
      errorTag,
      explanationId: this.attempt > 0 ? this.currentExplanation : this.pendingExplanation.get(item.skillId),
      modality,
      captureConfidence,
      at: this.now().toISOString(),
    };
    this.memory = this.opts.store.recordObservation(this.memory, obs);
    this.memory = this.opts.store.logToEpisode(this.memory, this.episodeId, obs, this.currentExplanation);
    await this.opts.persist(this.memory);
    this.log('memorize', `${item.skillId} p=${this.memory.skills[item.skillId]?.pKnown.toFixed(2)} status=${this.memory.skills[item.skillId]?.status}`);
    const locale = this.plan.locale;
    this.seed += 1;

    if (outcome === 'uncertain') {
      this.uncertain += 1;
      if (this.uncertain >= 2 && item.kind === 'say-word') {
        return this.respond({ kind: 'speech-unavailable' });
      }
      return this.turn([
        { type: 'say', pose: 'listen', text: didntHear(locale, this.seed) },
        { type: 'wait_for_user_action', exerciseId: 'exercise', timeoutMs: 60000 },
      ], { outcome: 'uncertain', streak: this.streak });
    }

    if (outcome === 'correct') {
      if (this.attempt === 0) this.pendingExplanation.delete(item.skillId);
      this.streak += 1;
      const praise = praiseFor(item.target.kind, locale, this.seed, this.streak);
      const actions: CanvasAction[] = [{ type: 'set_teacher_pose', pose: 'celebrate' }];
      if (praise) actions.push({ type: 'say', pose: 'celebrate', text: praise });
      this.advance();
      return this.turn([...actions, ...this.present(this.plan.items[this.index])], { outcome: 'correct', streak: this.streak });
    }

    // Incorrect
    this.streak = 0;
    this.attempt += 1;
    this.log('evaluate', `${item.id} attempt ${this.attempt} incorrect`);
    if (this.attempt === 1) {
      const explanation = await this.explain(item);
      return this.turn([
        { type: 'say', pose: 'oops', text: firstMiss(locale, this.seed) },
        ...explanation,
        ...this.present(item, { reteach: true }),
      ], { outcome: 'incorrect', streak: 0 });
    }
    if (this.attempt === 2) {
      // Worked example: show the answer together, then the learner does it (assisted).
      const answerChoice = item.choices?.find((c) => c.id === item.answer);
      const reveal = answerChoice?.label ?? (item.target.kind === 'add' ? String(item.target.a + item.target.b) : item.answer);
      return this.turn([
        { type: 'say', pose: 'encourage', text: secondMiss(locale, this.seed) },
        ...item.setup,
        {
          type: 'say',
          pose: 'point',
          text: tr(locale, { en: `It’s ${reveal}. Let’s tap it together.`, fr: `La réponse, c’est ${reveal}. Touche-la avec moi.`, es: `Es ${reveal}. Vamos a tocarlo juntos.`, pt: `É ${reveal}. Vamos tocar juntos.` }),
        },
        { type: 'create_interactive_exercise', id: 'exercise', kind: item.kind === 'say-word' ? 'choice' : item.kind, skillId: item.skillId, prompt: item.prompt, choices: item.choices, answer: item.answer },
        { type: 'wait_for_user_action', exerciseId: 'exercise', timeoutMs: 60000 },
      ], { outcome: 'incorrect', streak: 0 });
    }
    // Third miss: stop drilling, plan remediation, move on without frustration.
    this.log('adapt', `${item.skillId} flagged for remediation next session`);
    this.advance();
    return this.turn([
      { type: 'say', pose: 'encourage', text: tr(locale, { en: 'We’ll come back to this one another day. Let’s move on.', fr: 'On reviendra sur celui-là une autre fois. Passons à la suite.', es: 'Volveremos a este otro día. Sigamos.', pt: 'A gente volta nesse outro dia. Vamos em frente.' }) },
      ...this.present(this.plan.items[this.index]),
    ], { outcome: 'incorrect', streak: 0, finalMiss: true });
  }

  private advance() {
    if (this.current && this.currentExplanation) this.pendingExplanation.set(this.current.skillId, this.currentExplanation);
    this.index += 1;
    this.attempt = 0;
    this.uncertain = 0;
    this.currentExplanation = undefined;
  }

  private async explain(item: ExerciseItem): Promise<CanvasAction[]> {
    const skill = getSkill(item.skillId);
    const tried = this.triedExplanations.get(item.skillId) ?? [];
    const ctx: ExplainContext = {
      skillId: item.skillId,
      target: item.target,
      attempt: this.attempt,
      tried,
      worked: this.memory.skills[item.skillId]?.explanationsThatWorked ?? [],
      candidates: skill.alternativeExplanations,
      ageBand: this.memory.profile.ageBand,
      locale: this.plan.locale,
    };
    const tryProvider = async (p: ReasoningProvider): Promise<{ id: string; actions: CanvasAction[] } | null> => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), this.opts.providerTimeoutMs ?? 8000);
      try {
        const res = await p.explain(ctx, ctrl.signal);
        const v = validateModelActions(res.envelope, { source: 'model' });
        if (v.rejected.length > 0 || v.ok.length === 0) {
          this.log('adapt', `${p.id} proposal rejected: ${v.rejected.map((r) => r.reason).join(' | ').slice(0, 200)}`);
          return null;
        }
        return { id: res.explanationId, actions: v.ok };
      } catch (e) {
        this.log('adapt', `${p.id} unavailable (${(e as Error).message}); falling back`);
        return null;
      } finally {
        clearTimeout(timer);
      }
    };
    let result = await tryProvider(this.provider);
    if (!result && this.provider !== this.fallback) result = await tryProvider(this.fallback);
    if (!result) return [{ type: 'say', text: 'Let’s look again, slowly.' }];
    this.currentExplanation = result.id;
    this.triedExplanations.set(item.skillId, [...tried, result.id]);
    this.log('adapt', `explanation ${result.id} for ${item.skillId}`);
    return result.actions;
  }

  private finish(): CanvasAction[] {
    if (this.finished) return [];
    this.finished = true;
    this.current = null;
    this.memory = this.opts.store.endEpisode(this.memory, this.episodeId, true);
    const next = chooseNextSkill(this.memory, this.plan.subject);
    this.memory = {
      ...this.memory,
      plan: [
        ...this.memory.plan.filter((p) => p.skillId !== next.skillId),
        { id: newId('plan'), skillId: next.skillId, reason: next.reason === 'all-mastered' ? 'next-in-sequence' : next.reason, createdAt: this.now().toISOString(), provenance: 'system' as const },
      ].slice(-10),
    };
    void this.opts.persist(this.memory);
    this.log('memorize', `episode closed; next planned skill ${next.skillId} (${next.reason})`);
    const ep = this.memory.episodes.find((e) => e.id === this.episodeId)!;
    const own = ep.summary.independentCorrect;
    const recap = tr(this.plan.locale, {
      en: `That’s our lesson for today. You got ${own} on your own. I’ll remember where we are for next time.`,
      fr: `C’est fini pour aujourd’hui. Tu as trouvé ${own} réponse${own > 1 ? 's' : ''} tout seul. Je m’en souviendrai pour la prochaine fois.`,
      es: `Terminamos por hoy. Acertaste ${own} tú solo. Me acordaré de dónde lo dejamos.`,
      pt: `Por hoje é isso. Você acertou ${own} sozinho. Vou lembrar onde paramos.`,
    });
    return [
      { type: 'clear_scene' },
      { type: 'set_teacher_pose', pose: 'celebrate' },
      { type: 'say', pose: 'celebrate', text: recap },
    ];
  }

  /** Called when the learner leaves mid-lesson: progress is kept, episode marked incomplete. */
  async abort(): Promise<void> {
    if (this.finished) return;
    this.memory = this.opts.store.endEpisode(this.memory, this.episodeId, false);
    await this.opts.persist(this.memory);
    this.log('memorize', 'session interrupted; progress kept');
  }
}
