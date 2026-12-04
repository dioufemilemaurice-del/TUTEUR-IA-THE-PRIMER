import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { LessonSession } from '@/core/agent/session';
import { stickerFor } from '@/core/rewards/stickers';
import { planSession } from '@/core/curriculum/engine';
import { GOLDEN_MATH, GOLDEN_READING, PLACEMENT, PLACEMENT_FR } from '@/core/lessons/golden';
import type { LessonPlan } from '@/core/agent/lesson-types';
import { listenOnce, speechInputAvailable } from '@/services/voice';
import { t } from '@/state/i18n';
import { store, useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import { Board } from '@/ui/canvas/Board';
import { useLessonRunner } from '@/ui/canvas/useLessonRunner';
import { Badge, Bubble, Button, ChoiceCard, Screen, Squish } from '@/ui/components';
import { SpeakerIcon } from '@/ui/icons';
import { ILLUSTRATED } from '@/ui/illustrations';
import { goHome } from '@/ui/navigation';
import { StickerGift } from '@/ui/stickers';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

function pickPlan(kind: string, memory: NonNullable<ReturnType<typeof useLeon>['learner']>): LessonPlan {
  const locale = memory.profile.locale;
  switch (kind) {
    case 'placement':
      // Spanish and Portuguese start at the beginning of their programme (vowels), no placement yet.
      return locale === 'fr-FR' ? PLACEMENT_FR : locale === 'en-US' ? PLACEMENT : planSession(memory, 'reading');
    case 'golden-reading':
      return GOLDEN_READING;
    case 'golden-math':
      return GOLDEN_MATH;
    case 'math':
      return planSession(memory, 'math');
    default:
      return planSession(memory, 'reading');
  }
}

function CloseIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Path d="M5 5l12 12M17 5 5 17" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}
function MicIcon() {
  return (
    <Svg width={36} height={36} viewBox="0 0 36 36">
      <Rect x={12} y={4} width={12} height={20} rx={6} fill={colors.ink} />
      <Path d="M7 17c0 7 5 11 11 11s11-4 11-11M18 28v5" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

export default function LessonScreen() {
  const params = useLocalSearchParams<{ plan?: string; then?: string }>();
  const { learner, household, provider, saveLearner } = useLeon();
  const { width } = useWindowDimensions();
  const locale = learner?.profile.locale ?? 'en-US';
  const reduceMotion = household.settings.reduceMotion;

  // One session per mount; it owns the episode in memory.
  const session = useMemo(() => {
    if (!learner) return null;
    const plan = pickPlan(params.plan ?? 'reading', learner);
    const speechAvailable = !!household.consent?.voiceProcessing && speechInputAvailable();
    return new LessonSession({ plan, memory: learner, store, provider, speechAvailable, persist: saveLearner });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [learner?.profile.id, params.plan]);

  const { state, answer, replayPrompt } = useLessonRunner(session, { locale, voice: learner?.identity.voice ?? 'warm', reduceMotion });
  // The highlighted choice belongs to one exercise/turn: keyed so it resets without an effect.
  const turnKey = state.exercise;
  const [pick, setPick] = useState<{ turn: unknown; awaiting: unknown; id: string } | null>(null);
  const picked = pick && pick.turn === turnKey && pick.awaiting === state.awaiting ? pick.id : null;
  const setPicked = (id: string) => setPick({ turn: turnKey, awaiting: state.awaiting, id });
  const [listening, setListening] = useState(false);
  const cancelListen = useRef<() => void>(() => {});

  useEffect(() => () => {
    cancelListen.current();
    if (session && !session.isFinished) void session.abort();
  }, [session]);

  if (!learner || !session) {
    return (
      <Screen>
        <Text style={styles.empty}>No learner profile yet.</Text>
        <Button title="Set up" onPress={() => router.replace('/setup')} />
      </Screen>
    );
  }

  const ex = state.exercise;
  const canAnswer = state.awaiting && !!ex && !state.done;
  const compact = width < 520;

  const choose = (id: string) => {
    if (!canAnswer) return;
    setPicked(id);
    void answer({ kind: 'choice', choiceId: id });
  };

  const read = async () => {
    if (!canAnswer) return;
    setListening(true);
    const h = listenOnce(locale, 7000, ex?.speech ? [ex.speech.word] : []);
    cancelListen.current = h.cancel;
    const res = await h.promise;
    setListening(false);
    if (res.kind === 'heard') void answer({ kind: 'speech', hypotheses: res.hypotheses });
    else if (res.kind === 'silence') void answer({ kind: 'speech', hypotheses: [] });
    else void answer({ kind: 'speech-unavailable' });
  };

  const next = () => {
    if (params.plan === 'placement') router.replace({ pathname: '/lesson', params: { plan: params.then === 'math' ? 'math' : 'reading' } });
    else goHome();
  };

  const choices = ex?.choices ?? [];
  const textOnly = choices.every((c) => !c.picture);

  return (
    <Screen tint={colors.skyHigh}>
      <View style={styles.topBar}>
        <Squish onPress={goHome} label={t(locale, 'close')} style={styles.iconBtn} testID="lesson-close">
          <CloseIcon />
        </Squish>
        <View style={styles.dots} accessibilityLabel={`step ${state.progress.index + 1} of ${state.progress.total}`}>
          {Array.from({ length: state.progress.total }, (_, i) => (
            <View key={i} style={[styles.dot, i < state.progress.index && styles.dotDone, i === state.progress.index && !state.done && styles.dotNow]} />
          ))}
        </View>
        <Squish onPress={replayPrompt} label="Hear it again" style={styles.iconBtn} disabled={!canAnswer} testID="replay">
          <SpeakerIcon />
        </Squish>
      </View>

      <View style={[styles.stage, compact && { minHeight: 120 }]}>
        <Teacher identity={learner.identity} pose={state.pose} speaking={state.speaking} size={compact ? 108 : 150} reduceMotion={reduceMotion} />
        <View style={{ flex: 1 }}>
          <Bubble text={state.subtitle} testID="subtitle" />
        </View>
      </View>

      <View style={styles.boardWrap}>
        <Board scene={state.scene} reduceMotion={reduceMotion} />
      </View>

      <View style={styles.answers} testID={canAnswer ? 'answers-ready' : 'answers'}>
        {state.error && <Badge text={t(locale, 'lessonError')} tone="warn" />}
        {state.done ? (
          <View style={{ alignItems: 'center', gap: space.m }}>
            {session.isFinished && stickerFor(session.episodeId, ILLUSTRATED) && <StickerGift id={stickerFor(session.episodeId, ILLUSTRATED)!} line={t(locale, 'stickerGift')} />}
            <Button title={params.plan === 'placement' ? t(locale, 'continue') : t(locale, 'sessionDone')} onPress={next} testID="lesson-done" />
          </View>
        ) : ex && (ex.kind === 'choice' || ex.kind === 'count' || ex.kind === 'drag-join') ? (
          <View style={styles.choiceRow}>
            {choices.map((c) => (
              <ChoiceCard
                key={c.id}
                label={textOnly || ex.kind !== 'choice' ? c.label : undefined}
                picture={c.picture}
                size={compact ? 's' : 'm'}
                state={picked === c.id ? 'hint' : 'idle'}
                onPress={() => choose(c.id)}
                testID={`choice-${c.id}`}
              />
            ))}
          </View>
        ) : ex && ex.kind === 'say-word' && household.settings.grownUpListens ? (
          <View style={{ alignItems: 'center', gap: space.s }} testID="grown-up-judge">
            <Text style={styles.micLabel}>{t(locale, 'grownUpTitle')}</Text>
            <View style={styles.choiceRow}>
              <Button title={t(locale, 'grownUpYes')} onPress={() => canAnswer && answer({ kind: 'grown-up', readRight: true })} disabled={!canAnswer} testID="grown-up-yes" />
              <Button title={t(locale, 'grownUpNo')} kind="secondary" onPress={() => canAnswer && answer({ kind: 'grown-up', readRight: false })} disabled={!canAnswer} testID="grown-up-no" />
            </View>
          </View>
        ) : ex && ex.kind === 'say-word' ? (
          <View style={{ alignItems: 'center', gap: space.s }}>
            <Squish onPress={read} disabled={!canAnswer || listening} label={t(locale, 'tapToRead')} style={[styles.mic, listening && { backgroundColor: colors.coral }]} testID="mic">
              <MicIcon />
            </Squish>
            <Text style={styles.micLabel}>{listening ? t(locale, 'listening') : t(locale, 'tapToRead')}</Text>
            <Button title={t(locale, 'cantTalk')} kind="quiet" onPress={() => canAnswer && answer({ kind: 'speech-unavailable' })} testID="cant-talk" />
          </View>
        ) : null}
        {!state.done && !canAnswer && <View style={{ height: 4 }} />}
      </View>
      {household.settings.mode === 'demo' && <Text style={styles.mode}>{t(locale, 'demoBadge')}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { fontFamily: fonts.body, fontSize: 18, padding: space.xl, color: colors.ink },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.l, paddingTop: space.s },
  iconBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  dots: { flexDirection: 'row', gap: 6, flexShrink: 1, flexWrap: 'wrap', justifyContent: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#FFFFFF' },
  dotDone: { backgroundColor: colors.meadowDeep },
  dotNow: { backgroundColor: colors.marigold, width: 26 },
  stage: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: space.m, gap: space.s, minHeight: 150 },
  boardWrap: { flex: 1, marginHorizontal: space.m, marginTop: space.xs, ...shadow.card, borderRadius: radius.l },
  answers: { minHeight: 140, padding: space.m, justifyContent: 'center', gap: space.s },
  choiceRow: { flexDirection: 'row', justifyContent: 'center', gap: space.m, flexWrap: 'wrap' },
  mic: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.marigold, alignItems: 'center', justifyContent: 'center', ...shadow.card },
  micLabel: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  mode: { fontFamily: fonts.body, fontSize: 12, color: colors.inkSoft, textAlign: 'center', paddingBottom: 4 },
});
