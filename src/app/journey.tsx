import { Redirect } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { isUnlocked, skillsFor } from '@/core/curriculum/engine';
import { tr, type Subject, type SkillStatus } from '@/core/types';
import { t, type StringKey } from '@/state/i18n';
import { useLeon } from '@/state/LeonContext';
import { Screen } from '@/ui/components';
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

function Path3({ subject }: { subject: Subject }) {
  const { learner } = useLeon();
  if (!learner) return null;
  const skills = skillsFor(learner.profile.locale, subject);
  return (
    <View style={styles.path}>
      {skills.map((s, i) => {
        const st = learner.skills[s.id];
        const status: SkillStatus = st?.status ?? (isUnlocked(learner, s) ? 'discovered' : 'locked');
        const left = i % 2 === 0;
        return (
          <View key={s.id} style={[styles.stoneRow, { justifyContent: left ? 'flex-start' : 'flex-end' }]} testID={`skill-${s.id}`}>
            <View style={[styles.stone, shadow.lift, { backgroundColor: STATUS_COLOR[status] }]}>
              {status === 'mastered' ? (
                <Svg width={30} height={30} viewBox="0 0 30 30">
                  <Path d="m15 3 3.5 7.3 8 1.1-5.8 5.6 1.4 8-7.1-3.8-7.1 3.8 1.4-8L3.5 11.4l8-1.1z" fill="#FFFFFF" />
                </Svg>
              ) : (
                <Text style={styles.stoneNum}>{i + 1}</Text>
              )}
            </View>
            <View style={styles.stoneText}>
              <Text style={styles.skillTitle}>{s.title}</Text>
              <Text style={styles.skillStatus}>{t(learner.profile.locale, STATUS_KEY[status])}</Text>
            </View>
          </View>
        );
      })}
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
        <Svg width="100%" height={8}>
          <Circle cx={4} cy={4} r={4} fill={colors.marigold} />
        </Svg>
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
  path: { gap: space.s, backgroundColor: '#FFFFFF66', borderRadius: radius.l, padding: space.m },
  stoneRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  stone: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFFFFF' },
  stoneNum: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  stoneText: { maxWidth: 230 },
  skillTitle: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink },
  skillStatus: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft },
});
