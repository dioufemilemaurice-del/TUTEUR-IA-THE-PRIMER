import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { DEFAULT_IDENTITY } from '@/core/memory/schema';
import { speak } from '@/services/voice';
import { useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import type { Pose } from '@/ui/avatar/parts';
import { Bubble, Button, Screen, Wordmark } from '@/ui/components';
import { Scenery } from '@/ui/Scenery';
import { goHome } from '@/ui/navigation';
import { colors, fonts, space } from '@/ui/theme';

const LINES = [
  "Hi! I'm Leon. I'm your very own teacher.",
  "Together, we're going to discover lots of things: letters, sounds, words, numbers…",
  'But first, let’s get to know each other. Can you find a grown-up to help set me up?',
];

export default function Welcome() {
  const { household, learner } = useLeon();
  const [line, setLine] = useState(-1);
  const [speaking, setSpeaking] = useState(false);
  const [pose, setPose] = useState<Pose>('wave');
  const reduced = useReducedMotion();
  // Leon hops up onto the meadow once: the one authored entrance of the app.
  const rise = useSharedValue(0);
  useEffect(() => {
    rise.set(withDelay(250, reduced ? withTiming(1, { duration: 300 }) : withSpring(1, { duration: 700, dampingRatio: 0.62 })));
  }, [rise, reduced]);
  const style = useAnimatedStyle(() => {
    const v = rise.get();
    return reduced ? { opacity: v } : { opacity: Math.min(1, v * 2), transform: [{ translateY: (1 - v) * 220 }] };
  });

  const greet = async () => {
    for (let i = 0; i < LINES.length; i++) {
      setLine(i);
      setPose(i === 0 ? 'celebrate' : i === 1 ? 'point' : 'talk');
      setSpeaking(true);
      await speak(LINES[i]!, { locale: 'en-US', voice: 'warm' });
      setSpeaking(false);
    }
    setPose('encourage');
  };

  const done = line >= LINES.length - 1 && !speaking;
  const alreadySetUp = !!household.consent && !!learner;

  return (
    <Screen tint={colors.skyHigh}>
      <Scenery />
      <View style={styles.top}>
        <Wordmark size={34} />
        <Text style={styles.tagline}>Open. Talk. Learn.</Text>
      </View>
      <View style={styles.stage}>
        {line >= 0 && <Bubble text={LINES[line]!} testID="welcome-bubble" />}
        <Animated.View style={style}>
          <Teacher identity={DEFAULT_IDENTITY} pose={pose} speaking={speaking} size={240} reduceMotion={reduced} />
        </Animated.View>
      </View>
      <View style={styles.actions}>
        {line < 0 && <Button title="Hi, Leon!" onPress={greet} testID="say-hi" />}
        {done && <Button title={alreadySetUp ? 'Continue' : 'I’m a grown-up — set up'} onPress={() => (alreadySetUp ? goHome() : router.push('/setup'))} testID="grown-up" />}
        {line < 0 && <Button title="Grown-up setup" kind="quiet" onPress={() => router.push('/setup')} testID="skip-intro" />}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', paddingTop: space.xl, gap: 4 },
  tagline: { fontFamily: fonts.display, fontSize: 18, color: colors.inkSoft },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: space.m, paddingHorizontal: space.xl },
  actions: { padding: space.xl, gap: space.m, alignItems: 'center' },
});
