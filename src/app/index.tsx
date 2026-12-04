import { Redirect } from 'expo-router';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useLeon } from '@/state/LeonContext';
import { colors } from '@/ui/theme';

export default function Index() {
  const { ready, household, learner } = useLeon();
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sky }}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }
  if (!household.consent || !learner) return <Redirect href="/welcome" />;
  return <Redirect href="/home" />;
}

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
