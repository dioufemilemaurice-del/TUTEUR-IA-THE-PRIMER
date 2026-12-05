import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { skillTitle } from '@/core/curriculum/skills';
import { applyReadCheck, assessProbeWord, nextStep, readProbes, type ReadAttempt } from '@/core/reading/placement';
import { tr } from '@/core/types';
import { listenOnce, speechInputAvailable, stopSpeaking } from '@/services/voice';
import { t } from '@/state/i18n';
import { useLeon } from '@/state/LeonContext';
import { Button, Screen } from '@/ui/components';
import { colors, fonts, radius, space } from '@/ui/theme';

/**
 * Read-aloud check (D-060): the child reads a few words, easiest first, and
 * Leon finds where to start. With voice consent the microphone listens; a
 * grown-up can also judge each word (no microphone). Only real observations
 * are recorded (core/reading/placement.ts).
 */
export default function ReadCheck() {
  const { learner, household, saveLearner } = useLeon();
  const locale = learner!.profile.locale;
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const probes = useMemo(() => readProbes(locale), [locale]);
  const [attempts, setAttempts] = useState<ReadAttempt[]>([]);
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const mic = !!household.consent?.voiceProcessing && speechInputAvailable() && !household.settings.grownUpListens;
  const step = nextStep(probes, attempts);

  const push = async (a: ReadAttempt) => {
    const all = [...attempts, a];
    setAttempts(all);
    const s = nextStep(probes, all);
    if (s.kind === 'done' && !saved) {
      setSaved(true);
      await saveLearner(applyReadCheck(learner!, probes, all, new Date()));
    }
  };

  const listen = async () => {
    if (step.kind !== 'next') return;
    stopSpeaking();
    setNote(null);
    setListening(true);
    const p = probes[step.probe]!;
    const res = await listenOnce(locale, 6000, [p.words[step.word]!.word]).promise;
    setListening(false);
    const a = assessProbeWord(p, step.word, res.kind === 'heard' ? res.hypotheses : []);
    if (a.outcome === 'uncertain') setNote(T({ en: 'I didn’t hear well — that’s okay. Next word!', fr: 'Je n’ai pas bien entendu, ce n’est pas grave. Mot suivant !', es: 'No oí bien, no pasa nada. ¡Siguiente palabra!', pt: 'Não ouvi bem, tudo bem. Próxima palavra!' }));
    await push(a);
  };
  const judge = (ok: boolean) => {
    if (step.kind !== 'next') return;
    const p = probes[step.probe]!;
    void push({ skillId: p.skillId, word: p.words[step.word]!.word, outcome: ok ? 'correct' : 'incorrect' });
  };

  if (step.kind === 'done') {
    const read = attempts.filter((a) => a.outcome === 'correct').length;
    return (
      <Screen>
        <View style={styles.wrap} testID="read-check-done">
          <Text style={styles.h1}>{T({ en: 'Thank you for reading to me!', fr: 'Merci de m’avoir lu ces mots !', es: '¡Gracias por leerme!', pt: 'Obrigado por ler para mim!' })}</Text>
          <Text style={styles.p}>
            {step.reason === 'unclear'
              ? T({ en: 'I could not hear clearly enough to decide anything, so nothing was changed. You can try again in a quiet place, or a grown-up can listen instead.', fr: 'Je n’ai pas assez bien entendu pour décider quoi que ce soit : rien n’a été changé. Réessaie dans un endroit calme, ou un adulte peut écouter à ma place.', es: 'No oí lo bastante bien para decidir nada, así que no cambié nada. Prueba en un lugar tranquilo, o un adulto puede escuchar.', pt: 'Não ouvi bem o bastante para decidir nada, então nada mudou. Tente num lugar calmo, ou um adulto pode ouvir.' })
              : T({ en: `${read} words read.`, fr: `${read} mots lus.`, es: `${read} palabras leídas.`, pt: `${read} palavras lidas.` })}
          </Text>
          {step.reachedSkillId && step.reason !== 'unclear' && (
            <Text style={styles.small} testID="read-check-level">
              {T({ en: 'Read well up to', fr: 'Bien lu jusqu’à', es: 'Leyó bien hasta', pt: 'Leu bem até' })}: {skillTitle(step.reachedSkillId, locale)}
            </Text>
          )}
          <Button title={t(locale, 'continue')} onPress={() => router.replace({ pathname: '/lesson', params: { plan: 'reading' } })} testID="read-check-continue" />
        </View>
      </Screen>
    );
  }

  const p = probes[step.probe]!;
  const word = p.words[step.word]!.word;
  return (
    <Screen>
      <View style={styles.wrap} testID="read-check">
        <Text style={styles.p}>{T({ en: 'Read me this word. If you don’t know it yet, that’s fine!', fr: 'Lis-moi ce mot. Si tu ne le connais pas encore, ce n’est pas grave !', es: 'Léeme esta palabra. Si aún no la sabes, ¡no pasa nada!', pt: 'Leia esta palavra. Se ainda não sabe, tudo bem!' })}</Text>
        <View style={styles.card}>
          <Text style={styles.word} testID="read-check-word">{word}</Text>
        </View>
        {note && <Text style={styles.small}>{note}</Text>}
        {mic ? (
          <Button title={listening ? t(locale, 'listening') : T({ en: '🎤 I’ll read', fr: '🎤 Je lis', es: '🎤 Yo leo', pt: '🎤 Eu leio' })} onPress={listen} disabled={listening} testID="read-check-listen" />
        ) : (
          <>
            <Text style={styles.small}>{T({ en: 'Grown-up: listen and tap.', fr: 'Adulte : écoutez puis touchez.', es: 'Adulto: escuche y toque.', pt: 'Adulto: ouça e toque.' })}</Text>
            <View style={styles.row}>
              <Button title={T({ en: 'Read it right', fr: 'Bien lu', es: 'Bien leído', pt: 'Leu certo' })} onPress={() => judge(true)} testID="read-check-yes" />
              <Button title={T({ en: 'Not yet', fr: 'Pas encore', es: 'Todavía no', pt: 'Ainda não' })} kind="secondary" onPress={() => judge(false)} testID="read-check-no" />
            </View>
          </>
        )}
        {mic && <Button title={T({ en: 'I don’t know it yet', fr: 'Je ne sais pas encore', es: 'Aún no la sé', pt: 'Ainda não sei' })} kind="quiet" onPress={() => judge(false)} testID="read-check-skip" />}
        <Button title={t(locale, 'back')} kind="quiet" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: space.l, gap: space.m, alignItems: 'center', justifyContent: 'center' },
  h1: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink, textAlign: 'center' },
  p: { fontFamily: fonts.body, fontSize: 18, color: colors.ink, textAlign: 'center' },
  small: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft, textAlign: 'center' },
  card: { backgroundColor: colors.paper, borderRadius: radius.l, paddingVertical: space.l, paddingHorizontal: space.xl, minWidth: 220, alignItems: 'center' },
  word: { fontFamily: fonts.displayBold, fontSize: 56, color: colors.ink },
  row: { flexDirection: 'row', gap: space.m, flexWrap: 'wrap', justifyContent: 'center' },
});

export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
