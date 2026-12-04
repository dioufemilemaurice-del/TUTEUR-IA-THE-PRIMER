import type { ExerciseItem, LessonPlan } from '../agent/lesson-types';
import type { LearnerMemory } from '../memory/schema';
import { GOLDEN_MATH, GOLDEN_READING } from '../lessons/golden';
import { tr, type Locale, type SkillDefinition, type Subject } from '../types';
import { EN_GRAPHEMES, EN_WORDS, graphemesFor, PICTURE_IDS, type PictureId } from './content';
import { generateMathItem } from './math';
import { heartWordsFor, wordPool, wordsFor } from './programme';
import { SKILLS, getSkill } from './skills';

/** Small deterministic PRNG so generated practice is reproducible in tests. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const statusOf = (m: LearnerMemory, id: string) => m.skills[id]?.status ?? 'locked';
const isMastered = (m: LearnerMemory, id: string) => ['mastered', 'review-due'].includes(statusOf(m, id));

export function skillsFor(locale: Locale, subject: Subject): SkillDefinition[] {
  return SKILLS.filter((s) => s.subject === subject && (s.locale === locale || s.locale === 'any')).sort((a, b) => a.stage - b.stage);
}

/** A skill is available when all its prerequisites are at least being learned with evidence. */
export function isUnlocked(memory: LearnerMemory, skill: SkillDefinition): boolean {
  return skill.prerequisites.every((p) => {
    const st = memory.skills[p];
    return st && (isMastered(memory, p) || (st.independentCorrect >= 1 && st.pKnown >= 0.5));
  });
}

export interface NextStep {
  skillId: string;
  reason: 'review-due' | 'remediate' | 'next-in-sequence' | 'all-mastered';
}

/** Curriculum engine: review first, then unfinished learning, then the next new skill. */
export function chooseNextSkill(memory: LearnerMemory, subject: Subject): NextStep {
  const skills = skillsFor(memory.profile.locale, subject);
  const due = skills.find((s) => statusOf(memory, s.id) === 'review-due');
  if (due) return { skillId: due.id, reason: 'review-due' };
  const learning = skills.find((s) => statusOf(memory, s.id) === 'learning' && isUnlocked(memory, s));
  if (learning) return { skillId: learning.id, reason: 'remediate' };
  const fresh = skills.find((s) => !isMastered(memory, s.id) && isUnlocked(memory, s));
  if (fresh) return { skillId: fresh.id, reason: 'next-in-sequence' };
  return { skillId: skills[skills.length - 1]!.id, reason: 'all-mastered' };
}

/** Picks the first golden lesson for a newcomer, generated practice afterwards. */
export function planSession(memory: LearnerMemory, subject: Subject, seed = Date.now()): LessonPlan {
  const golden = subject === 'reading' ? GOLDEN_READING : GOLDEN_MATH;
  const done = memory.episodes.some((e) => e.lessonId === golden.id && e.completed);
  if (!done && memory.profile.locale === golden.locale) return golden;
  return generatePractice(memory, subject, seed);
}

export function generatePractice(memory: LearnerMemory, subject: Subject, seed: number): LessonPlan {
  const rnd = mulberry32(seed);
  const primary = chooseNextSkill(memory, subject);
  const skills = skillsFor(memory.profile.locale, subject);
  // Interleave: 3 items of the focus skill + up to 2 retrieval items from mastered skills.
  const mastered = skills.filter((s) => isMastered(memory, s.id) && s.id !== primary.skillId);
  const focus = getSkill(primary.skillId);
  const items: ExerciseItem[] = [];
  for (let i = 0; i < 3; i++) {
    const it = generateItem(focus, memory.profile.locale, rnd, i);
    if (it) items.push(it);
  }
  for (const s of shuffle(mastered, rnd).slice(0, 2)) {
    const it = generateItem(s, memory.profile.locale, rnd, items.length);
    if (it) items.splice(Math.floor(rnd() * (items.length + 1)), 0, it);
  }
  if (items.length === 0) {
    // Focus skill has no item generator yet: practise the latest skills that do.
    for (const s of [...skills].reverse()) {
      if (items.length >= 3) break;
      if (!isUnlocked(memory, s) && s.prerequisites.length > 0) continue;
      const it = generateItem(s, memory.profile.locale, rnd, items.length);
      if (it) items.push(it);
    }
  }
  return {
    id: `practice-${focus.id}-${seed}`,
    title: focus.title,
    subject,
    locale: memory.profile.locale,
    skillIds: [...new Set(items.map((i) => i.skillId))],
    intro: [
      { type: 'clear_scene' },
      {
        type: 'say',
        pose: 'talk',
        text:
          primary.reason === 'review-due'
            ? tr(memory.profile.locale, { en: "Let's revisit something you already know, so it stays strong.", fr: 'On revoit quelque chose que tu connais, pour que ça reste bien dans ta tête.', es: 'Repasamos algo que ya sabes, para que no se te olvide.', pt: 'Vamos revisar algo que você já sabe, para não esquecer.' })
            : tr(memory.profile.locale, { en: "Here we go. I've prepared a few challenges for you.", fr: "C'est parti. Je t'ai préparé quelques défis.", es: '¡Vamos! Te preparé algunos retos.', pt: 'Vamos lá! Preparei alguns desafios para você.' }),
      },
    ],
    items,
  };
}

const n = (k: number) => ({ id: `n${k}`, label: String(k) });

/** Choice ids must match the canvas id rule [a-z0-9-]: accents and other letters are encoded. */
export const safeId = (prefix: string, s: string) =>
  `${prefix}-${[...s.toLowerCase()].map((c) => (/[a-z0-9]/.test(c) ? c : `x${c.codePointAt(0)!.toString(36)}`)).join('')}`.slice(0, 32);

const stripAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function generateItem(skill: SkillDefinition, locale: Locale, rnd: () => number, index: number): ExerciseItem | null {
  const id = `${skill.id.replace(/\./g, '-')}-${index}-${Math.floor(rnd() * 1e6)}`.slice(0, 32).toLowerCase();
  const graphemes = graphemesFor(locale);

  if (/\.ls\./.test(skill.id)) {
    const letter = skill.id.split('.').slice(2).join('.');
    const info = graphemes[letter];
    if (!info) return null;
    // With a keyword picture: "which picture starts with this sound?" (v1 letters).
    if (info.picture && /^(en|fr)\.ls\.[a-z]$/.test(skill.id) && rnd() < 0.5) {
      const distractors = shuffle(
        PICTURE_IDS.filter((p) => p !== info.picture && ['sun', 'top', 'apple', 'moon', 'pig', 'nest', 'fish', 'star'].includes(p) && !Object.values(graphemes).some((x) => x.picture === p && x.grapheme === letter)),
        rnd,
      ).slice(0, 2) as PictureId[];
      return {
        id,
        skillId: skill.id,
        kind: 'choice',
        prompt: tr(locale, { en: 'Which picture starts with the sound of this letter?', fr: 'Quelle image commence par le son de cette lettre ?', es: '¿Qué dibujo empieza con el sonido de esta letra?', pt: 'Qual figura começa com o som desta letra?' }),
        choices: shuffle([info.picture, ...distractors], rnd).map((p) => ({ id: p, picture: p })),
        answer: info.picture,
        setup: [{ type: 'clear_scene' }, { type: 'show_letter', id: 'letter', grapheme: info.grapheme }],
        target: { kind: 'letter', grapheme: info.grapheme, locale },
      };
    }
    // Any language: hear the sound, find the letters that make it.
    // Distractors: letters taught up to this one, never an accent variant or a same-sound spelling.
    const order = Object.keys(graphemes);
    const upTo = Math.max(order.indexOf(info.grapheme), 4);
    const others = shuffle(
      order
        .slice(0, upTo + 1)
        .map((k) => graphemes[k]!)
        .filter((x) => x.grapheme !== info.grapheme && x.say !== info.say && stripAccents(x.grapheme) !== stripAccents(info.grapheme) && x.grapheme.length <= Math.max(2, info.grapheme.length)),
      rnd,
    ).slice(0, 2);
    return {
      id,
      skillId: skill.id,
      kind: 'choice',
      prompt: tr(locale, {
        en: `Listen: ${info.say}. Which letters make that sound?`,
        fr: `Écoute : ${info.say}. Quelles lettres font ce son ?`,
        es: `Escucha: ${info.say}. ¿Qué letras hacen ese sonido?`,
        pt: `Escute: ${info.say}. Quais letras fazem esse som?`,
      }),
      choices: shuffle([info, ...others], rnd).map((x) => ({ id: safeId('g', x.grapheme), label: x.grapheme })),
      answer: safeId('g', info.grapheme),
      setup: [{ type: 'clear_scene' }],
      target: { kind: 'letter', grapheme: info.grapheme, locale },
    };
  }

  // v2 decode units (all languages): read aloud, with "find the word from its sounds" as the touch fallback.
  if (/^(en|fr|es|pt)\.dec\.u\d+$/.test(skill.id)) {
    const words = wordsFor(skill.id);
    if (words.length < 3) return null;
    const w = words[Math.floor(rnd() * words.length)]!;
    const pool = wordPool(locale).filter((x) => x.toLowerCase() !== w.word.toLowerCase());
    const near = shuffle(words.filter((x) => x.word !== w.word).map((x) => x.word), rnd).slice(0, 1);
    const far = shuffle(pool.filter((x) => !near.includes(x)), rnd).slice(0, 2 - near.length);
    const choices = shuffle([w.word, ...near, ...far], rnd).map((x) => ({ id: safeId('w', x), label: x }));
    const sounds = w.graphemes.map((x) => graphemes[x.toLowerCase()]?.say ?? x).join('… ');
    const target = { kind: 'decode' as const, graphemes: w.graphemes, locale };
    const fallback: Omit<ExerciseItem, 'speech' | 'teach'> = {
      id: `${id}-f`.slice(0, 32),
      skillId: skill.id,
      kind: 'choice',
      prompt: tr(locale, { en: `Find the word that says ${sounds}.`, fr: `Trouve le mot qui dit ${sounds}.`, es: `Busca la palabra que dice ${sounds}.`, pt: `Encontre a palavra que diz ${sounds}.` }),
      choices,
      answer: safeId('w', w.word),
      setup: [{ type: 'clear_scene' }],
      target,
    };
    if (rnd() < 0.5) return { ...fallback, id };
    return {
      id,
      skillId: skill.id,
      kind: 'say-word',
      prompt: tr(locale, { en: 'Read this word to me.', fr: 'Lis-moi ce mot.', es: 'Léeme esta palabra.', pt: 'Leia esta palavra para mim.' }),
      answer: w.word.toLowerCase(),
      setup: [{ type: 'clear_scene' }, { type: 'show_word', id: 'word', graphemes: w.graphemes, split: false }],
      target,
      speech: { word: w.word.toLowerCase(), fallback },
    };
  }

  // Heart words: hear it, find it.
  if (/\.hw\.\d+$/.test(skill.id)) {
    const set = heartWordsFor(skill.id);
    if (set.length < 3) return null;
    const word = set[Math.floor(rnd() * set.length)]!;
    const others = shuffle(set.filter((x) => x !== word), rnd).slice(0, 2);
    return {
      id,
      skillId: skill.id,
      kind: 'choice',
      // [[word]] is spoken but not shown in the subtitle, so the child must read the choices.
      prompt: tr(locale, { en: `Find the word [[${word}]].`, fr: `Trouve le mot [[${word}]].`, es: `Busca la palabra [[${word}]].`, pt: `Encontre a palavra [[${word}]].` }),
      choices: shuffle([word, ...others], rnd).map((x) => ({ id: safeId('h', x), label: x })),
      answer: safeId('h', word),
      setup: [{ type: 'clear_scene' }],
      target: { kind: 'heart-word', word, locale },
    };
  }

  {
    const m = generateMathItem(skill.id, locale, rnd, id);
    if (m) return m;
  }

  if (skill.id.startsWith('en.dec.') || skill.id === 'en.pa.blend-oral') {
    const pool = EN_WORDS.filter((w) => w.picture && (w.skillId === skill.id || skill.id === 'en.pa.blend-oral' || w.skillId === 'en.dec.blend-mast'));
    const word = pool[Math.floor(rnd() * pool.length)]!;
    const others = shuffle(EN_WORDS.filter((w) => w.picture && w.picture !== word.picture), rnd).slice(0, 2);
    const choices = shuffle([word, ...others], rnd).map((w) => ({ id: w.picture!, picture: w.picture!, label: w.word }));
    const oral = skill.id === 'en.pa.blend-oral';
    return {
      id,
      skillId: skill.id,
      kind: 'choice',
      prompt: oral
        ? `Robot talk: ${word.graphemes.map((x) => EN_GRAPHEMES[x.toLowerCase()]?.say ?? x).join('… ')}. Which picture?`
        : 'Read the word, then tap its picture.',
      choices: oral ? choices : choices.map(({ id: cid, picture }) => ({ id: cid, picture })),
      answer: word.picture!,
      setup: oral ? [{ type: 'clear_scene' }] : [{ type: 'clear_scene' }, { type: 'show_word', id: 'word', graphemes: word.graphemes, split: true }],
      target: { kind: oral ? 'oral-blend' : 'decode', graphemes: word.graphemes, locale },
    };
  }

  if (skill.id === 'en.pa.initial-sound') {
    const targets = ['m', 's', 't', 'p', 'n'] as const;
    const letter = targets[Math.floor(rnd() * targets.length)]!;
    const info = EN_GRAPHEMES[letter]!;
    const distractors = shuffle(['apple', 'sun', 'moon', 'top', 'pig', 'nest'].filter((p) => p !== info.picture), rnd).slice(0, 2) as PictureId[];
    return {
      id,
      skillId: skill.id,
      kind: 'choice',
      prompt: `Which one starts with ${info.say}?`,
      choices: shuffle([info.picture!, ...distractors], rnd).map((p) => ({ id: p, picture: p, label: p })),
      answer: info.picture!,
      setup: [{ type: 'clear_scene' }],
      target: { kind: 'initial-sound', grapheme: letter, locale },
    };
  }

  if (skill.id === 'math.count.to5') {
    const k = 1 + Math.floor(rnd() * 5);
    return {
      id,
      skillId: skill.id,
      kind: 'count',
      prompt: tr(locale, { en: 'How many stars?', fr: "Combien d'étoiles ?", es: '¿Cuántas estrellas hay?', pt: 'Quantas estrelas?' }),
      choices: shuffle([k, k === 1 ? 3 : k - 1, k + 1], rnd).map(n),
      answer: `n${k}`,
      setup: [{ type: 'clear_scene' }, { type: 'show_objects', id: 'stars', object: 'star', count: k, group: 'center', draggable: false }],
      target: { kind: 'count', n: k },
    };
  }

  if (skill.id.startsWith('math.add.')) {
    const limit = skill.id.endsWith('within10') ? 10 : 5;
    const a = 1 + Math.floor(rnd() * (limit - 1));
    const b = 1 + Math.floor(rnd() * (limit - a));
    const sum = a + b;
    const visual = rnd() < 0.5 && limit === 5;
    return {
      id,
      skillId: skill.id,
      kind: 'choice',
      prompt: tr(locale, { en: `${a} and ${b} more. How many?`, fr: `${a}, et encore ${b}. Combien en tout ?`, es: `${a} y ${b} más. ¿Cuántos son?`, pt: `${a} e mais ${b}. Quantos são?` }),
      choices: shuffle([sum, sum - 1, sum + 1], rnd).map(n),
      answer: `n${sum}`,
      setup: visual
        ? [
            { type: 'clear_scene' },
            { type: 'show_objects', id: 'left-group', object: 'apple', count: a, group: 'left', draggable: false },
            { type: 'show_objects', id: 'right-group', object: 'apple', count: b, group: 'right', draggable: false },
          ]
        : [{ type: 'clear_scene' }],
      target: { kind: 'add', a, b },
    };
  }

  // Skills without a generator yet (fluency, comprehension, French syllables) are
  // taught through the library's read-along stories instead.
  return null;
}

/**
 * Skills worth a warm-up today, most useful first: due reviews (spaced
 * repetition), then fragile skills (being learned, with recent misses), then
 * mastered skills not seen for the longest time. Across reading and numbers.
 */
export function reviewCandidates(memory: LearnerMemory, now: Date): string[] {
  const all = [...skillsFor(memory.profile.locale, 'reading'), ...skillsFor(memory.profile.locale, 'math')];
  const st = (id: string) => memory.skills[id];
  const due = all.filter((s) => {
    const x = st(s.id);
    return x && (x.status === 'review-due' || (x.status === 'mastered' && x.nextReviewAt && Date.parse(x.nextReviewAt) <= now.getTime()));
  });
  const fragile = all
    .filter((s) => st(s.id)?.status === 'learning' && (st(s.id)!.incorrect > 0 || st(s.id)!.pKnown < 0.6))
    .sort((a, b) => st(a.id)!.pKnown - st(b.id)!.pKnown);
  const old = all
    .filter((s) => isMastered(memory, s.id))
    .sort((a, b) => Date.parse(st(a.id)!.lastPracticedAt ?? '1970') - Date.parse(st(b.id)!.lastPracticedAt ?? '1970'));
  return [...new Set([...due, ...fragile, ...old].map((s) => s.id))];
}

/** A short warm-up of retrieval practice: up to 3 skills, 5 items. Null when nothing has been learned yet. */
export function planReview(memory: LearnerMemory, now: Date, seed = Date.now()): LessonPlan | null {
  const rnd = mulberry32(seed);
  const items: ExerciseItem[] = [];
  for (const id of reviewCandidates(memory, now)) {
    if (items.length >= 5) break;
    for (let k = 0; k < 2 && items.length < 5; k++) {
      const it = generateItem(getSkill(id), memory.profile.locale, rnd, items.length);
      if (it) items.push(it);
    }
  }
  if (items.length === 0) return null;
  return {
    id: `review-${seed}`,
    title: 'Warm-up',
    subject: getSkill(items[0]!.skillId).subject,
    locale: memory.profile.locale,
    skillIds: [...new Set(items.map((i) => i.skillId))],
    intro: [
      { type: 'clear_scene' },
      { type: 'say', pose: 'talk', text: tr(memory.profile.locale, { en: 'Warm-up time! Let’s wake up what you already know.', fr: 'L’échauffement ! On réveille ce que tu sais déjà.', es: '¡A calentar! Despertemos lo que ya sabes.', pt: 'Aquecimento! Vamos acordar o que você já sabe.' }) },
    ],
    items: shuffle(items, rnd),
  };
}

/** Practice one chosen skill (from the journey). Only skills that are unlocked or already seen. */
export function planForSkill(memory: LearnerMemory, skillId: string, seed = Date.now()): LessonPlan | null {
  const skill = SKILLS.find((s) => s.id === skillId);
  if (!skill || (!memory.skills[skillId] && !isUnlocked(memory, skill))) return null;
  const rnd = mulberry32(seed);
  const items: ExerciseItem[] = [];
  for (let i = 0; i < 4; i++) {
    const it = generateItem(skill, memory.profile.locale, rnd, i);
    if (it) items.push(it);
  }
  if (!items.length) return null;
  return {
    id: `practice-${skill.id}-${seed}`,
    title: skill.title,
    subject: skill.subject,
    locale: memory.profile.locale,
    skillIds: [skill.id],
    intro: [{ type: 'clear_scene' }, { type: 'say', pose: 'talk', text: tr(memory.profile.locale, { en: 'You picked this one. Let’s go!', fr: 'Tu as choisi celle-ci. C’est parti !', es: 'Elegiste esta. ¡Vamos!', pt: 'Você escolheu esta. Vamos lá!' }) }],
    items,
  };
}

/**
 * Lesson length adapted from recorded behaviour, not from a guess: when the
 * child stopped two of their last four lessons early, the next lessons are
 * shorter (3 questions) until they finish two in a row again. Shorter is
 * never used as a punishment and never shown as one.
 */
export function lessonLength(memory: LearnerMemory, now: Date): { max: number; reason: 'usual' | 'shorter-after-stops' } {
  const recent = memory.episodes
    .filter((e) => e.observations.length > 0 && now.getTime() - Date.parse(e.startedAt) < 14 * 86_400_000)
    .slice(-4);
  const lastTwoDone = recent.length >= 2 && recent.slice(-2).every((e) => e.completed);
  const stops = recent.filter((e) => !e.completed).length;
  return stops >= 2 && !lastTwoDone ? { max: 3, reason: 'shorter-after-stops' } : { max: 5, reason: 'usual' };
}

/** Trims a generated plan to the adapted length, keeping the focus items first. */
export function fitPlan(plan: LessonPlan, memory: LearnerMemory, now: Date): LessonPlan {
  const { max } = lessonLength(memory, now);
  if (plan.items.length <= max) return plan;
  const focus = plan.items[0]?.skillId;
  const items = [...plan.items.filter((i) => i.skillId === focus), ...plan.items.filter((i) => i.skillId !== focus)].slice(0, max);
  return { ...plan, items, skillIds: [...new Set(items.map((i) => i.skillId))] };
}
