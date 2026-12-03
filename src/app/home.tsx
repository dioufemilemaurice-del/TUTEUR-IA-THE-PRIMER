import { Redirect, router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { buildRecall } from '@/core/personality/voice';
import { speak } from '@/services/voice';
import { t } from '@/state/i18n';
import { useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import type { Pose } from '@/ui/avatar/parts';
import { Badge, Bubble, Screen, Squish } from '@/ui/components';
import { Picture } from '@/ui/illustrations';
import { NavBar } from '@/ui/NavBar';
import { Scenery } from '@/ui/Scenery';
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
  const { learner, household, memoryError } = useLeon();
  const [speaking, setSpeaking] = useState(false);
  const [pose, setPose] = useState<Pose>('idle');
  const { height } = useWindowDimensions();
  const recall = useMemo(() => (learner ? buildRecall(learner, new Date()) : null), [learner]);

  if (!learner || !household.consent) return <Redirect href="/welcome" />;
  const locale = learner.profile.locale;
  const hour = new Date().getHours();
  const night = hour >= 20 || hour < 6;

  const talk = async () => {
    if (!recall) return;
    setPose('talk');
    setSpeaking(true);
    await speak(recall.text, { locale, voice: learner.identity.voice });
    setSpeaking(false);
    setPose('encourage');
  };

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
      {memoryError && <Badge text={`Memory temporarily unavailable (${memoryError}). Lessons still work; progress will retry saving.`} tone="warn" />}

      <View style={styles.stage}>
        {recall && <Bubble text={recall.text} testID="recall" compact={recall.text.length > 110} />}
        <Squish onPress={talk} label={`Talk to ${learner.identity.name}`} testID="teacher">
          <Teacher identity={learner.identity} pose={pose} speaking={speaking} size={height < 760 ? 130 : 180} reduceMotion={household.settings.reduceMotion} />
        </Squish>
      </View>

      <View style={styles.actions}>
        <Squish onPress={() => router.push({ pathname: '/lesson', params: { plan: 'reading' } })} label={t(locale, 'letsRead')} testID="start-reading" style={[styles.big, { backgroundColor: colors.marigold }]}>
          <Picture id="apple" size={52} />
          <Text style={styles.bigText}>{t(locale, 'letsRead')}</Text>
        </Squish>
        <Squish onPress={() => router.push({ pathname: '/lesson', params: { plan: 'math' } })} label={t(locale, 'letsCount')} testID="start-math" style={[styles.big, { backgroundColor: colors.paper }]}>
          <Picture id="block" size={52} />
          <Text style={styles.bigText}>{t(locale, 'letsCount')}</Text>
        </Squish>
      </View>
      <NavBar locale={locale} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: space.l },
  hello: { fontFamily: fonts.displayBold, fontSize: 30, color: colors.ink, marginBottom: 4 },
  lock: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: space.xl, gap: space.s, overflow: 'hidden' },
  actions: { flexDirection: 'row', gap: space.m, paddingHorizontal: space.l, paddingTop: space.m },
  big: { flex: 1, minHeight: 92, borderRadius: radius.l, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 10, ...shadow.card },
  bigText: { fontFamily: fonts.display, fontSize: 20, color: colors.ink, flexShrink: 1 },
});
