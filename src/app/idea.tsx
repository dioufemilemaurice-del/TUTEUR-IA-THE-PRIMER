import { Redirect, router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { tr } from '@/core/types';
import { notYetLine, suggestIdeas, TEMPLATES, understandIdea, type ProjectTemplate } from '@/core/world/build';
import { say } from '@/core/world/catalog';
import { setInterest } from '@/core/world/themes';
import { listenOnce, speak, speechInputAvailable, stopSpeaking } from '@/services/voice';
import { t } from '@/state/i18n';
import { useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import { Badge, Bubble, Button, Screen, Squish } from '@/ui/components';
import { SpriteIcon } from '@/ui/world/sprites';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * « J'ai une idée ! » — Speak & Build (D-077). The child says an idea (with
 * voice consent and a microphone) or taps a picture. Leon matches it, on the
 * device, to a project it really knows how to build; if nothing matches it
 * says so and offers real choices. No model is used here.
 */

export default function Idea() {
  const { learner, household, saveLearner } = useLeon();
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [matches, setMatches] = useState<ProjectTemplate[] | null>(null);
  const [line, setLine] = useState<string | null>(null);
  if (!learner) return <Redirect href="/home" />;
  const locale = learner.profile.locale;
  const L = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const mic = !!household.consent?.voiceProcessing && speechInputAvailable();
  const talk = (s: string) => {
    setLine(s);
    if (household.settings.soundOn) {
      stopSpeaking();
      void speak(s, { locale, voice: learner.identity.voice });
    }
  };
  const ask = L({ en: 'What would you like to build?', fr: 'Qu’est-ce que tu veux construire ?', es: '¿Qué quieres construir?', pt: 'O que você quer construir?' });

  const listen = async () => {
    stopSpeaking();
    setListening(true);
    const res = await listenOnce(locale, 7000).promise;
    setListening(false);
    if (res.kind !== 'heard' || !res.hypotheses.length) {
      talk(L({ en: 'I didn’t hear well. You can tap a picture instead!', fr: 'Je n’ai pas bien entendu. Tu peux toucher une image !', es: 'No oí bien. ¡Puedes tocar una imagen!', pt: 'Não ouvi bem. Você pode tocar numa imagem!' }));
      return;
    }
    const text = res.hypotheses.map((h) => h.transcript).join(' ');
    setHeard(res.hypotheses[0]!.transcript);
    const m = understandIdea(text).map((x) => x.template);
    if (m.length) {
      setMatches(m.slice(0, 2));
      talk(L({ en: `Great idea! Shall we build ${say(m[0]!.name, locale).toLowerCase()}?`, fr: `Super idée ! On construit ${say(m[0]!.name, locale).toLowerCase()} ?`, es: `¡Gran idea! ¿Construimos ${say(m[0]!.name, locale).toLowerCase()}?`, pt: `Ótima ideia! Vamos construir ${say(m[0]!.name, locale).toLowerCase()}?` }));
    } else {
      setMatches(suggestIdeas(learner));
      talk(notYetLine(locale));
    }
  };

  const go = async (tpl: ProjectTemplate) => {
    // A project the child picked is a stated interest (provenance: learner), used to theme the world.
    await saveLearner(setInterest(learner, tpl.theme, 'learner', new Date()));
    router.replace({ pathname: '/world', params: { project: tpl.id } });
  };

  const shown = matches ?? [...suggestIdeas(learner, TEMPLATES.length)];
  return (
    <Screen tint={colors.skyHigh}>
      <ScrollView contentContainerStyle={styles.wrap} testID="idea">
        {household.settings.mode === 'demo' && <Badge text={t(locale, 'demoBadge')} />}
        <View style={styles.leon}>
          <Teacher identity={learner.identity} pose={listening ? 'listen' : 'idle'} size={110} reduceMotion={household.settings.reduceMotion} />
          <View style={{ flex: 1 }}><Bubble text={line ?? ask} testID="idea-line" /></View>
        </View>
        {heard && <Text style={styles.heard} testID="idea-heard">« {heard} »</Text>}
        {mic && <Button title={listening ? t(locale, 'listening') : L({ en: '🎤 Tell Leon your idea', fr: '🎤 Dis ton idée à Léon', es: '🎤 Cuéntale tu idea a Leon', pt: '🎤 Conte sua ideia ao Leon' })} onPress={() => void listen()} disabled={listening} testID="idea-listen" />}
        <View style={styles.grid}>
          {shown.map((tpl) => (
            <Squish key={tpl.id} onPress={() => void go(tpl)} label={say(tpl.name, locale)} testID={`idea-${tpl.id}`} style={[styles.card, shadow.card]} haptic="select">
              <SpriteIcon sprite={tpl.sprite} size={72} />
              <Text style={styles.cardText}>{say(tpl.name, locale)}</Text>
            </Squish>
          ))}
        </View>
        {matches && <Button title={L({ en: 'See all ideas', fr: 'Voir toutes les idées', es: 'Ver todas las ideas', pt: 'Ver todas as ideias' })} kind="quiet" onPress={() => { setMatches(null); setHeard(null); setLine(null); }} />}
        <Text style={styles.note}>{L({ en: 'Leon builds with what he knows how to build. Ideas are understood on this device.', fr: 'Léon construit ce qu’il sait construire. Les idées sont comprises sur cet appareil.', es: 'Leon construye lo que sabe construir. Las ideas se entienden en este dispositivo.', pt: 'O Leon constrói o que sabe construir. As ideias são entendidas neste aparelho.' })}</Text>
        <Button title={t(locale, 'back')} kind="quiet" onPress={() => router.back()} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space.l, gap: space.m, alignSelf: 'center', width: '100%', maxWidth: 560 },
  leon: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  heard: { fontFamily: fonts.body, fontSize: 16, color: colors.inkSoft, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, justifyContent: 'center' },
  card: { width: 150, minHeight: 130, borderRadius: radius.l, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', padding: space.s, gap: 4 },
  cardText: { fontFamily: fonts.display, fontSize: 15, color: colors.ink, textAlign: 'center' },
  note: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
});

export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
