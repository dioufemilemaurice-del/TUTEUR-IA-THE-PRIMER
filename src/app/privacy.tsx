import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { PRIVACY_POLICY_VERSION, privacyPolicy } from '@/core/safety/privacy-policy';
import type { Locale } from '@/core/types';
import { useLeon } from '@/state/LeonContext';
import { Badge, Button, Card, Screen } from '@/ui/components';
import { colors, fonts, space } from '@/ui/theme';

/**
 * Full privacy policy, inside the app (Apple 5.1.1(i), Google Play Families).
 * Reached from the parent space and the setup privacy step, both of which sit
 * behind the parental gate. Plain text only: no links out of the app.
 */
export default function Privacy() {
  const { learner } = useLeon();
  const params = useLocalSearchParams<{ lang?: string }>();
  const locale: Locale = params.lang === 'fr' ? 'fr-FR' : params.lang === 'en' ? 'en-US' : (learner?.profile.locale ?? 'en-US');
  const fr = locale === 'fr-FR';
  return (
    <Screen tint={colors.paperShade}>
      <ScrollView contentContainerStyle={styles.scroll} testID="privacy-policy">
        <View style={styles.head}>
          <Text style={styles.h1}>{fr ? 'Confidentialité' : 'Privacy'}</Text>
          <Button title={fr ? 'Fermer' : 'Close'} kind="secondary" onPress={() => router.back()} testID="privacy-close" />
        </View>
        <Badge text={fr ? `Brouillon ${PRIVACY_POLICY_VERSION}` : `Draft ${PRIVACY_POLICY_VERSION}`} tone="warn" />
        {privacyPolicy(locale).map((s) => (
          <Card key={s.title} style={{ gap: space.s }}>
            <Text style={styles.h2} accessibilityRole="header">{s.title}</Text>
            {s.body.map((p) => (
              <Text key={p} style={styles.p}>{p}</Text>
            ))}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.l, gap: space.l, paddingBottom: 80, maxWidth: 720, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h1: { fontFamily: fonts.displayBold, fontSize: 32, color: colors.ink },
  h2: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
  p: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
