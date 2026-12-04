import { tr, type Locale } from '@/core/types';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { speak, stopSpeaking } from '@/services/voice';

import { Button, Squish } from './components';
import { SpeakerIcon } from './icons';
import { colors, fonts, radius, shadow, space } from './theme';

/**
 * Parental gate: a question young children cannot answer by tapping at
 * random (two-digit multiplication spelled out in words, answered on a
 * keypad). Required in front of settings, purchases, external links and data
 * controls (App Store Kids Category / Google Play Families practice).
 * Pre-readers hear what the screen is for (Apple's suggestion for kids apps):
 * a speaker button, and with `announce` the line is spoken on arrival.
 */
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

export function ParentGate({ onPass, onCancel, locale = 'en-US', announce = false }: { onPass: () => void; onCancel?: () => void; locale?: Locale; announce?: boolean }) {
  // Lazy initial state: the question is drawn once per gate, outside render.
  const [q] = useState(() => {
    const a = 3 + Math.floor(Math.random() * 6);
    const b = 4 + Math.floor(Math.random() * 5);
    return { a, b, answer: a * b };
  });
  const [entry, setEntry] = useState('');
  const [wrong, setWrong] = useState(false);
  const spoken = tr(locale, { en: 'This part is for grown-ups. Please ask a grown-up to help.', fr: 'Cette partie est pour les grandes personnes. Demande à un adulte de t’aider.', es: 'Esta parte es para los mayores. Pide ayuda a un adulto.', pt: 'Esta parte é para os adultos. Peça ajuda a um adulto.' });
  const sayIt = () => void speak(spoken, { locale });
  useEffect(() => {
    if (announce) void speak(spoken, { locale });
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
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
      <View style={styles.titleRow}>
        <Text style={styles.title}>{tr(locale, { en: 'For grown-ups', fr: 'Pour les adultes', es: 'Para adultos', pt: 'Para adultos' })}</Text>
        <Squish onPress={sayIt} label={tr(locale, { en: 'Listen', fr: 'Écouter', es: 'Escuchar', pt: 'Ouvir' })} style={styles.speaker} testID="gate-listen">
          <SpeakerIcon size={24} />
        </Squish>
      </View>
      <Text style={styles.q} testID="gate-question">
        {tr(locale, { en: `What is ${WORDS[q.a]} times ${WORDS[q.b]}?`, fr: `Combien font ${q.a} fois ${q.b} ?`, es: `¿Cuánto es ${q.a} por ${q.b}?`, pt: `Quanto é ${q.a} vezes ${q.b}?` })}
      </Text>
      <View style={styles.display} accessibilityLiveRegion="polite">
        <Text style={styles.entry}>{entry || ' '}</Text>
      </View>
      {wrong && <Text style={styles.wrong}>{tr(locale, { en: 'Not quite — try again.', fr: 'Ce n’est pas ça, réessayez.', es: 'No es eso, inténtelo de nuevo.', pt: 'Não é isso, tente de novo.' })}</Text>}
      <View style={styles.pad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
          <Squish key={d} onPress={() => press(d)} label={d} testID={`key-${d}`} style={styles.key}>
            <Text style={styles.keyText}>{d}</Text>
          </Squish>
        ))}
      </View>
      {onCancel && <Button title={tr(locale, { en: 'Cancel', fr: 'Annuler', es: 'Cancelar', pt: 'Cancelar' })} kind="quiet" onPress={onCancel} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.m, padding: space.xl },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  speaker: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  title: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  q: { fontFamily: fonts.bodyMedium, fontSize: 19, color: colors.ink, textAlign: 'center' },
  display: { minWidth: 140, minHeight: 60, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  entry: { fontFamily: fonts.reading, fontSize: 34, color: colors.ink },
  wrong: { fontFamily: fonts.body, color: colors.coralDeep },
  pad: { flexDirection: 'row', flexWrap: 'wrap', width: 260, gap: 12, justifyContent: 'center' },
  key: { width: 70, height: 60, borderRadius: radius.m, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  keyText: { fontFamily: fonts.display, fontSize: 26, color: colors.ink },
});
