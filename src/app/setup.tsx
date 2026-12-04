import { router } from 'expo-router';

import { PRIVACY_POLICY_VERSION } from '@/core/safety/privacy-policy';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import Svg, { Path } from 'react-native-svg';

import { DEFAULT_IDENTITY } from '@/core/memory/schema';
import { tr, type AgeBand, type Locale } from '@/core/types';
import { useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import { Badge, Button, Screen, Squish, Wordmark } from '@/ui/components';
import { Rise } from '@/ui/motion';
import { BlocksArt, BookArt, Cupcake, Dots, Flag, LangToggle, LetterTiles, ProgressBar, SafeShield, SmallIcon, type RowIcon } from '@/ui/onboarding';
import { ParentGate } from '@/ui/ParentGate';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * Grown-up onboarding. Short and visual, then the phone goes to the child:
 * intro (3 slides, skippable) → grown-up check → privacy → child → goal →
 * hand-off → the child's studio → one-minute warm-up game.
 */
// The consent record stores the version of the full policy the parent saw.
const PRIVACY_NOTICE_VERSION = PRIVACY_POLICY_VERSION;

type Step = 'intro' | 'gate' | 'privacy' | 'child' | 'goal' | 'handoff';
const FLOW: Step[] = ['gate', 'privacy', 'child', 'goal', 'handoff'];

const T = {
  next: ['Next', 'Suivant'],
  skip: ['Skip', 'Passer'],
  continue: ['Continue', 'Continuer'],
  slides: [
    ['Meet Leon', 'Voici Léon', 'A patient teacher who notices what your child finds easy and what still needs practice, and changes the way it explains.', 'Un professeur patient, qui remarque ce qui est facile ou encore difficile pour votre enfant, et change sa façon d’expliquer.'],
    ['One sound at a time', 'Un son à la fois', 'Short, playful lessons built on phonics: sounds, then blending, then real little books. Numbers too.', 'Des leçons courtes et ludiques fondées sur la phonique : les sons, puis la fusion, puis de vrais petits livres. Et les nombres.'],
    ['Safe by design', 'Sûr dès la conception', 'No ads, no streaks, no pressure. Progress stays on this device, and grown-up things sit behind a grown-up check.', 'Pas de pub, pas de séries à tenir, pas de pression. La progression reste sur l’appareil, et les réglages sont protégés.'],
  ],
  demo: ['Demo mode: a scripted teacher, not connected to AI', 'Mode démo : professeur scénarisé, sans IA connectée'],
  setUp: ['Set up for my child', 'Configurer pour mon enfant'],
  privacyTitle: ['Your family’s data', 'Les données de votre famille'],
  rows: [
    ['device', 'Progress stays on this device', 'La progression reste sur cet appareil'],
    ['noads', 'No ads, no tracking, nothing sold', 'Ni pub, ni pistage, rien n’est vendu'],
    ['mic', 'Recordings are never stored', 'Aucun enregistrement n’est conservé'],
    ['trash', 'Export or delete everything, any time', 'Exportez ou supprimez tout, à tout moment'],
  ] as [RowIcon, string, string][],
  voiceTitle: ['Leon may listen when my child reads aloud', 'Léon peut écouter mon enfant lire à voix haute'],
  voiceSub: ['Optional. Every activity also works by tapping.', 'Facultatif. Chaque activité marche aussi en touchant.'],
  cloudTitle: ['Allow cloud AI explanations', 'Autoriser les explications par IA en ligne'],
  cloudSub: ['Off by default. Connected mode only, through the LEON gateway. No name or recordings are sent.', 'Désactivé par défaut. Mode connecté uniquement, via la passerelle LEON. Ni prénom ni enregistrement envoyé.'],
  details: ['Read the details', 'Lire les détails'],
  hideDetails: ['Hide the details', 'Masquer les détails'],
  agree: ['I agree, continue', 'J’accepte, continuer'],
  who: ['Who’s learning?', 'Qui apprend ?'],
  nameLabel: ['First name or nickname', 'Prénom ou surnom'],
  nameHint: ['Optional. It stays on this device.', 'Facultatif. Il reste sur cet appareil.'],
  age: ['How old?', 'Quel âge ?'],
  years: ['years', 'ans'],
  lang: ['Learning language', 'Langue d’apprentissage'],
  goal: ['What should we start with?', 'Par quoi commencer ?'],
  reading: ['Reading', 'La lecture'],
  readingSub: ['sounds, letters, first words', 'sons, lettres, premiers mots'],
  math: ['Numbers', 'Les nombres'],
  mathSub: ['counting, adding', 'compter, additionner'],
  warmup: ['First, a one-minute warm-up game so Leon knows where to begin.', 'D’abord, un petit jeu d’une minute pour savoir par où commencer.'],
  ready: ['All set!', 'C’est prêt !'],
  go: ['Let’s go!', 'C’est parti !'],
} as const;

export default function Setup() {
  const { household, saveHousehold, createLearner, track } = useLeon();
  const [step, setStep] = useState<Step>(household.consent ? 'child' : 'intro');
  const [slide, setSlide] = useState(0);
  const [uiFr, setUiFr] = useState(false);
  const [voiceProcessing, setVoiceProcessing] = useState(true);
  const [cloudAI, setCloudAI] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState<AgeBand>('4-5');
  const [locale, setLocale] = useState<Locale>('en-US');
  const [goal, setGoal] = useState<'reading' | 'math'>('reading');
  const [busy, setBusy] = useState(false);
  const L = uiFr ? 1 : 0;
  const t = (k: readonly [string, string]) => k[L];
  const childName = name.trim().slice(0, 24);
  const display = childName || (uiFr ? 'votre enfant' : 'your child');

  const setUiLanguage = (fr: boolean) => {
    setUiFr(fr);
    setLocale(fr ? 'fr-FR' : 'en-US');
  };

  const back = () => {
    const i = FLOW.indexOf(step);
    if (step === 'intro') {
      if (slide > 0) setSlide(slide - 1);
      else if (router.canGoBack()) router.back();
    } else if (i <= 0 || (household.consent && step === 'child')) {
      if (router.canGoBack()) router.back();
      else setStep('intro');
    } else setStep(FLOW[i - 1]!);
  };

  const handoff = async () => {
    if (busy) return;
    setBusy(true);
    await createLearner({ displayName: childName || tr(locale, { en: 'My child', fr: 'Mon enfant', es: 'Mi peque', pt: 'Minha criança' }), ageBand: age, locale }, { ...DEFAULT_IDENTITY, name: locale === 'fr-FR' ? 'Léon' : 'Leon' });
    track({ e: 'onboarding_done' });
    router.replace({ pathname: '/studio', params: { next: 'placement', goal } });
  };

  const flowIndex = FLOW.indexOf(step);

  return (
    <Screen tint={colors.skyHigh}>
      <View style={styles.header}>
        <Squish onPress={back} label={uiFr ? 'Retour' : 'Back'} style={styles.round} testID="setup-back">
          <BackArrow />
        </Squish>
        {step === 'intro' ? <Wordmark size={22} /> : <ProgressBar value={(flowIndex + 1) / FLOW.length} />}
        <LangToggle fr={uiFr} onChange={setUiLanguage} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {step === 'intro' && (
            <Rise key={`intro-${slide}`} style={styles.slide}>
              <View style={styles.art}>
                {slide === 0 && (
                  <View style={styles.leonStage}>
                    <View style={styles.sun} />
                    <Teacher identity={DEFAULT_IDENTITY} pose="wave" size={170} />
                  </View>
                )}
                {slide === 1 && <LetterTiles letters={uiFr ? ['a', 'm', 'i'] : ['c', 'a', 't']} />}
                {slide === 2 && <SafeShield />}
              </View>
              <Text style={styles.h1} accessibilityRole="header">{T.slides[slide]![L]}</Text>
              <Text style={styles.lead}>{T.slides[slide]![2 + L]}</Text>
              {slide === 0 && <Badge text={t(T.demo)} tone="warn" />}
            </Rise>
          )}

          {step === 'gate' && (
            <Rise key="gate" style={[styles.card, shadow.card]}>
              <ParentGate onPass={() => setStep('privacy')} locale={uiFr ? 'fr-FR' : 'en-US'} />
            </Rise>
          )}

          {step === 'privacy' && (
            <Rise key="privacy" style={styles.section}>
              <Text style={styles.h1} accessibilityRole="header">{t(T.privacyTitle)}</Text>
              <View style={[styles.card, shadow.card, { gap: space.m }]}>
                {T.rows.map(([icon, en, frText]) => (
                  <View key={icon} style={styles.iconRow}>
                    <SmallIcon kind={icon} />
                    <Text style={styles.rowText}>{uiFr ? frText : en}</Text>
                  </View>
                ))}
              </View>
              <ToggleCard title={t(T.voiceTitle)} sub={t(T.voiceSub)} value={voiceProcessing} onChange={setVoiceProcessing} label="Voice processing" />
              <ToggleCard title={t(T.cloudTitle)} sub={t(T.cloudSub)} value={cloudAI} onChange={setCloudAI} label="Cloud AI" />
              <Squish onPress={() => setShowDetails(!showDetails)} haptic="select" label={t(showDetails ? T.hideDetails : T.details)} style={styles.detailsBtn} testID="privacy-details">
                <Text style={styles.link}>{t(showDetails ? T.hideDetails : T.details)}</Text>
              </Squish>
              {showDetails && (
                <Rise key="details" distance={8} style={[styles.card, { gap: space.s }]}>
                  <Text style={styles.li}>{uiFr ? '• Stocké sur l’appareil : compétences, réponses, ce qui a aidé, épisodes de leçon. Pas d’audio ni de transcription brute.' : '• Stored on this device: skills, answers, what helped, lesson episodes. No audio, no raw transcripts.'}</Text>
                  <Text style={styles.li}>{uiFr ? '• Voix : sur téléphone et tablette, la parole est reconnue sur l’appareil lui-même. Rien n’est enregistré ni envoyé.' : '• Voice: on phones and tablets, speech is recognised on the device itself. Nothing is recorded or sent.'}</Text>
                  <Text style={styles.li}>{uiFr ? '• Mode connecté : seuls le niveau, la compétence et l’erreur passent par la passerelle LEON. La clé d’API reste sur le serveur, jamais dans l’application.' : '• Connected mode: only the level, skill and mistake go through the LEON gateway. The API key stays on the server, never in the app.'}</Text>
                  <Text style={styles.li}>{uiFr ? '• Achats, liens externes et réglages sont derrière la vérification adulte.' : '• Purchases, external links and settings sit behind the grown-up check.'}</Text>
                  <Squish onPress={() => router.push({ pathname: '/privacy', params: { lang: uiFr ? 'fr' : 'en' } })} haptic="select" label={uiFr ? 'Lire la politique complète' : 'Read the full policy'} style={styles.detailsBtn} testID="setup-open-privacy">
                    <Text style={styles.link}>{uiFr ? 'Lire la politique complète' : 'Read the full policy'}</Text>
                  </Squish>
                </Rise>
              )}
              <Text style={styles.small}>
                {uiFr
                  ? `Notice provisoire ${PRIVACY_NOTICE_VERSION}. Version de test : n’utilisez pas les données réelles d’un enfant avant la revue juridique (docs/SAFETY_AND_PRIVACY.md).`
                  : `Draft notice ${PRIVACY_NOTICE_VERSION}. This is a test build: do not use real children’s data until the legal review in docs/SAFETY_AND_PRIVACY.md is complete.`}
              </Text>
              <Button
                title={t(T.agree)}
                testID="consent-continue"
                onPress={async () => {
                  await saveHousehold({ ...household, consent: { parentVerifiedAt: new Date().toISOString(), noticeVersion: PRIVACY_NOTICE_VERSION, voiceProcessing, cloudAI } });
                  setStep('child');
                }}
              />
            </Rise>
          )}

          {step === 'child' && (
            <Rise key="child" style={styles.section}>
              <Text style={styles.h1} accessibilityRole="header">{t(T.who)}</Text>
              <View>
                <Text style={styles.label}>{t(T.nameLabel)}</Text>
                <TextInput value={name} onChangeText={setName} style={styles.input} placeholder={uiFr ? 'ex. Mila' : 'e.g. Sam'} placeholderTextColor="#9AA3C4" accessibilityLabel="Child name" testID="child-name" maxLength={24} returnKeyType="done" />
                <Text style={styles.small}>{t(T.nameHint)}</Text>
              </View>
              <Text style={styles.label}>{t(T.age)}</Text>
              <View style={styles.row}>
                {(['4-5', '6-7'] as AgeBand[]).map((a) => (
                  <PickCard key={a} selected={age === a} onPress={() => setAge(a)} testID={`age-${a}`} label={`${a} ${t(T.years)}`}>
                    <Cupcake candles={a === '4-5' ? 4 : 6} />
                    <Text style={styles.cardTitle}>{a.replace('-', '–')}</Text>
                    <Text style={styles.cardSub}>{t(T.years)}</Text>
                  </PickCard>
                ))}
              </View>
              <Text style={styles.label}>{t(T.lang)}</Text>
              <View style={styles.row}>
                <PickCard selected={locale === 'en-US'} onPress={() => setLocale('en-US')} testID="lang-en" label="English">
                  <Flag kind="us" />
                  <Text style={styles.cardTitle}>English</Text>
                  <Text style={styles.cardSub}>US reading program</Text>
                </PickCard>
                <PickCard selected={locale === 'fr-FR'} onPress={() => setLocale('fr-FR')} testID="lang-fr" label="Français">
                  <Flag kind="fr" />
                  <Text style={styles.cardTitle}>Français</Text>
                  <Text style={styles.cardSub}>Programme de lecture</Text>
                </PickCard>
              </View>
              <View style={styles.row}>
                <PickCard selected={locale === 'es-ES'} onPress={() => setLocale('es-ES')} testID="lang-es" label="Español">
                  <Flag kind="es" />
                  <Text style={styles.cardTitle}>Español</Text>
                  <Text style={styles.cardSub}>Programa de lectura · beta</Text>
                </PickCard>
                <PickCard selected={locale === 'pt-BR'} onPress={() => setLocale('pt-BR')} testID="lang-pt" label="Português">
                  <Flag kind="br" />
                  <Text style={styles.cardTitle}>Português</Text>
                  <Text style={styles.cardSub}>Programa de leitura · beta</Text>
                </PickCard>
              </View>
              <Text style={styles.cardSub}>{uiFr ? 'Le wolof arrive : il demande des voix enregistrées et une relecture par des enseignants wolophones.' : 'Wolof is coming: it needs recorded voices and review by Wolof-speaking teachers.'}</Text>
            </Rise>
          )}

          {step === 'goal' && (
            <Rise key="goal" style={styles.section}>
              <Text style={styles.h1} accessibilityRole="header">{t(T.goal)}</Text>
              <View style={styles.row}>
                <PickCard selected={goal === 'reading'} onPress={() => setGoal('reading')} testID="goal-reading" label={t(T.reading)}>
                  <BookArt />
                  <Text style={styles.cardTitle}>{t(T.reading)}</Text>
                  <Text style={styles.cardSub}>{t(T.readingSub)}</Text>
                </PickCard>
                <PickCard selected={goal === 'math'} onPress={() => setGoal('math')} testID="goal-math" label={t(T.math)}>
                  <BlocksArt />
                  <Text style={styles.cardTitle}>{t(T.math)}</Text>
                  <Text style={styles.cardSub}>{t(T.mathSub)}</Text>
                </PickCard>
              </View>
              <Text style={styles.lead}>{t(T.warmup)}</Text>
            </Rise>
          )}

          {step === 'handoff' && (
            <Rise key="handoff" style={styles.slide}>
              <View style={styles.leonStage}>
                <View style={[styles.sun, { backgroundColor: '#FFE7A8' }]} />
                <Teacher identity={DEFAULT_IDENTITY} pose="celebrate" size={180} />
              </View>
              <Text style={styles.h1} accessibilityRole="header">{t(T.ready)}</Text>
              <Text style={styles.lead}>
                {uiFr
                  ? `Donnez maintenant le téléphone à ${display}. ${childName || 'Votre enfant'} va choisir à quoi ressemble Léon, puis jouer une petite minute.`
                  : `Now hand the phone to ${display}. ${childName || 'They'} will choose how Leon looks, then play a one-minute warm-up game.`}
              </Text>
            </Rise>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        {step === 'intro' && (
          <>
            <Dots count={3} index={slide} />
            <View style={styles.footerRow}>
              <Button title={t(T.skip)} kind="quiet" onPress={() => setStep('gate')} testID="intro-skip" />
              <Button title={slide < 2 ? t(T.next) : t(T.setUp)} onPress={() => (slide < 2 ? setSlide(slide + 1) : setStep('gate'))} testID="intro-next" />
            </View>
          </>
        )}
        {step === 'child' && <Button title={t(T.continue)} onPress={() => setStep('goal')} testID="child-continue" />}
        {step === 'goal' && <Button title={t(T.continue)} onPress={() => setStep('handoff')} testID="goal-start" />}
        {step === 'handoff' && <Button title={t(T.go)} onPress={handoff} disabled={busy} testID="handoff-go" />}
      </View>
    </Screen>
  );
}

/* ------------------------------- pieces ---------------------------------- */

function PickCard({ selected, onPress, children, testID, label }: { selected: boolean; onPress: () => void; children: React.ReactNode; testID: string; label: string }) {
  return (
    <Squish onPress={onPress} haptic="select" selected={selected} label={label} testID={testID} style={[styles.pick, shadow.card, selected && styles.pickOn]}>
      {children}
      <View style={[styles.check, selected && styles.checkOn]}>{selected && <CheckMark />}</View>
    </Squish>
  );
}

function ToggleCard({ title, sub, value, onChange, label }: { title: string; sub: string; value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <View style={[styles.card, shadow.card, styles.toggleRow]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.toggleTitle}>{title}</Text>
        <Text style={styles.small}>{sub}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: colors.meadowDeep, false: '#CBD5E4' }} thumbColor="#FFFFFF" />
    </View>
  );
}

function BackArrow() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Path d="M14 4l-7 7 7 7" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

function CheckMark() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Path d="M3 8.5l3 3 7-7" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.l, paddingTop: space.s, justifyContent: 'space-between' },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  scroll: { padding: space.xl, paddingBottom: space.l, gap: space.l, flexGrow: 1 },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.m },
  art: { height: 240, alignItems: 'center', justifyContent: 'center' },
  leonStage: { alignItems: 'center', justifyContent: 'flex-end', height: 230, width: 240 },
  sun: { position: 'absolute', top: 10, width: 190, height: 190, borderRadius: 95, backgroundColor: '#FFF1C7' },
  section: { gap: space.m },
  h1: { fontFamily: fonts.displayBold, fontSize: 32, lineHeight: 38, color: colors.ink, textAlign: 'left' },
  lead: { fontFamily: fonts.body, fontSize: 17, lineHeight: 26, color: colors.inkSoft, maxWidth: 520 },
  card: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.l },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  rowText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 22, color: colors.ink },
  li: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.inkSoft, marginTop: 4 },
  label: { fontFamily: fonts.display, fontSize: 18, color: colors.ink, marginBottom: space.s },
  link: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.consonant, textDecorationLine: 'underline' },
  detailsBtn: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  input: { fontFamily: fonts.display, fontSize: 24, backgroundColor: colors.paper, borderRadius: radius.m, paddingHorizontal: 18, minHeight: 60, color: colors.ink, borderWidth: 2, borderColor: '#D6E6F5' },
  row: { flexDirection: 'row', gap: space.m },
  pick: { flex: 1, alignItems: 'center', paddingVertical: space.l, paddingHorizontal: space.m, borderRadius: radius.l, backgroundColor: colors.paper, borderWidth: 3, borderColor: 'transparent', gap: 4, minHeight: 150 },
  pickOn: { borderColor: colors.marigold, backgroundColor: '#FFFBEF' },
  cardTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.ink, marginTop: 4 },
  cardSub: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  check: { position: 'absolute', top: 10, right: 10, width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#D6E6F5', alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.marigoldDeep, borderColor: colors.marigoldDeep },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  toggleTitle: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 22, color: colors.ink },
  footer: { paddingHorizontal: space.xl, paddingBottom: space.l, paddingTop: space.s, gap: space.m },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
