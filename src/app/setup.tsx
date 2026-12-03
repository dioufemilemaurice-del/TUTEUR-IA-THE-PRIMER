import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { DEFAULT_IDENTITY, type TeacherIdentity } from '@/core/memory/schema';
import type { AgeBand, Locale } from '@/core/types';
import { useLeon } from '@/state/LeonContext';
import { Button, Card, Screen, Squish, Wordmark } from '@/ui/components';
import { ParentGate } from '@/ui/ParentGate';
import { TeacherCustomizer } from '@/ui/TeacherCustomizer';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * Onboarding for grown-ups, kept to five short steps:
 * gate → consent → child → teacher (skippable) → goal → warm-up game.
 */
export const PRIVACY_NOTICE_VERSION = '2026-12-draft-1';

type Step = 'gate' | 'consent' | 'child' | 'teacher' | 'goal';

function Option({ text, sub, selected, onPress, testID }: { text: string; sub?: string; selected: boolean; onPress: () => void; testID?: string }) {
  return (
    <Squish onPress={onPress} label={text} testID={testID} style={[styles.option, selected && styles.optionOn]}>
      <Text style={[styles.optionText, selected && { color: '#FFFFFF' }]}>{text}</Text>
      {sub && <Text style={[styles.optionSub, selected && { color: '#E3E8FF' }]}>{sub}</Text>}
    </Squish>
  );
}

export default function Setup() {
  const { household, saveHousehold, createLearner } = useLeon();
  const [step, setStep] = useState<Step>(household.consent ? 'child' : 'gate');
  const [voiceProcessing, setVoiceProcessing] = useState(true);
  const [cloudAI, setCloudAI] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState<AgeBand>('4-5');
  const [locale, setLocale] = useState<Locale>('en-US');
  const [identity, setIdentity] = useState<TeacherIdentity>(DEFAULT_IDENTITY);
  const [goal, setGoal] = useState<'reading' | 'math'>('reading');
  const fr = locale === 'fr-FR';

  const finish = async () => {
    const memory = await createLearner({ displayName: name.trim().slice(0, 24) || (fr ? 'Mon enfant' : 'My child'), ageBand: age, locale }, identity);
    router.replace({ pathname: '/lesson', params: { plan: 'placement', then: goal, learner: memory.profile.id } });
  };

  return (
    <Screen tint={colors.skyHigh}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Wordmark size={26} />
          <Text style={styles.stepText}>{['gate', 'consent', 'child', 'teacher', 'goal'].indexOf(step) + 1} / 5</Text>
        </View>

        {step === 'gate' && <ParentGate onPass={() => setStep('consent')} onCancel={() => router.back()} />}

        {step === 'consent' && (
          <View style={styles.section}>
            <Text style={styles.h1}>Before we begin</Text>
            <Text style={styles.p}>LEON is an AI teacher for children. Here is exactly what it keeps and where.</Text>
            <Card style={{ gap: 10 }}>
              <Text style={styles.li}>• Learning progress (skills, answers, what helped) is stored on this device only.</Text>
              <Text style={styles.li}>• No ads, no tracking, no selling of data. Purchases and settings sit behind this grown-up check.</Text>
              <Text style={styles.li}>• Voice: in this test build, speech is recognised by your device’s own speech service when available. LEON never stores recordings.</Text>
              <Text style={styles.li}>• You can export or delete everything at any time in the Parents space.</Text>
            </Card>
            <Card style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>Let LEON listen when my child reads aloud</Text>
                <Text style={styles.small}>Optional. Without it, every activity has a tap alternative.</Text>
              </View>
              <Switch value={voiceProcessing} onValueChange={setVoiceProcessing} accessibilityLabel="Voice processing" />
            </Card>
            <Card style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>Allow cloud AI explanations</Text>
                <Text style={styles.small}>Off by default. Only used in connected mode, through the LEON gateway, with no name or recordings sent.</Text>
              </View>
              <Switch value={cloudAI} onValueChange={setCloudAI} accessibilityLabel="Cloud AI" />
            </Card>
            <Text style={styles.small}>Draft notice {PRIVACY_NOTICE_VERSION}. This is a test build: do not use with real children’s data until the legal review in docs/SAFETY_AND_PRIVACY.md is complete.</Text>
            <Button
              title="I agree — continue"
              testID="consent-continue"
              onPress={async () => {
                await saveHousehold({ ...household, consent: { parentVerifiedAt: new Date().toISOString(), noticeVersion: PRIVACY_NOTICE_VERSION, voiceProcessing, cloudAI } });
                setStep('child');
              }}
            />
          </View>
        )}

        {step === 'child' && (
          <View style={styles.section}>
            <Text style={styles.h1}>{fr ? 'Qui apprend ?' : 'Who’s learning?'}</Text>
            <Text style={styles.label}>{fr ? 'Prénom ou surnom (facultatif, reste sur l’appareil)' : 'First name or nickname (optional, stays on this device)'}</Text>
            <TextInput value={name} onChangeText={setName} style={styles.input} placeholder={fr ? 'ex. Mila' : 'e.g. Sam'} accessibilityLabel="Child name" testID="child-name" />
            <Text style={styles.label}>{fr ? 'Âge' : 'Age'}</Text>
            <View style={styles.row}>
              {(['4-5', '6-7'] as AgeBand[]).map((a) => (
                <Option key={a} text={a} sub={fr ? 'ans' : 'years'} selected={age === a} onPress={() => setAge(a)} testID={`age-${a}`} />
              ))}
            </View>
            <Text style={styles.label}>{fr ? 'Langue d’apprentissage' : 'Learning language'}</Text>
            <View style={styles.row}>
              <Option text="English" sub="US reading program" selected={locale === 'en-US'} onPress={() => setLocale('en-US')} testID="lang-en" />
              <Option text="Français" sub="Programme de lecture FR" selected={locale === 'fr-FR'} onPress={() => setLocale('fr-FR')} testID="lang-fr" />
            </View>
            <Button title={fr ? 'Continuer' : 'Continue'} onPress={() => setStep('teacher')} testID="child-continue" />
          </View>
        )}

        {step === 'teacher' && (
          <View style={[styles.section, { minHeight: 620 }]}>
            <Text style={styles.h1}>{fr ? 'Ton professeur' : 'Make your teacher'}</Text>
            <TeacherCustomizer value={identity} onChange={setIdentity} locale={locale} />
            <View style={styles.row}>
              <Button title={fr ? 'Garder Léon tel quel' : 'Keep Leon as is'} kind="secondary" onPress={() => { setIdentity(DEFAULT_IDENTITY); setStep('goal'); }} testID="teacher-default" />
              <Button title={fr ? 'C’est parfait' : 'Looks great'} onPress={() => setStep('goal')} testID="teacher-continue" />
            </View>
          </View>
        )}

        {step === 'goal' && (
          <View style={styles.section}>
            <Text style={styles.h1}>{fr ? 'Par quoi commencer ?' : 'What should we start with?'}</Text>
            <View style={styles.row}>
              <Option text={fr ? 'Apprendre à lire' : 'Learning to read'} sub={fr ? 'sons, lettres, premiers mots' : 'sounds, letters, first words'} selected={goal === 'reading'} onPress={() => setGoal('reading')} testID="goal-reading" />
              <Option text={fr ? 'Les nombres' : 'Numbers'} sub={fr ? 'compter, additionner' : 'counting, adding'} selected={goal === 'math'} onPress={() => setGoal('math')} testID="goal-math" />
            </View>
            <Text style={styles.p}>{fr ? 'Ensuite, un petit jeu de 1 minute pour savoir par où commencer.' : 'Next: a one-minute warm-up game so Leon knows where to begin.'}</Text>
            <Button title={fr ? 'Commencer' : 'Start'} onPress={finish} testID="goal-start" />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.xl, gap: space.l, flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepText: { fontFamily: fonts.bodyMedium, color: colors.inkSoft },
  section: { gap: space.m },
  h1: { fontFamily: fonts.displayBold, fontSize: 32, lineHeight: 36, color: colors.ink },
  p: { fontFamily: fonts.body, fontSize: 17, lineHeight: 25, color: colors.ink },
  li: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.inkSoft },
  label: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.inkSoft, marginTop: space.s },
  input: { fontFamily: fonts.body, fontSize: 18, backgroundColor: colors.paper, borderRadius: radius.m, paddingHorizontal: 16, minHeight: 52, color: colors.ink, ...shadow.lift },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  option: { flexGrow: 1, flexBasis: 150, padding: space.l, borderRadius: radius.l, backgroundColor: colors.paper, ...shadow.card },
  optionOn: { backgroundColor: colors.ink },
  optionText: { fontFamily: fonts.display, fontSize: 21, color: colors.ink },
  optionSub: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  toggleTitle: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.ink },
});
