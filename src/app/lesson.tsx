import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { LessonSession } from '@/core/agent/session';
import { stickerFor } from '@/core/rewards/stickers';
import { fitPlan, planForSkill, planReview, planSession } from '@/core/curriculum/engine';
import { newMedals } from '@/core/progress/journey';
import type { ActivityKind } from '@/core/analytics/events';
import { dailyPlan } from '@/core/daily/ritual';
import { canDo, lessonSummary } from '@/core/progress/cando';
import { tr } from '@/core/types';
import { GOLDEN_MATH, GOLDEN_READING, PLACEMENT, PLACEMENT_FR } from '@/core/lessons/golden';
import type { LessonPlan } from '@/core/agent/lesson-types';
import { listenOnce, speechInputAvailable } from '@/services/voice';
import { cloudSpeechOn, useCloudRead } from '@/services/cloudSpeech';
import { t } from '@/state/i18n';
import { store, useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import { Board } from '@/ui/canvas/Board';
import { useLessonRunner } from '@/ui/canvas/useLessonRunner';
import { Badge, Bubble, Button, ChoiceCard, Screen, Squish } from '@/ui/components';
import { SpeakerIcon } from '@/ui/icons';
import { ILLUSTRATED } from '@/ui/illustrations';
import { goHome } from '@/ui/navigation';
import { Rise, SparkleBurst } from '@/ui/motion';
import { StickerGift } from '@/ui/stickers';
import { Medal } from '@/ui/Medal';
import { openStep, stepLabel, TodayPath } from '@/ui/TodayPath';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

function pickPlan(kind: string, memory: NonNullable<ReturnType<typeof useLeon>['learner']>, skill?: string): LessonPlan {
  const plan = basePlan(kind, memory, skill);
  // Practice adapts its length to recent early stops; placement and golden lessons stay as designed.
  return plan.id.startsWith('practice-') || plan.id.startsWith('review-') ? fitPlan(plan, memory, new Date()) : plan;
}

function basePlan(kind: string, memory: NonNullable<ReturnType<typeof useLeon>['learner']>, skill?: string): LessonPlan {
  const locale = memory.profile.locale;
  switch (kind) {
    case 'review':
      // The warm-up: retrieval practice of due / fragile skills; a newcomer has none, so it falls back to reading.
      return planReview(memory, new Date()) ?? planSession(memory, 'reading');
    case 'skill':
      return (skill && planForSkill(memory, skill)) || planSession(memory, 'reading');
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

const KIND: Record<string, ActivityKind> = { review: 'warmup', math: 'numbers', reading: 'reading', skill: 'practice', placement: 'placement', 'golden-reading': 'reading', 'golden-math': 'numbers' };

/** Answer banner: green for right (with a run count), warm for "let's look again". Never red. */
function FeedbackBanner({ f, locale }: { f: NonNullable<ReturnType<typeof useLessonRunner>['state']['feedback']>; locale: string }) {
  const L = locale as Parameters<typeof tr>[0];
  if (f.outcome === 'uncertain') return null;
  const right = f.outcome === 'correct';
  const text = right
    ? f.streak >= 3
      ? tr(L, { en: `${f.streak} in a row!`, fr: `${f.streak} d’affilée !`, es: `¡${f.streak} seguidas!`, pt: `${f.streak} seguidas!` })
      : tr(L, { en: 'Yes!', fr: 'Oui !', es: '¡Sí!', pt: 'Isso!' })
    : f.finalMiss
      ? tr(L, { en: 'We’ll meet this one again.', fr: 'On le reverra.', es: 'Lo veremos otra vez.', pt: 'Vamos ver de novo.' })
      : tr(L, { en: 'Let’s look again', fr: 'On regarde encore', es: 'Miremos otra vez', pt: 'Vamos olhar de novo' });
  return (
    <View style={[styles.banner, { backgroundColor: right ? '#DDF5E3' : '#FFF0D6', borderColor: right ? colors.success : colors.marigoldDeep }]} testID={right ? 'feedback-right' : 'feedback-again'} accessibilityLiveRegion="polite">
      <Svg width={26} height={26} viewBox="0 0 26 26">
        <Circle cx={13} cy={13} r={13} fill={right ? colors.success : colors.marigoldDeep} />
        {right ? <Path d="m7 13.5 4 4 8-9" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : <Path d="M9 10.5a4 4 0 1 1 5 3.9V16M14 20v.5" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" fill="none" />}
      </Svg>
      <Text style={[styles.bannerText, { color: right ? colors.success : '#9A5A00' }]}>{text}</Text>
    </View>
  );
}

function SparkIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Path d="M11 1.5 13.3 8.7 20.5 11l-7.2 2.3L11 20.5l-2.3-7.2L1.5 11l7.2-2.3z" fill={colors.marigold} />
    </Svg>
  );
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
  const params = useLocalSearchParams<{ plan?: string; then?: string; skill?: string; step?: string }>();
  const { learner, household, provider, saveLearner, track } = useLeon();
  const cloudOn = cloudSpeechOn(household);
  const cloudRead = useCloudRead(cloudOn ? household.settings.serverUrl : undefined);
  const { width } = useWindowDimensions();
  const locale = learner?.profile.locale ?? 'en-US';
  const reduceMotion = household.settings.reduceMotion;

  // One session per mount; it owns the episode in memory.
  const session = useMemo(() => {
    if (!learner) return null;
    const plan = pickPlan(params.plan ?? 'reading', learner, params.skill);
    const speechAvailable = !!household.consent?.voiceProcessing && speechInputAvailable();
    return new LessonSession({ plan, memory: learner, store, provider, speechAvailable, persist: saveLearner });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [learner?.profile.id, params.plan, params.skill]);
  // The memory as it was before this lesson, for the "what you can do now" summary.
  const before = useMemo(() => learner, [session]); // eslint-disable-line react-hooks/exhaustive-deps
  const kind: ActivityKind = KIND[params.plan ?? 'reading'] ?? 'reading';

  const { state, answer, replayPrompt } = useLessonRunner(session, { locale, voice: learner?.identity.voice ?? 'warm', reduceMotion });
  // The highlighted choice belongs to one exercise/turn: keyed so it resets without an effect.
  const turnKey = state.exercise;
  const [pick, setPick] = useState<{ turn: unknown; awaiting: unknown; id: string } | null>(null);
  const picked = pick && pick.turn === turnKey && pick.awaiting === state.awaiting ? pick.id : null;
  const setPicked = (id: string) => setPick({ turn: turnKey, awaiting: state.awaiting, id });
  const [listening, setListening] = useState(false);
  const cancelListen = useRef<() => void>(() => {});

  useEffect(() => {
    if (!session) return;
    track({ e: 'activity_start', k: kind, x: dailyPlan(session.memory, new Date()).complete });
    return () => {
      cancelListen.current();
      if (!session.isFinished) {
        void session.abort();
        track({ e: 'activity_abandon', k: kind });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  // Once, when the lesson ends: log it, and note when this lesson completed the day's ritual.
  const logged = useRef(false);
  useEffect(() => {
    if (!state.done || !session?.isFinished || logged.current || !before) return;
    logged.current = true;
    track({ e: 'activity_done', k: kind });
    if (!dailyPlan(before, new Date()).complete && dailyPlan(session.memory, new Date()).complete) track({ e: 'daily_complete' });
  }, [state.done, session, before, kind, track]);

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
    if (cloudOn && ex?.speech) {
      const res = await cloudRead(locale, ex.speech.word, 3500);
      setListening(false);
      if (res.kind === 'scored') return void answer({ kind: 'speech-scored', words: res.words, confidence: res.confidence });
      if (res.kind === 'denied') return void answer({ kind: 'speech-unavailable' });
      // Gateway or network down: fall through to the on-device recogniser.
      setListening(true);
    }
    const h = listenOnce(locale, 7000, ex?.speech ? [ex.speech.word] : []);
    cancelListen.current = h.cancel;
    const res = await h.promise;
    setListening(false);
    if (res.kind === 'heard') void answer({ kind: 'speech', hypotheses: res.hypotheses });
    else if (res.kind === 'silence') void answer({ kind: 'speech', hypotheses: [] });
    else void answer({ kind: 'speech-unavailable' });
  };

  const finishedNow = state.done && session.isFinished;
  const summary = finishedNow && before ? lessonSummary(before, session.memory, session.episodeId) : null;
  const today = finishedNow ? dailyPlan(session.memory, new Date()) : null;
  const medals = finishedNow && before ? newMedals(before, session.memory) : [];
  const dayJustDone = !!today?.complete && !!before && !dailyPlan(before, new Date()).complete;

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
        <View style={styles.dots} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: state.progress.total, now: state.progress.index + 1 }} accessibilityLabel={`step ${state.progress.index + 1} of ${state.progress.total}`}>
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

      {summary && params.plan !== 'placement' ? (
        <View style={styles.summaryWrap} testID="lesson-recap">
          <Rise style={styles.summary}>

                {summary.newlyMastered.map((id) => (
                  <Text key={id} style={styles.canDo} testID="can-do">{canDo(id, locale)}</Text>
                ))}
                <View style={styles.statsRow}>
                  <Text style={styles.stat} testID="first-try">{tr(locale, { en: `${summary.firstTry} of ${summary.answered} on your own`, fr: `${summary.firstTry} sur ${summary.answered} tout seul`, es: `${summary.firstTry} de ${summary.answered} tú solo`, pt: `${summary.firstTry} de ${summary.answered} sozinho` })}</Text>
                  <View style={styles.spark}><SparkIcon /><Text style={styles.stat}>+{summary.sparks}</Text></View>
                </View>
                {today && <TodayPath steps={today.steps} next={today.next} locale={locale} />}
                {medals.map((md) => (
                  <View key={`${md.subject}-${md.chapter}`} style={styles.medalRow} testID="chapter-medal">
                    <Medal />
                    <Text style={styles.canDo}>{tr(locale, { en: `Chapter ${md.chapter + 1} finished! A medal for your collection.`, fr: `Chapitre ${md.chapter + 1} terminé ! Une médaille pour ta collection.`, es: `¡Capítulo ${md.chapter + 1} terminado! Una medalla para tu colección.`, pt: `Capítulo ${md.chapter + 1} concluído! Uma medalha para a sua coleção.` })}</Text>
                  </View>
                ))}
                {(dayJustDone || medals.length > 0) && !reduceMotion && <SparkleBurst trigger={1} radius={140} />}
                {dayJustDone && <Text style={styles.canDo} testID="day-complete">{tr(locale, { en: 'Today’s path is done. A new flower in your garden!', fr: 'Le chemin du jour est fini. Une fleur de plus dans ton jardin !', es: 'Terminaste el camino de hoy. ¡Una flor nueva en tu jardín!', pt: 'O caminho de hoje acabou. Uma flor nova no seu jardim!' })}</Text>}
              </Rise>
        </View>
      ) : (
        <View style={styles.boardWrap}>
          <Board scene={state.scene} reduceMotion={reduceMotion} />
        </View>
      )}

      <View style={styles.answers} testID={canAnswer ? 'answers-ready' : 'answers'}>
        {!state.done && state.feedback && (
          <Rise key={`${state.progress.index}-${state.feedback.outcome}-${state.feedback.streak}`} distance={8}>
            <FeedbackBanner f={state.feedback} locale={locale} />
          </Rise>
        )}
        {state.error && <Badge text={t(locale, 'lessonError')} tone="warn" />}
        {state.done ? (
          <View style={{ alignItems: 'center', gap: space.s }} testID="lesson-summary">
            {session.isFinished && !summary?.newlyMastered.length && stickerFor(session.episodeId, ILLUSTRATED) && <StickerGift id={stickerFor(session.episodeId, ILLUSTRATED)!} line={t(locale, 'stickerGift')} />}
            {params.plan !== 'placement' && today?.next && !today.complete ? (
              <View style={styles.statsRow}>
                <Button title={tr(locale, { en: 'Later', fr: 'Plus tard', es: 'Luego', pt: 'Depois' })} kind="quiet" onPress={goHome} testID="lesson-done" />
                <Button title={tr(locale, { en: `Next: ${stepLabel(today.next.kind, locale)}`, fr: `Ensuite : ${stepLabel(today.next.kind, locale)}`, es: `Sigue: ${stepLabel(today.next.kind, locale)}`, pt: `Próximo: ${stepLabel(today.next.kind, locale)}` })} onPress={() => openStep(today.next!, 'replace')} testID="lesson-next" />
              </View>
            ) : (
              <Button title={params.plan === 'placement' ? t(locale, 'continue') : t(locale, 'sessionDone')} onPress={next} testID="lesson-done" />
            )}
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
  banner: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: space.s, paddingHorizontal: space.l, paddingVertical: space.s, borderRadius: radius.pill, borderWidth: 2 },
  bannerText: { fontFamily: fonts.displayBold, fontSize: 20 },
  summaryWrap: { flex: 1, marginHorizontal: space.m, marginTop: space.xs, justifyContent: 'center' },
  summary: { alignItems: 'center', gap: space.m, backgroundColor: colors.paper, borderRadius: radius.l, padding: space.l, ...shadow.card },
  canDo: { fontFamily: fonts.display, fontSize: 19, color: colors.ink, textAlign: 'center' },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: space.m, justifyContent: 'center', flexWrap: 'wrap' },
  stat: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.inkSoft },
  medalRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexShrink: 1 },
  spark: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  mode: { fontFamily: fonts.body, fontSize: 12, color: colors.inkSoft, textAlign: 'center', paddingBottom: 4 },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
