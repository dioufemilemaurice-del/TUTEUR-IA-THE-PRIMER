import { z } from 'zod';

import { PICTURE_IDS, STORIES } from '../curriculum/content';
import { hasSkill } from '../curriculum/skills';
import { screenTeacherText } from '../safety/content-filter';

/**
 * LEON Canvas action contract.
 *
 * The AI never ships code to the device. It may only emit actions from this
 * registry; each action is parsed with a strict schema, then checked
 * semantically (assets exist, quantities are sane, answers are among choices),
 * then executed by the canvas state machine. Anything invalid is rejected and
 * the agent falls back to a deterministic plan.
 *
 * Versioned: bump ACTION_CONTRACT_VERSION for any breaking change and keep the
 * previous parser available for migration.
 */
export const ACTION_CONTRACT_VERSION = '1.0.0';

const id = z.string().regex(/^[a-z0-9-]{1,32}$/);
const picture = z.enum(PICTURE_IDS);
const grapheme = z.string().regex(/^[A-Za-zÀ-ÿ]{1,3}$/);
const shortText = z.string().min(1).max(280);

export const ObjectKind = z.enum(['apple', 'star', 'block']);

export const ActionSchemas = {
  say: z.strictObject({
    type: z.literal('say'),
    text: shortText,
    pose: z.enum(['talk', 'listen', 'point', 'encourage', 'think', 'celebrate', 'oops']).optional(),
  }),
  clear_scene: z.strictObject({ type: z.literal('clear_scene') }),
  set_teacher_pose: z.strictObject({
    type: z.literal('set_teacher_pose'),
    pose: z.enum(['idle', 'listen', 'think', 'point', 'encourage', 'celebrate', 'oops']),
  }),
  show_objects: z.strictObject({
    type: z.literal('show_objects'),
    id,
    object: ObjectKind,
    count: z.number().int().min(0).max(10),
    group: z.enum(['left', 'right', 'center']).default('center'),
    draggable: z.boolean().default(false),
  }),
  animate_objects: z.strictObject({
    type: z.literal('animate_objects'),
    id,
    animation: z.enum(['arrive', 'bounce', 'count']),
  }),
  group_objects: z.strictObject({
    type: z.literal('group_objects'),
    ids: z.array(id).min(2).max(3),
    into: id,
  }),
  show_number_line: z.strictObject({
    type: z.literal('show_number_line'),
    id,
    min: z.number().int().min(0).max(99),
    max: z.number().int().min(1).max(100),
    start: z.number().int().min(0).max(100).optional(),
    hops: z.number().int().min(0).max(10).optional(),
  }),
  show_letter: z.strictObject({
    type: z.literal('show_letter'),
    id,
    grapheme,
    picture: picture.optional(),
  }),
  show_word: z.strictObject({
    type: z.literal('show_word'),
    id,
    graphemes: z.array(grapheme).min(1).max(6),
    picture: picture.optional(),
    split: z.boolean().default(true),
  }),
  highlight_grapheme: z.strictObject({
    type: z.literal('highlight_grapheme'),
    wordId: id,
    index: z.number().int().min(0).max(5),
  }),
  blend_phonemes: z.strictObject({
    type: z.literal('blend_phonemes'),
    wordId: id,
    speed: z.enum(['slow', 'normal']).default('slow'),
  }),
  create_interactive_exercise: z.strictObject({
    type: z.literal('create_interactive_exercise'),
    id,
    kind: z.enum(['choice', 'count', 'say-word', 'drag-join']),
    skillId: z.string(),
    prompt: shortText,
    choices: z
      .array(
        z.strictObject({
          id,
          label: z.string().max(24).optional(),
          picture: picture.optional(),
        }),
      )
      .max(4)
      .optional(),
    answer: z.string().max(24),
  }),
  display_story: z.strictObject({
    type: z.literal('display_story'),
    storyId: z.string(),
    page: z.number().int().min(0).max(30),
  }),
  change_explanation: z.strictObject({
    type: z.literal('change_explanation'),
    skillId: z.string(),
    explanationId: z.string().max(40),
  }),
  wait_for_user_action: z.strictObject({
    type: z.literal('wait_for_user_action'),
    exerciseId: id,
    timeoutMs: z.number().int().min(3000).max(120000).default(30000),
  }),
  // Internal-only: produced by the app's assessment engine, never by a model.
  assess_response: z.strictObject({
    type: z.literal('assess_response'),
    exerciseId: id,
    outcome: z.enum(['correct', 'incorrect', 'uncertain']),
  }),
  update_mastery: z.strictObject({
    type: z.literal('update_mastery'),
    skillId: z.string(),
  }),
} as const;

export type ActionType = keyof typeof ActionSchemas;

/** Which actions an AI model is allowed to request. */
export const MODEL_CALLABLE: ReadonlySet<ActionType> = new Set<ActionType>([
  'say',
  'clear_scene',
  'set_teacher_pose',
  'show_objects',
  'animate_objects',
  'group_objects',
  'show_number_line',
  'show_letter',
  'show_word',
  'highlight_grapheme',
  'blend_phonemes',
  'create_interactive_exercise',
  'display_story',
  'change_explanation',
  'wait_for_user_action',
]);

export const CanvasAction = z.discriminatedUnion('type', [
  ActionSchemas.say,
  ActionSchemas.clear_scene,
  ActionSchemas.set_teacher_pose,
  ActionSchemas.show_objects,
  ActionSchemas.animate_objects,
  ActionSchemas.group_objects,
  ActionSchemas.show_number_line,
  ActionSchemas.show_letter,
  ActionSchemas.show_word,
  ActionSchemas.highlight_grapheme,
  ActionSchemas.blend_phonemes,
  ActionSchemas.create_interactive_exercise,
  ActionSchemas.display_story,
  ActionSchemas.change_explanation,
  ActionSchemas.wait_for_user_action,
  ActionSchemas.assess_response,
  ActionSchemas.update_mastery,
]);
// eslint-disable-next-line @typescript-eslint/no-redeclare -- zod schema and its inferred type share one name on purpose
export type CanvasAction = z.infer<typeof CanvasAction>;
export type ActionOf<T extends ActionType> = Extract<CanvasAction, { type: T }>;

export const ActionEnvelope = z.strictObject({
  v: z.literal('1'),
  actions: z.array(z.unknown()).min(1).max(24),
});

export interface ValidationResult {
  ok: CanvasAction[];
  rejected: { index: number; reason: string }[];
}

/**
 * Parses + semantically validates a batch of actions coming from a model.
 * Stateful checks (an id must exist before being animated) are done against a
 * running set of known element ids.
 */
export function validateModelActions(
  raw: unknown,
  opts: { knownIds?: Iterable<string>; source: 'model' | 'app' } = { source: 'model' },
): ValidationResult {
  const result: ValidationResult = { ok: [], rejected: [] };
  const env = ActionEnvelope.safeParse(raw);
  if (!env.success) {
    result.rejected.push({ index: -1, reason: `envelope: ${env.error.issues[0]?.message ?? 'invalid'}` });
    return result;
  }
  const known = new Set(opts.knownIds ?? []);
  env.data.actions.forEach((candidate, index) => {
    const parsed = CanvasAction.safeParse(candidate);
    if (!parsed.success) {
      result.rejected.push({ index, reason: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') });
      return;
    }
    const action = parsed.data;
    if (opts.source === 'model' && !MODEL_CALLABLE.has(action.type)) {
      result.rejected.push({ index, reason: `${action.type} is not model-callable` });
      return;
    }
    const semantic = semanticCheck(action, known);
    if (semantic) {
      result.rejected.push({ index, reason: semantic });
      return;
    }
    trackIds(action, known);
    result.ok.push(action);
  });
  return result;
}

function trackIds(action: CanvasAction, known: Set<string>): void {
  switch (action.type) {
    case 'show_objects':
    case 'show_number_line':
    case 'show_letter':
    case 'show_word':
    case 'create_interactive_exercise':
      known.add(action.id);
      break;
    case 'group_objects':
      known.add(action.into);
      break;
    case 'clear_scene':
      known.clear();
      break;
    default:
      break;
  }
}

export function semanticCheck(action: CanvasAction, known: Set<string>): string | null {
  switch (action.type) {
    case 'say': {
      const screened = screenTeacherText(action.text);
      return screened.ok ? null : `say: ${screened.reason}`;
    }
    case 'animate_objects':
      return known.has(action.id) ? null : `unknown element ${action.id}`;
    case 'group_objects':
      return action.ids.every((i) => known.has(i)) ? null : 'group_objects references unknown ids';
    case 'highlight_grapheme':
    case 'blend_phonemes':
      return known.has(action.wordId) ? null : `unknown word ${action.wordId}`;
    case 'wait_for_user_action':
      return known.has(action.exerciseId) ? null : `unknown exercise ${action.exerciseId}`;
    case 'show_number_line': {
      if (action.max <= action.min) return 'number line max must exceed min';
      if (action.max - action.min > 20) return 'number line too long';
      const start = action.start ?? action.min;
      if (start < action.min || start > action.max) return 'start outside line';
      if (start + (action.hops ?? 0) > action.max) return 'hops overflow the line';
      return null;
    }
    case 'create_interactive_exercise': {
      if (!hasSkill(action.skillId)) return `unknown skill ${action.skillId}`;
      const screened = screenTeacherText(action.prompt);
      if (!screened.ok) return `prompt: ${screened.reason}`;
      if (action.kind === 'choice') {
        if (!action.choices || action.choices.length < 2) return 'choice exercise needs ≥2 choices';
        if (!action.choices.some((c) => c.id === action.answer)) return 'answer is not one of the choices';
        const ids = new Set(action.choices.map((c) => c.id));
        if (ids.size !== action.choices.length) return 'duplicate choice ids';
      }
      if (action.choices?.length && !action.choices.some((c) => c.id === action.answer)) return 'answer is not one of the choices';
      if (action.kind === 'count' && !/^n?\d{1,2}$/.test(action.answer)) return 'count answer must be a number';
      return null;
    }
    case 'display_story': {
      const story = STORIES.find((s) => s.id === action.storyId);
      if (!story) return `unknown story ${action.storyId}`;
      return action.page < story.pages.length ? null : 'page out of range';
    }
    case 'change_explanation':
    case 'update_mastery':
      return hasSkill(action.skillId) ? null : `unknown skill ${action.skillId}`;
    default:
      return null;
  }
}

/** JSON-schema-like tool description handed to LLM providers (server side). */
export function describeActionsForModel(): string {
  return [
    `LEON canvas action contract v${ACTION_CONTRACT_VERSION}. Respond ONLY with JSON {"v":"1","actions":[...]}.`,
    'Allowed actions:',
    '- say {text, pose?: talk|listen|point|encourage|think|celebrate|oops}',
    '- clear_scene {}',
    '- set_teacher_pose {pose: idle|listen|think|point|encourage|celebrate|oops}',
    '- show_objects {id, object: apple|star|block, count 0-10, group: left|right|center, draggable}',
    '- animate_objects {id, animation: arrive|bounce|count}',
    '- group_objects {ids: [id,id], into: id}',
    '- show_number_line {id, min, max (0-100, at most 20 apart), start?, hops?}',
    `- show_letter {id, grapheme, picture?: ${PICTURE_IDS.join('|')}}`,
    '- show_word {id, graphemes: string[], picture?, split}',
    '- highlight_grapheme {wordId, index}',
    '- blend_phonemes {wordId, speed: slow|normal}',
    '- create_interactive_exercise {id, kind: choice|count|say-word|drag-join, skillId, prompt, choices?: [{id,label?,picture?}], answer}',
    `- display_story {storyId: ${STORIES.map((s) => s.id).join('|')}, page}`,
    '- change_explanation {skillId, explanationId}',
    '- wait_for_user_action {exerciseId, timeoutMs}',
    'Ids are lowercase kebab-case. Never reveal the answer in "say" before the learner responds.',
  ].join('\n');
}
