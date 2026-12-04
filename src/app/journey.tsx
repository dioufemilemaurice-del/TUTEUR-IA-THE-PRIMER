import { Redirect, router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { chapterMedals, journeyView } from '@/core/progress/journey';
import { tr, type Subject, type SkillStatus } from '@/core/types';
import { t, type StringKey } from '@/state/i18n';
import { useLeon } from '@/state/LeonContext';
import { Screen, Squish } from '@/ui/components';
import { Medal } from '@/ui/Medal';
import { NavBar } from '@/ui/NavBar';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/** Child-facing journey: a winding path of stones. Status comes only from recorded data. */
const STATUS_COLOR: Record<SkillStatus, string> = {
  locked: '#D7E3F0',
  discovered: '#FFFFFF',
  learning: colors.marigold,
  mastered: colors.meadowDeep,
  'review-due': colors.coral,
};
const STATUS_KEY: Record<SkillStatus, StringKey> = {
  locked: 'locked',
  discovered: 'discovered',
  learning: 'learning',
  mastered: 'mastered',
  'review-due': 'reviewDue',
};

function Stone({ status, n }: { status: SkillStatus; n: number }) {
  return status === 'mastered' ? (
    <Svg width={30} height={30} viewBox="0 0 30 30">
      <Path d="m15 3 3.5 7.3 8 1.1-5.8 5.6 1.4 8-7.1-3.8-7.1 3.8 1.4-8L3.5 11.4l8-1.1z" fill="#FFFFFF" />
    </Svg>
  ) : (
    <Text style={[styles.stoneNum, status === 'review-due' && { color: '#FFFFFF' }]}>{n}</Text>
  );
}

const SWAY = [0, 1, 2, 1, 0, -1, -2, -1];

function Path3({ subject }: { subject: Subject }) {
  const { learner } = useLeon();
  const [openDone, setOpenDone] = useState<number | null>(null);
  if (!learner) return null;
  const locale = learner.profile.locale;
  const { chapters } = journeyView(learner, subject);
  const medals = new Set(chapterMedals(learner, subject));
  const chapterName = (i: number) => tr(locale, { en: `Chapter ${i + 1}`, fr: `Chapitre ${i + 1}`, es: `Capítulo ${i + 1}`, pt: `Capítulo ${i + 1}` });
  const upcoming = chapters.filter((c) => c.state === 'upcoming');
  return (
    <View style={{ gap: space.s }}>
      {chapters.map((c) => {
        if (c.state === 'upcoming' && c !== upcoming[0]) return null;
        const folded = (c.state === 'done' && openDone !== c.index) || c.state === 'upcoming';
        if (folded) {
          return (
            <Squish key={c.index} onPress={() => c.state === 'done' && setOpenDone(c.index)} disabled={c.state !== 'done'} label={chapterName(c.index)} style={[styles.chapterFold, c.state === 'upcoming' && { opacity: 0.6 }]} testID={`chapter-${subject}-${c.index}`}>
              <View style={styles.medalRow}>
                {c.state === 'done' && <Medal size={30} dim={!medals.has(c.index)} />}
                <Text style={styles.skillTitle}>{chapterName(c.index)}</Text>
              </View>
              <Text style={styles.skillStatus}>
                {c.state === 'done'
                  ? tr(locale, { en: `${c.mastered}/${c.nodes.length} stars`, fr: `${c.mastered}/${c.nodes.length} étoiles`, es: `${c.mastered}/${c.nodes.length} estrellas`, pt: `${c.mastered}/${c.nodes.length} estrelas` })
                  : tr(locale, { en: `Next: ${c.nodes[0]!.title}`, fr: `Ensuite : ${c.nodes[0]!.title}`, es: `Después: ${c.nodes[0]!.title}`, pt: `Depois: ${c.nodes[0]!.title}` })}
              </Text>
            </Squish>
          );
        }
        return (
          <View key={c.index} style={styles.path}>
            <View style={styles.medalRow}>
              <Medal size={28} dim={!medals.has(c.index)} />
              <Text style={styles.chapterTitle}>{chapterName(c.index)}</Text>
            </View>
            {c.nodes.map((n, i) => (
              <View key={n.id} style={[styles.stoneRow, { marginLeft: 40 + SWAY[i % SWAY.length]! * 20 }]} testID={`skill-${n.id}`}>
                <Squish
                  onPress={() => n.open && router.push({ pathname: '/lesson', params: { plan: 'skill', skill: n.id } })}
                  disabled={!n.open}
                  label={`${n.title}: ${t(locale, STATUS_KEY[n.status])}`}
                  testID={n.open ? `practise-${n.id}` : undefined}
                  style={[styles.stone, shadow.lift, { backgroundColor: STATUS_COLOR[n.status] }, n.here && styles.here]}
                >
                  <Stone status={n.status} n={c.index * 8 + i + 1} />
                </Squish>
                <View style={styles.stoneText}>
                  {n.here && <Text style={styles.hereTag} testID="you-are-here">{tr(locale, { en: 'You are here', fr: 'Tu es ici', es: 'Estás aquí', pt: 'Você está aqui' })}</Text>}
                  <Text style={styles.skillTitle}>{n.title}</Text>
                  <Text style={styles.skillStatus}>{t(locale, STATUS_KEY[n.status])}</Text>
                </View>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

/** The five states the child (and parent) can tell apart, from recorded evidence only. */
function Legend() {
  const { learner } = useLeon();
  if (!learner) return null;
  const order: SkillStatus[] = ['discovered', 'learning', 'mastered', 'review-due', 'locked'];
  return (
    <View style={styles.legend} testID="journey-legend">
      {order.map((s) => (
        <View key={s} style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: STATUS_COLOR[s] }]} />
          <Text style={styles.skillStatus}>{t(learner.profile.locale, STATUS_KEY[s])}</Text>
        </View>
      ))}
    </View>
  );
}

export default function Journey() {
  const { learner } = useLeon();
  if (!learner) return <Redirect href="/welcome" />;
  return (
    <Screen tint={colors.skyHigh}>
      <ScrollView contentContainerStyle={{ padding: space.l, gap: space.l }}>
        <Text style={styles.h1}>{tr(learner.profile.locale, { en: 'My journey', fr: 'Mon parcours', es: 'Mi camino', pt: 'Meu caminho' })}</Text>
        <Legend />
        <Text style={styles.h2}>{tr(learner.profile.locale, { en: 'Reading', fr: 'Lecture', es: 'Lectura', pt: 'Leitura' })}</Text>
        <Path3 subject="reading" />
        <Text style={styles.h2}>{tr(learner.profile.locale, { en: 'Numbers', fr: 'Nombres', es: 'Números', pt: 'Números' })}</Text>
        <Path3 subject="math" />
      </ScrollView>
      <NavBar locale={learner.profile.locale} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.displayBold, fontSize: 32, color: colors.ink },
  h2: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  chapterFold: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.paper, borderRadius: radius.m, padding: space.m, minHeight: 56, ...shadow.lift },
  medalRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  chapterTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.inkSoft, marginBottom: space.xs },
  here: { borderColor: colors.marigoldDeep, borderWidth: 5, transform: [{ scale: 1.12 }] },
  hereTag: { alignSelf: 'flex-start', fontFamily: fonts.displayBold, fontSize: 13, color: '#FFFFFF', backgroundColor: colors.marigoldDeep, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, overflow: 'hidden' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#D7E3F0' },
  path: { gap: space.s, backgroundColor: '#FFFFFF66', borderRadius: radius.l, padding: space.m },
  stoneRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  stone: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFFFFF' },
  stoneNum: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  stoneText: { maxWidth: 200, flexShrink: 1 },
  skillTitle: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink },
  skillStatus: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
