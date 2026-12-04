import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import type { ExerciseItem } from '@/core/agent/lesson-types';
import type { LearnerResponse, LessonSession, Turn } from '@/core/agent/session';
import { validateModelActions, type CanvasAction } from '@/core/canvas/actions';
import { spokenText, shownText } from '@/core/agent/prompt-text';
import { graphemesFor } from '@/core/curriculum/content';
import type { Locale } from '@/core/types';
import { playSfx } from '@/services/sound';
import { speak, stopSpeaking } from '@/services/voice';
import type { Pose } from '../avatar/parts';
import { EMPTY_SCENE, reduceScene, type Scene } from './scene';

/**
 * Executes canvas actions in order, synchronising speech with animation:
 * a `say` blocks the queue until the voice finishes; `blend_phonemes` speaks
 * each sound while the tiles slide together; `wait_for_user_action` hands
 * control to the learner. Every batch is re-validated before execution, and
 * a cancel token stops everything when the learner leaves.
 */

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface RunnerState {
  scene: Scene;
  pose: Pose;
  speaking: boolean;
  subtitle: string;
  exercise: ExerciseItem | null;
  awaiting: boolean;
  done: boolean;
  progress: { index: number; total: number };
  error: string | null;
  /** The last answer's outcome, shown as a banner until the next question waits. */
  feedback: Turn['feedback'] | null;
}

function feel(f: Turn['feedback']) {
  if (!f || Platform.OS === 'web') return;
  const kind = f.outcome === 'correct' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning;
  // Misses get only a soft tap, never an error buzz.
  if (f.outcome === 'correct') void Haptics.notificationAsync(kind).catch(() => {});
  else void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
}

export function useLessonRunner(session: LessonSession | null, opts: { locale: Locale; voice: string; reduceMotion: boolean }) {
  const [state, setState] = useState<RunnerState>({
    scene: EMPTY_SCENE,
    pose: 'idle',
    speaking: false,
    subtitle: '',
    exercise: null,
    awaiting: false,
    done: false,
    progress: { index: 0, total: session?.plan.items.length ?? 0 },
    error: null,
    feedback: null,
  });
  const cancelled = useRef(false);
  const sceneRef = useRef<Scene>(EMPTY_SCENE);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const setScene = (s: Scene) => {
    sceneRef.current = s;
    setState((st) => ({ ...st, scene: s }));
  };

  const run = useCallback(async (turn: Turn) => {
    const knownIds = sceneRef.current.elements.map((e) => e.id).concat(['exercise']);
    const check = validateModelActions({ v: '1', actions: turn.actions.length ? turn.actions : [{ type: 'clear_scene' }] }, { source: 'app', knownIds });
    const actions: CanvasAction[] = check.ok;
    if (check.rejected.length) console.warn('[LEON canvas] rejected actions', check.rejected);
    setState((st) => ({ ...st, awaiting: false, progress: turn.progress, feedback: turn.feedback ?? null }));
    feel(turn.feedback);
    const gmap = graphemesFor(optsRef.current.locale);
    const quick = optsRef.current.reduceMotion ? 0.5 : 1;

    for (const a of actions) {
      if (cancelled.current) return;
      switch (a.type) {
        case 'say': {
          // Correct → a bright chime; a first miss → two soft notes (never a buzzer).
          if (a.pose === 'celebrate') playSfx('chime');
          else if (a.pose === 'oops') playSfx('tryAgain');
          setState((st) => ({ ...st, subtitle: shownText(a.text), pose: (a.pose as Pose) ?? 'talk', speaking: true }));
          await speak(spokenText(a.text), { locale: optsRef.current.locale, voice: optsRef.current.voice });
          if (cancelled.current) return;
          setState((st) => ({ ...st, speaking: false }));
          await sleep(220);
          break;
        }
        case 'set_teacher_pose':
          setState((st) => ({ ...st, pose: a.pose as Pose }));
          if (a.pose === 'celebrate') {
            playSfx('chime');
            await sleep(500 * quick);
          }
          break;
        case 'blend_phonemes': {
          const word = sceneRef.current.elements.find((e) => e.id === a.wordId);
          if (word?.kind === 'word') {
            for (let i = 0; i < word.graphemes.length; i++) {
              if (cancelled.current) return;
              setScene(reduceScene(sceneRef.current, { type: 'highlight_grapheme', wordId: a.wordId, index: i }));
              const g = word.graphemes[i]!;
              setState((st) => ({ ...st, speaking: true, pose: 'point' }));
              await speak(gmap[g.toLowerCase()]?.say ?? g, { locale: optsRef.current.locale, voice: optsRef.current.voice });
              setState((st) => ({ ...st, speaking: false }));
              await sleep((a.speed === 'slow' ? 250 : 80) * quick);
            }
          }
          setScene(reduceScene(sceneRef.current, a));
          await sleep(900 * quick);
          break;
        }
        case 'highlight_grapheme': {
          setScene(reduceScene(sceneRef.current, a));
          const word = sceneRef.current.elements.find((e) => e.id === a.wordId);
          const g = word?.kind === 'word' ? word.graphemes[a.index] : undefined;
          if (g) {
            setState((st) => ({ ...st, speaking: true }));
            await speak(gmap[g.toLowerCase()]?.say ?? g, { locale: optsRef.current.locale, voice: optsRef.current.voice });
            setState((st) => ({ ...st, speaking: false }));
          }
          await sleep(300 * quick);
          break;
        }
        case 'show_number_line': {
          setScene(reduceScene(sceneRef.current, a));
          await sleep(700 * quick);
          for (let i = 1; i <= (a.hops ?? 0); i++) {
            if (cancelled.current) return;
            setScene({
              ...sceneRef.current,
              elements: sceneRef.current.elements.map((e) => (e.id === a.id && e.kind === 'number-line' ? { ...e, progress: i } : e)),
            });
            await sleep(750 * quick);
          }
          break;
        }
        case 'animate_objects': {
          setScene(reduceScene(sceneRef.current, a));
          const el = sceneRef.current.elements.find((e) => e.id === a.id);
          const n = el?.kind === 'objects' ? el.count : 1;
          if (a.animation === 'count') {
            // One soft tick per object, in time with the counting animation.
            for (let i = 0; i < n; i++) setTimeout(() => !cancelled.current && playSfx('count'), (300 + 520 * i) * quick);
          }
          await sleep((a.animation === 'count' ? 520 * n + 300 : 700) * quick);
          break;
        }
        case 'group_objects':
          setScene(reduceScene(sceneRef.current, a));
          await sleep(900 * quick);
          break;
        case 'show_objects':
          playSfx('pop');
          setScene(reduceScene(sceneRef.current, a));
          await sleep((350 + a.count * 90) * quick);
          break;
        case 'clear_scene':
          setScene(reduceScene(sceneRef.current, a));
          break;
        case 'show_letter':
        case 'show_word':
        case 'display_story':
          if (a.type === 'display_story') playSfx('page');
          setScene(reduceScene(sceneRef.current, a));
          await sleep(450 * quick);
          break;
        case 'wait_for_user_action':
          setState((st) => ({ ...st, awaiting: true, pose: 'listen', feedback: null }));
          break;
        default:
          break;
      }
    }
    if (turn.done && !cancelled.current) playSfx('fanfare');
    setState((st) => ({ ...st, exercise: turn.exercise, done: turn.done, awaiting: !turn.done && st.awaiting }));
  }, []);

  useEffect(() => {
    if (!session) return;
    cancelled.current = false;
    let mounted = true;
    session
      .start()
      .then((turn) => {
        if (!mounted) return;
        setState((st) => ({ ...st, exercise: turn.exercise }));
        return run(turn);
      })
      .catch((e: Error) => setState((st) => ({ ...st, error: e.message })));
    return () => {
      mounted = false;
      cancelled.current = true;
      stopSpeaking();
    };
  }, [session, run]);

  const answer = useCallback(
    async (response: LearnerResponse) => {
      if (!session) return;
      setState((st) => ({ ...st, awaiting: false, pose: 'think' }));
      try {
        const turn = await session.respond(response);
        setState((st) => ({ ...st, exercise: turn.exercise }));
        await run(turn);
      } catch (e) {
        setState((st) => ({ ...st, error: (e as Error).message, awaiting: true }));
      }
    },
    [session, run],
  );

  const replayPrompt = useCallback(async () => {
    const ex = state.exercise;
    if (!ex) return;
    setState((st) => ({ ...st, speaking: true, subtitle: shownText(ex.prompt), pose: 'talk' }));
    await speak(spokenText(ex.prompt), { locale: optsRef.current.locale, voice: optsRef.current.voice });
    setState((st) => ({ ...st, speaking: false, pose: 'listen' }));
  }, [state.exercise]);

  return { state, answer, replayPrompt };
}
