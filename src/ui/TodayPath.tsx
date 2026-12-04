import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { DailyStep, Garden, StepKind } from '@/core/daily/ritual';
import { tr, type Locale } from '@/core/types';
import { colors, fonts, space } from './theme';

/** Child-facing names of the day's steps. */
export function stepLabel(kind: StepKind, locale: Locale): string {
  return tr(locale, {
    warmup: { en: 'Warm-up', fr: 'Échauffement', es: 'Calentamiento', pt: 'Aquecimento' },
    reading: { en: 'Reading', fr: 'Lecture', es: 'Lectura', pt: 'Leitura' },
    numbers: { en: 'Numbers', fr: 'Nombres', es: 'Números', pt: 'Números' },
    play: { en: 'Play', fr: 'Jeu', es: 'Juego', pt: 'Jogo' },
    story: { en: 'Story', fr: 'Histoire', es: 'Cuento', pt: 'História' },
  }[kind]);
}

/** Where a step of the day takes the child: straight into the activity, no menu in between. */
export function openStep(step: DailyStep, how: 'push' | 'replace' = 'push') {
  const go = how === 'push' ? router.push : router.replace;
  if (step.kind === 'story') go({ pathname: '/library', params: { story: step.storyId ?? '' } });
  else if (step.kind === 'play' && step.play?.kind === 'trace') go({ pathname: '/trace', params: { ch: step.play.id, daily: '1' } });
  else if (step.kind === 'play') go({ pathname: '/games', params: { game: step.play?.id ?? '', daily: '1' } });
  else go({ pathname: '/lesson', params: { plan: step.kind === 'warmup' ? 'review' : step.kind === 'numbers' ? 'math' : 'reading', step: step.kind } });
}

const STEP_COLOR: Record<StepKind, string> = { warmup: colors.coral, reading: colors.marigold, numbers: colors.consonant, play: '#8A63D2', story: colors.meadowDeep };

export function StepIcon({ kind, size = 30, color = '#FFFFFF' }: { kind: StepKind; size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 30 30">
      {kind === 'warmup' && (
        <>
          <Circle cx={15} cy={15} r={6} fill={color} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <Rect key={a} x={14} y={2} width={2.4} height={5} rx={1.2} fill={color} transform={`rotate(${a} 15 15)`} />
          ))}
        </>
      )}
      {kind === 'reading' && <Path d="M4 8c4-2 8-2 11 1 3-3 7-3 11-1v15c-4-2-8-2-11 1-3-3-7-3-11-1z M15 9v15" stroke={color} strokeWidth={2.4} strokeLinejoin="round" fill="none" />}
      {kind === 'numbers' && (
        <SvgText x={15} y={21} fontSize={15} fontWeight="bold" fill={color} textAnchor="middle">
          123
        </SvgText>
      )}
      {kind === 'play' && (
        <>
          <Circle cx={15} cy={15} r={10.5} stroke={color} strokeWidth={2.4} fill="none" />
          <Path d="M5 13c5 3 15 3 20 0M15 4.5c-3 5-3 16 0 21" stroke={color} strokeWidth={2.2} fill="none" />
        </>
      )}
      {kind === 'story' && (
        <>
          <Path d="M19 4a10 10 0 1 0 7 15A8 8 0 0 1 19 4z" fill={color} />
          <Circle cx={8} cy={8} r={1.4} fill={color} />
        </>
      )}
    </Svg>
  );
}

function Check() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Circle cx={8} cy={8} r={8} fill={colors.success} />
      <Path d="m4.4 8.3 2.4 2.4 4.8-5" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** The day's steps as a short path of round stops; the next one is bigger. */
export function TodayPath({ steps, locale, next, size = 'm' }: { steps: DailyStep[]; locale: Locale; next?: DailyStep | null; size?: 's' | 'm' }) {
  const d = size === 's' ? 40 : 52;
  return (
    <View style={styles.row} accessibilityRole="image" accessibilityLabel={steps.map((s) => `${stepLabel(s.kind, locale)}${s.done ? ' ✓' : ''}`).join(', ')}>
      {steps.map((s, i) => {
        const isNext = next?.kind === s.kind;
        return (
          <React.Fragment key={s.kind}>
            {i > 0 && <View style={[styles.link, { marginTop: d / 2 - 2 }, steps[i - 1]!.done && { backgroundColor: colors.meadowDeep }]} />}
            <View style={styles.stop} testID={`today-${s.kind}${s.done ? '-done' : ''}`}>
              <View style={[styles.dot, { width: d, height: d, borderRadius: d / 2, backgroundColor: s.done ? colors.meadowDeep : STEP_COLOR[s.kind], opacity: s.done || isNext ? 1 : 0.55 }, isNext && styles.next]}>
                <StepIcon kind={s.kind} size={d * 0.55} />
                {s.done && (
                  <View style={styles.check}>
                    <Check />
                  </View>
                )}
              </View>
              {size === 'm' && <Text style={[styles.label, isNext && { color: colors.ink }]}>{stepLabel(s.kind, locale)}</Text>}
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

/** This week's garden: one flower per day with learning. Empty days are just soil — nothing is lost. */
export function GardenRow({ g, locale }: { g: Garden; locale: Locale }) {
  const days = tr(locale, { en: 'MTWTFSS', fr: 'LMMJVSD', es: 'LMMJVSD', pt: 'STQQSSD' });
  return (
    <View style={styles.garden} testID="garden" accessibilityLabel={tr(locale, { en: `${g.thisWeek} flowers this week, ${g.total} in your garden`, fr: `${g.thisWeek} fleurs cette semaine, ${g.total} dans ton jardin`, es: `${g.thisWeek} flores esta semana, ${g.total} en tu jardín`, pt: `${g.thisWeek} flores nesta semana, ${g.total} no seu jardim` })}>
      {g.week.map((on, i) => (
        <View key={i} style={styles.day}>
          <Svg width={26} height={30} viewBox="0 0 26 30">
            {on ? (
              <>
                <Path d="M13 16v11" stroke={colors.meadowShade} strokeWidth={2.4} strokeLinecap="round" />
                <Path d="M13 23c-3 0-5-2-6-4 3 0 5 1 6 4z" fill={colors.meadow} />
                {[0, 72, 144, 216, 288].map((a) => (
                  <Circle key={a} cx={13} cy={5.5} r={4} fill={i % 2 ? colors.coral : colors.marigold} transform={`rotate(${a} 13 10)`} />
                ))}
                <Circle cx={13} cy={10} r={3} fill="#FFF3C4" />
              </>
            ) : (
              <Path d="M2 29c3-8 19-8 22 0z" fill={on === null ? '#E9E1D0' : '#D2BC94'} />
            )}
          </Svg>
          <Text style={styles.dayLetter}>{days[i]}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' },
  stop: { alignItems: 'center', gap: 4, minWidth: 58 },
  dot: { alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFFFFF' },
  next: { transform: [{ scale: 1.15 }] },
  check: { position: 'absolute', right: -4, bottom: -4 },
  link: { width: 14, height: 4, borderRadius: 2, backgroundColor: '#D7E3F0', marginTop: 24 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.inkSoft },
  garden: { flexDirection: 'row', gap: space.xs, justifyContent: 'center' },
  day: { alignItems: 'center' },
  dayLetter: { fontFamily: fonts.bodyMedium, fontSize: 10, color: colors.inkSoft },
});
