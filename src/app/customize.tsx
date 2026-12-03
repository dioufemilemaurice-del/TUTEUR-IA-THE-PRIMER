import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLeon } from '@/state/LeonContext';
import { Button, Screen } from '@/ui/components';
import { TeacherCustomizer } from '@/ui/TeacherCustomizer';
import { colors, fonts, space } from '@/ui/theme';

export default function Customize() {
  const { learner, saveLearner } = useLeon();
  const [identity, setIdentity] = useState(learner?.identity);
  if (!learner || !identity) return null;
  const fr = learner.profile.locale === 'fr-FR';
  return (
    <Screen tint={colors.skyHigh}>
      <View style={styles.wrap}>
        <Text style={styles.h1}>{fr ? 'Mon professeur' : 'My teacher'}</Text>
        <TeacherCustomizer value={identity} onChange={setIdentity} locale={learner.profile.locale} />
        <View style={styles.row}>
          <Button title={fr ? 'Annuler' : 'Cancel'} kind="secondary" onPress={() => router.back()} />
          <Button
            title={fr ? 'Enregistrer' : 'Save'}
            testID="save-teacher"
            onPress={async () => {
              await saveLearner({ ...learner, identity, audit: [...learner.audit, { at: new Date().toISOString(), action: 'identity', detail: 'teacher appearance updated' }] });
              router.back();
            }}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: space.l, gap: space.m },
  h1: { fontFamily: fonts.displayBold, fontSize: 30, color: colors.ink },
  row: { flexDirection: 'row', gap: space.m, justifyContent: 'center' },
});
