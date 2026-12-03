import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Squish } from './components';
import { colors, fonts, radius, shadow, space } from './theme';

/**
 * Parental gate: a question young children cannot answer by tapping at
 * random (two-digit multiplication spelled out in words, answered on a
 * keypad). Required in front of settings, purchases, external links and data
 * controls (App Store Kids Category / Google Play Families practice).
 */
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

export function ParentGate({ onPass, onCancel, locale = 'en-US' }: { onPass: () => void; onCancel?: () => void; locale?: 'en-US' | 'fr-FR' }) {
  // Lazy initial state: the question is drawn once per gate, outside render.
  const [q] = useState(() => {
    const a = 3 + Math.floor(Math.random() * 6);
    const b = 4 + Math.floor(Math.random() * 5);
    return { a, b, answer: a * b };
  });
  const [entry, setEntry] = useState('');
  const [wrong, setWrong] = useState(false);
  const fr = locale === 'fr-FR';
  const press = (d: string) => {
    setWrong(false);
    const next = (entry + d).slice(0, 3);
    setEntry(next);
    if (next.length >= String(q.answer).length) {
      if (Number(next) === q.answer) onPass();
      else {
        setWrong(true);
        setEntry('');
      }
    }
  };
  return (
    <View style={styles.wrap} testID="parent-gate">
      <Text style={styles.title}>{fr ? 'Pour les adultes' : 'For grown-ups'}</Text>
      <Text style={styles.q}>
        {fr ? `Combien font ${q.a} fois ${q.b} ?` : `What is ${WORDS[q.a]} times ${WORDS[q.b]}?`}
      </Text>
      <View style={styles.display} accessibilityLabel={`answer ${entry}`}>
        <Text style={styles.entry}>{entry || ' '}</Text>
      </View>
      {wrong && <Text style={styles.wrong}>{fr ? 'Ce n’est pas ça, réessayez.' : 'Not quite — try again.'}</Text>}
      <View style={styles.pad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
          <Squish key={d} onPress={() => press(d)} label={d} testID={`key-${d}`} style={styles.key}>
            <Text style={styles.keyText}>{d}</Text>
          </Squish>
        ))}
      </View>
      {onCancel && <Button title={fr ? 'Annuler' : 'Cancel'} kind="quiet" onPress={onCancel} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.m, padding: space.xl },
  title: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  q: { fontFamily: fonts.bodyMedium, fontSize: 19, color: colors.ink, textAlign: 'center' },
  display: { minWidth: 140, minHeight: 60, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  entry: { fontFamily: fonts.reading, fontSize: 34, color: colors.ink },
  wrong: { fontFamily: fonts.body, color: colors.coralDeep },
  pad: { flexDirection: 'row', flexWrap: 'wrap', width: 260, gap: 12, justifyContent: 'center' },
  key: { width: 70, height: 60, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  keyText: { fontFamily: fonts.display, fontSize: 26, color: colors.ink },
});
