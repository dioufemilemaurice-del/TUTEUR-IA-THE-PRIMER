import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { DEFAULT_IDENTITY } from '@/core/memory/schema';
import { tr, type Locale } from '@/core/types';
import { speak, stopSpeaking } from '@/services/voice';
import { useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import type { Pose } from '@/ui/avatar/parts';
import { Bubble, Button, Screen, Squish, Wordmark } from '@/ui/components';
import { goHome } from '@/ui/navigation';
import { Scenery } from '@/ui/Scenery';
import { colors, fonts, space } from '@/ui/theme';

/**
 * First screen, like Duolingo's: the mascot, one line of promise, a big
 * "Get started" and a quieter "I already have an account". Tapping Leon makes
 * him say hello (for the child); everything after is for the grown-up.
 */
function deviceLocale(): Locale {
  const l = (Intl.DateTimeFormat().resolvedOptions().locale || 'en').slice(0, 2);
  return l === 'fr' ? 'fr-FR' : l === 'es' ? 'es-ES' : l === 'pt' ? 'pt-BR' : 'en-US';
}

export default function Welcome() {
  const { household, learner } = useLeon();
  const [locale] = useState(deviceLocale);
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const [said, setSaid] = useState(false);
  const [pose, setPose] = useState<Pose>('wave');
  const [speaking, setSpeaking] = useState(false);
  const reduced = useReducedMotion();
  const rise = useSharedValue(0);
  useEffect(() => {
    rise.set(withDelay(250, reduced ? withTiming(1, { duration: 300 }) : withSpring(1, { duration: 700, dampingRatio: 0.62 })));
    return () => stopSpeaking();
  }, [rise, reduced]);
  const style = useAnimatedStyle(() => {
    const v = rise.get();
    return reduced ? { opacity: v } : { opacity: Math.min(1, v * 2), transform: [{ translateY: (1 - v) * 220 }] };
  });

  const hello = T({ en: "Hi! I'm Leon, a teacher who is a computer program. Let's learn to read together!", fr: 'Bonjour ! Je suis Léon, un professeur qui est un programme informatique. On apprend à lire ensemble ?', es: '¡Hola! Soy Leon, un profe que es un programa de ordenador. ¿Aprendemos a leer juntos?', pt: 'Oi! Eu sou o Leon, um professor que é um programa de computador. Vamos aprender a ler juntos?' });
  const greet = async () => {
    setSaid(true);
    setPose('celebrate');
    setSpeaking(true);
    await speak(hello, { locale, voice: 'warm' });
    setSpeaking(false);
    setPose('encourage');
  };

  const alreadySetUp = !!household.consent && !!learner;

  return (
    <Screen tint={colors.skyHigh}>
      <Scenery />
      <View style={styles.top}>
        <Wordmark size={40} />
        <Text style={styles.tagline}>{T({ en: 'The fun way for children to learn to read and count. Every lesson free.', fr: 'Apprendre à lire et à compter en s’amusant. Toutes les leçons sont gratuites.', es: 'La forma divertida de aprender a leer y contar. Todas las lecciones, gratis.', pt: 'O jeito divertido de aprender a ler e contar. Todas as lições grátis.' })}</Text>
      </View>
      <View style={styles.stage}>
        {said && <Bubble text={hello} testID="welcome-bubble" />}
        <Squish onPress={greet} label={T({ en: 'Say hi to Leon', fr: 'Dire bonjour à Léon', es: 'Saludar a Leon', pt: 'Dizer oi para o Leon' })} testID="say-hi" haptic="select">
          <Animated.View style={style}>
            <Teacher identity={DEFAULT_IDENTITY} pose={pose} speaking={speaking} size={230} reduceMotion={reduced} />
          </Animated.View>
        </Squish>
      </View>
      <View style={styles.actions}>
        {alreadySetUp ? (
          <Button title={T({ en: 'Continue', fr: 'Continuer', es: 'Continuar', pt: 'Continuar' })} onPress={goHome} testID="grown-up" />
        ) : (
          <>
            <Button title={T({ en: 'Get started', fr: 'Commencer', es: 'Empezar', pt: 'Começar' })} onPress={() => router.push('/setup')} testID="get-started" />
            <Button title={T({ en: 'I have a family account', fr: 'J’ai un compte famille', es: 'Tengo una cuenta familiar', pt: 'Tenho uma conta família' })} kind="secondary" onPress={() => router.push('/join')} testID="have-account" />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', paddingTop: space.xl, gap: space.s, paddingHorizontal: space.xl },
  tagline: { fontFamily: fonts.display, fontSize: 18, lineHeight: 25, color: colors.inkSoft, textAlign: 'center', maxWidth: 420 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: space.m, paddingHorizontal: space.xl },
  actions: { padding: space.xl, gap: space.m, alignItems: 'stretch' },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
