import { Redirect, router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { dailyPlan, daysAway, garden } from '@/core/daily/ritual';
import { addTenMinutes, dailyTime } from '@/core/parent/time';
import { leonReact } from '@/core/personality/states';
import { buildRecall } from '@/core/personality/voice';
import { tr } from '@/core/types';
import { speak } from '@/services/voice';
import { t } from '@/state/i18n';
import { useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import type { Pose } from '@/ui/avatar/parts';
import { Badge, Bubble, Button, Screen, Squish } from '@/ui/components';
import { ParentGate } from '@/ui/ParentGate';
import { Picture } from '@/ui/illustrations';
import { NavBar } from '@/ui/NavBar';
import { Scenery } from '@/ui/Scenery';
import { GardenRow, openStep, stepLabel, StepIcon, TodayPath } from '@/ui/TodayPath';
import { ClassCard } from '@/ui/ClassCard';
import { SpriteIcon } from '@/ui/world/sprites';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

function LockIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Rect x={4} y={10} width={14} height={10} rx={3} fill={colors.ink} />
      <Path d="M7 10V7a4 4 0 0 1 8 0v3" stroke={colors.ink} strokeWidth={2.4} fill="none" />
    </Svg>
  );
}

export default function Home() {
  const { learner, household, memoryError, saveHousehold } = useLeon();
  const [gate, setGate] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [pose, setPose] = useState<Pose>('idle');
  const { height } = useWindowDimensions();
  const ai = household.settings.mode === 'connected' && !!household.settings.serverUrl;
  const recall = useMemo(() => (learner ? buildRecall(learner, new Date(), { ai }) : null), [learner, ai]);
  const today = useMemo(() => (learner ? dailyPlan(learner, new Date()) : null), [learner]);
  const g = useMemo(() => (learner ? garden(learner, new Date(), household.settings.weeklyAim ?? 3) : null), [learner, household.settings.weeklyAim]);
  const away = useMemo(() => (learner ? daysAway(learner, new Date()) : null), [learner]);
  const [poke, setPoke] = useState<{ n: number; line?: string }>({ n: 0 });

  if (!learner || !household.consent) return <Redirect href="/welcome" />;
  // First lesson done during onboarding: hand back to the grown-up (D-050).
  if (household.onboarding && !household.onboarding.completedAt && learner.episodes.length) return <Redirect href="/first-steps" />;
  const locale = learner.profile.locale;
  const rest = dailyTime(learner, household.settings, new Date()).restNow;
  const hour = new Date().getHours();
  const night = hour >= 20 || hour < 6;

  // What Leon says first: a warm welcome back after a break (never "you missed"), a celebration
  // when today's path is done, otherwise the memory-based recall of the last lesson.
  const name = learner.profile.displayName;
  const opening =
    today?.complete ? leonReact({ type: 'day-complete' }, locale).line!
    : away !== null && away >= 3 ? `${leonReact({ type: 'welcome-back', days: away, name }, locale).line!} ${today?.next ? leonReact({ type: 'next-step', step: today.next.kind }, locale).line! : ''}`.trim()
    : recall?.text ?? '';
  const bubble = poke.line ?? opening;

  const talk = async () => {
    // First tap: Leon says the opening line. Further taps: a small surprise (a fact or a joke), never repeated twice in a row.
    let line = opening;
    let p: Pose = 'talk';
    if (speaking) return;
    if (poke.n > 0) {
      const r = leonReact({ type: 'poke' }, locale, poke.n + Math.floor(Date.now() / 1000), poke.line);
      line = r.line!;
      p = r.pose;
    }
    setPoke({ n: poke.n + 1, line: poke.n > 0 ? line : undefined });
    setPose(p);
    setSpeaking(true);
    await speak(line, { locale, voice: learner.identity.voice });
    setSpeaking(false);
    setPose('encourage');
  };
  const next = today?.next;

  return (
    <Screen tint={colors.skyHigh}>
      <Scenery night={night} reduceMotion={household.settings.reduceMotion} />
      <View style={styles.top}>
        <View>
          <Text style={[styles.hello, night && { color: '#FFFFFF' }]}>{learner.profile.displayName}</Text>
          <Badge text={household.settings.mode === 'demo' ? t(locale, 'demoBadge') : t(locale, 'connectedBadge')} />
        </View>
        <Squish onPress={() => router.push('/parent')} label={t(locale, 'parents')} style={styles.lock} testID="open-parents">
          <LockIcon />
        </Squish>
      </View>
      {memoryError && <Badge text={tr(locale, { en: 'Saving is paused for a moment. Lessons still work; progress will be saved again soon.', fr: 'L’enregistrement est en pause. Les leçons marchent ; les progrès seront enregistrés bientôt.', es: 'El guardado está en pausa. Las lecciones funcionan; el progreso se guardará pronto.', pt: 'O salvamento está em pausa. As lições funcionam; o progresso será salvo em breve.' })} tone="warn" />}

      <View style={styles.stage}>
        <Squish onPress={talk} label={`Talk to ${learner.identity.name}`} testID="teacher">
          <Teacher identity={learner.identity} pose={today?.complete && pose === 'idle' ? 'celebrate' : pose} speaking={speaking} size={height < 760 ? 120 : 160} reduceMotion={household.settings.reduceMotion} />
        </Squish>
        <View style={styles.bubbleCol}>{!!bubble && <Bubble text={bubble} testID="recall" compact={bubble.length > 90} />}</View>
      </View>

      {gate && (
        <View style={styles.gate}>
          <ParentGate
            locale={locale}
            onCancel={() => setGate(false)}
            onPass={() => {
              setGate(false);
              void saveHousehold({ ...household, settings: { ...household.settings, extraToday: addTenMinutes(household.settings, new Date()) } });
            }}
          />
        </View>
      )}
      {rest && !gate ? (
        <View style={styles.rest} testID="rest-card">
          <Text style={styles.restTitle}>{t(locale, 'restTitle')}</Text>
          <Text style={styles.restText}>{t(locale, 'restText')}</Text>
          <Button title={t(locale, 'restMore')} kind="quiet" onPress={() => setGate(true)} testID="rest-more" />
        </View>
      ) : !gate && (
      <View style={styles.today} testID="today">
        <View style={styles.todayHead}>
          <Text style={styles.todayTitle}>{tr(locale, { en: `Today with ${learner.identity.name}`, fr: `Aujourd’hui avec ${learner.identity.name}`, es: `Hoy con ${learner.identity.name}`, pt: `Hoje com ${learner.identity.name}` })}</Text>
          {g && <GardenRow g={g} locale={locale} />}
        </View>
        {today && <TodayPath steps={today.steps} next={next} locale={locale} size={height < 700 ? 's' : 'm'} />}
        <ClassCard />
        {next ? (
          <Squish onPress={() => openStep(next)} label={`${today!.steps.some((x) => x.done) ? tr(locale, { en: 'Continue', fr: 'Continuer', es: 'Seguir', pt: 'Continuar' }) : tr(locale, { en: 'Start', fr: 'C’est parti', es: 'Empezar', pt: 'Começar' })} · ${stepLabel(next.kind, locale)}`} testID="today-start" style={styles.go}>
            <StepIcon kind={next.kind} size={34} />
            <Text style={styles.goText}>
              {today!.steps.some((x) => x.done) ? tr(locale, { en: 'Continue', fr: 'Continuer', es: 'Seguir', pt: 'Continuar' }) : tr(locale, { en: 'Start', fr: 'C’est parti', es: 'Empezar', pt: 'Começar' })}
              {' · '}
              {stepLabel(next.kind, locale)}
            </Text>
          </Squish>
        ) : (
          <>
            <Text style={styles.allDone} testID="today-complete">{tr(locale, { en: 'All done for today. Want to play more?', fr: 'Tout est fini pour aujourd’hui. Encore un peu ?', es: 'Todo listo por hoy. ¿Quieres jugar más?', pt: 'Tudo pronto por hoje. Quer brincar mais?' })}</Text>
            <Squish onPress={() => router.push('/adventure')} label={tr(locale, { en: 'Continue my adventure', fr: 'Continuer mon aventure', es: 'Seguir mi aventura', pt: 'Continuar minha aventura' })} testID="adventure-continue" style={styles.go}>
              <SpriteIcon sprite="basket" full={3} size={36} />
              <Text style={styles.goText}>{tr(locale, { en: 'Continue my adventure', fr: 'Continuer mon aventure', es: 'Seguir mi aventura', pt: 'Continuar minha aventura' })}</Text>
            </Squish>
          </>
        )}
        <View style={styles.actions}>
          <Squish onPress={() => router.push('/adventure')} label={tr(locale, { en: 'My adventure', fr: 'Mon aventure', es: 'Mi aventura', pt: 'Minha aventura' })} testID="open-adventure" style={[styles.small, { backgroundColor: '#FFF3D6' }]}>
            <SpriteIcon sprite="trophy" size={34} />
            <Text style={styles.smallText}>{tr(locale, { en: 'My adventure', fr: 'Mon aventure', es: 'Mi aventura', pt: 'Minha aventura' })}</Text>
          </Squish>
          <Squish onPress={() => router.push('/world3d')} label={tr(locale, { en: 'My world', fr: 'Mon monde', es: 'Mi mundo', pt: 'Meu mundo' })} testID="open-world" style={[styles.small, { backgroundColor: '#E2F5E7' }]}>
            <SpriteIcon sprite="apple-tree" size={34} />
            <Text style={styles.smallText}>{tr(locale, { en: 'My world', fr: 'Mon monde', es: 'Mi mundo', pt: 'Meu mundo' })}</Text>
          </Squish>
          <Squish onPress={() => router.push({ pathname: '/world3d', params: { sheet: 'idea' } })} label={tr(locale, { en: 'I have an idea!', fr: 'J’ai une idée !', es: '¡Tengo una idea!', pt: 'Tenho uma ideia!' })} testID="open-idea" style={[styles.small, { backgroundColor: '#F1EAFE' }]}>
            <SpriteIcon sprite="star" size={34} />
            <Text style={styles.smallText}>{tr(locale, { en: 'I have an idea!', fr: 'J’ai une idée !', es: '¡Tengo una idea!', pt: 'Tenho uma ideia!' })}</Text>
          </Squish>
        </View>
        <View style={styles.actions}>
          <Squish onPress={() => router.push({ pathname: '/lesson', params: { plan: 'reading' } })} label={t(locale, 'letsRead')} testID="start-reading" style={[styles.small, { backgroundColor: '#FFF3D6' }]}>
            <Picture id="apple" size={32} />
            <Text style={styles.smallText}>{t(locale, 'letsRead')}</Text>
          </Squish>
          <Squish onPress={() => router.push({ pathname: '/lesson', params: { plan: 'math' } })} label={t(locale, 'letsCount')} testID="start-math" style={[styles.small, { backgroundColor: colors.paperShade }]}>
            <Picture id="block" size={32} />
            <Text style={styles.smallText}>{t(locale, 'letsCount')}</Text>
          </Squish>
          <Squish onPress={() => router.push('/world')} label={tr(locale, { en: 'My island', fr: 'Mon île', es: 'Mi isla', pt: 'Minha ilha' })} testID="open-island" style={[styles.small, { backgroundColor: '#E2F5E7' }]}>
            <SpriteIcon sprite="boat" size={32} />
            <Text style={styles.smallText}>{tr(locale, { en: 'My island', fr: 'Mon île', es: 'Mi isla', pt: 'Minha ilha' })}</Text>
          </Squish>
        </View>
      </View>
      )}
      <NavBar locale={locale} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: space.l },
  hello: { fontFamily: fonts.displayBold, fontSize: 30, color: colors.ink, marginBottom: 4 },
  lock: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  stage: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: space.m, gap: space.xs },
  bubbleCol: { flex: 1, alignSelf: 'center' },
  today: { marginHorizontal: space.m, marginTop: space.s, padding: space.m, borderRadius: radius.l, backgroundColor: colors.paper, gap: space.s, ...shadow.card },
  todayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.xs },
  todayTitle: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.ink },
  go: { minHeight: 64, borderRadius: radius.l, backgroundColor: colors.marigold, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s, borderBottomWidth: 5, borderBottomColor: colors.marigoldDeep },
  goText: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  allDone: { fontFamily: fonts.display, fontSize: 18, color: colors.ink, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: space.s },
  small: { flex: 1, minHeight: 56, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, paddingHorizontal: 8 },
  smallText: { fontFamily: fonts.display, fontSize: 16, color: colors.ink, flexShrink: 1 },
  rest: { marginHorizontal: space.l, marginTop: space.m, padding: space.l, borderRadius: radius.l, backgroundColor: colors.paper, gap: space.s, alignItems: 'center', ...shadow.card },
  restTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink, textAlign: 'center' },
  restText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.inkSoft, textAlign: 'center' },
  gate: { marginHorizontal: space.l, marginTop: space.m },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
