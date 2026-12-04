import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { inventory, programmeFor } from '@/core/curriculum/programme';
import { generatedCounts } from '@/core/curriculum/generated-books';
import { openBooks } from '@/core/library/open-books';
import { DEFAULT_IDENTITY, type Household } from '@/core/memory/schema';
import { formatTime, REMINDER_TIMES } from '@/core/parent/reminder';
import { PRIVACY_POLICY_VERSION } from '@/core/safety/privacy-policy';
import { tr, type AgeBand, type Locale } from '@/core/types';
import { markGrownUp } from '@/services/grownUp';
import { remindersAvailable, setReminder } from '@/services/reminder';
import { speak, stopSpeaking } from '@/services/voice';
import { store, useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import { Bubble, Button, Screen, Squish } from '@/ui/components';
import { Rise } from '@/ui/motion';
import { BlocksArt, BookArt, Cupcake, Flag, ProgressBar, SmallIcon, type RowIcon } from '@/ui/onboarding';
import { ParentGate } from '@/ui/ParentGate';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * Grown-up onboarding, built on Duolingo's opening (D-050): one question per
 * screen, the mascot asks it in a speech bubble, a progress bar on top, a big
 * Continue button at the bottom, the first lesson before anything else is
 * asked of the family, and the offer only after that lesson.
 *
 *   course → heard from → why → grown-up check → privacy → who → level →
 *   start with → daily goal → the plan → reminder → hand-off
 *   → the child's studio → first lesson (placement, or the very start for a
 *   beginner) → /first-steps (hand back, results, save, LEON Plus).
 *
 * What we deliberately do not copy: streak commitments, loss-based nudges and
 * any purchase prompt a child could see (non-negotiable 7, App Store 1.3).
 * Every answer stays on the device.
 */

type Step = 'course' | 'source' | 'why' | 'gate' | 'privacy' | 'child' | 'level' | 'subject' | 'daily' | 'plan' | 'reminder' | 'handoff';
const FLOW: Step[] = ['course', 'source', 'why', 'gate', 'privacy', 'child', 'level', 'subject', 'daily', 'plan', 'reminder', 'handoff'];
// A second child: the family already agreed to the notice.
const FLOW_MORE: Step[] = ['course', 'child', 'level', 'subject', 'handoff'];

type L4 = { en: string; fr: string; es: string; pt: string };
type Onb = NonNullable<Household['onboarding']>;

const SOURCES: { id: NonNullable<Onb['heardFrom']>; t: L4 }[] = [
  { id: 'family', t: { en: 'Friends or family', fr: 'Amis ou famille', es: 'Amigos o familia', pt: 'Amigos ou família' } },
  { id: 'school', t: { en: 'School or a teacher', fr: 'L’école ou un enseignant', es: 'El colegio o un docente', pt: 'A escola ou um professor' } },
  { id: 'store', t: { en: 'App Store or Google Play', fr: 'App Store ou Google Play', es: 'App Store o Google Play', pt: 'App Store ou Google Play' } },
  { id: 'social', t: { en: 'Social media', fr: 'Réseaux sociaux', es: 'Redes sociales', pt: 'Redes sociais' } },
  { id: 'search', t: { en: 'A web search', fr: 'Une recherche sur le web', es: 'Una búsqueda web', pt: 'Uma busca na web' } },
  { id: 'other', t: { en: 'Somewhere else', fr: 'Ailleurs', es: 'Otro sitio', pt: 'Outro lugar' } },
];
const WHYS: { id: NonNullable<Onb['why']>; t: L4 }[] = [
  { id: 'school', t: { en: 'Get ready for school', fr: 'Se préparer pour l’école', es: 'Prepararse para el colegio', pt: 'Se preparar para a escola' } },
  { id: 'confidence', t: { en: 'Read with more confidence', fr: 'Lire avec plus d’assurance', es: 'Leer con más confianza', pt: 'Ler com mais confiança' } },
  { id: 'books', t: { en: 'Love books and stories', fr: 'Aimer les livres et les histoires', es: 'Disfrutar de los libros', pt: 'Gostar de livros e histórias' } },
  { id: 'language', t: { en: 'Learn in a second language', fr: 'Apprendre dans une deuxième langue', es: 'Aprender en otro idioma', pt: 'Aprender em outra língua' } },
  { id: 'fun', t: { en: 'Just for fun', fr: 'Pour le plaisir', es: 'Por diversión', pt: 'Por diversão' } },
];
const LEVELS: { id: NonNullable<Onb['level']>; t: L4; sub: L4 }[] = [
  { id: 'new', t: { en: 'Just starting', fr: 'Il débute', es: 'Empieza de cero', pt: 'Está começando' }, sub: { en: 'Leon starts at the very first sound', fr: 'Léon commence au tout premier son', es: 'Leon empieza por el primer sonido', pt: 'Leon começa pelo primeiro som' } },
  { id: 'letters', t: { en: 'Knows some letters', fr: 'Connaît des lettres', es: 'Conoce algunas letras', pt: 'Conhece algumas letras' }, sub: { en: 'A one-minute game finds the right start', fr: 'Un jeu d’une minute trouve le bon départ', es: 'Un juego de un minuto busca el punto de partida', pt: 'Um jogo de um minuto acha o ponto de partida' } },
  { id: 'words', t: { en: 'Reads short words', fr: 'Lit des petits mots', es: 'Lee palabras cortas', pt: 'Lê palavras curtas' }, sub: { en: 'A one-minute game finds the right start', fr: 'Un jeu d’une minute trouve le bon départ', es: 'Un juego de un minuto busca el punto de partida', pt: 'Um jogo de um minuto acha o ponto de partida' } },
  { id: 'sentences', t: { en: 'Reads sentences', fr: 'Lit des phrases', es: 'Lee frases', pt: 'Lê frases' }, sub: { en: 'A one-minute game finds the right start', fr: 'Un jeu d’une minute trouve le bon départ', es: 'Un juego de un minuto busca el punto de partida', pt: 'Um jogo de um minuto acha o ponto de partida' } },
];
const GOALS: { min: number; t: L4 }[] = [
  { min: 5, t: { en: 'Gentle', fr: 'Tranquille', es: 'Suave', pt: 'Tranquilo' } },
  { min: 10, t: { en: 'Regular', fr: 'Régulier', es: 'Regular', pt: 'Regular' } },
  { min: 15, t: { en: 'Keen', fr: 'Motivé', es: 'Con ganas', pt: 'Animado' } },
  { min: 20, t: { en: 'Very keen', fr: 'Très motivé', es: 'Con muchas ganas', pt: 'Muito animado' } },
];
const COURSES: { locale: Locale; flag: 'us' | 'fr' | 'es' | 'br'; name: string; id: string }[] = [
  { locale: 'en-US', flag: 'us', name: 'English', id: 'lang-en' },
  { locale: 'fr-FR', flag: 'fr', name: 'Français', id: 'lang-fr' },
  { locale: 'es-ES', flag: 'es', name: 'Español', id: 'lang-es' },
  { locale: 'pt-BR', flag: 'br', name: 'Português', id: 'lang-pt' },
];

export default function Setup() {
  const { household, saveHousehold, createLearner, track } = useLeon();
  // Decided once: saving consent mid-flow must not switch to the short flow.
  const [more] = useState(() => !!household.consent);
  const flow = more ? FLOW_MORE : FLOW;
  const [step, setStep] = useState<Step>('course');
  const [ui, setUi] = useState<Locale>(() => deviceLocale());
  const [course, setCourse] = useState<Locale | null>(null);
  const [heardFrom, setHeardFrom] = useState<Onb['heardFrom']>();
  const [why, setWhy] = useState<Onb['why']>();
  const [voiceProcessing, setVoiceProcessing] = useState(true);
  const [cloudAI, setCloudAI] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState<AgeBand>('4-5');
  const [level, setLevel] = useState<Onb['level']>();
  const [subject, setSubject] = useState<'reading' | 'math'>('reading');
  const [daily, setDaily] = useState(10);
  const [reminder, setReminderTime] = useState<{ hour: number; minute: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const T = (l: L4) => tr(ui, l);
  const childName = name.trim().slice(0, 24);
  const display = childName || T({ en: 'your child', fr: 'votre enfant', es: 'su peque', pt: 'sua criança' });
  const i = flow.indexOf(step);

  const go = (s: Step) => {
    stopSpeaking();
    track({ e: 'onboarding_step', k: s });
    setStep(s);
  };
  const next = () => go(flow[Math.min(flow.length - 1, i + 1)]!);
  const back = () => {
    if (i <= 0) return router.canGoBack() ? router.back() : router.replace('/welcome');
    const prev = flow[i - 1]!;
    // The gate is not a place to come back to.
    go(prev === 'gate' ? flow[i - 2]! : prev);
  };

  const plan = useMemo(() => {
    if (!course) return null;
    const p = programmeFor(course);
    return {
      units: p?.units.length ?? 0,
      sounds: p ? inventory(p).length : 0,
      first: p?.units.slice(0, 3).map((u) => u.graphemes.map((g) => g.g).join(' ')) ?? [],
      practice: generatedCounts()[course] ?? 0,
      open: step === 'plan' ? openBooks(course).length : 0,
    };
  }, [course, step]);

  const handoff = async () => {
    if (busy || !course) return;
    setBusy(true);
    await createLearner({ displayName: childName || tr(course, { en: 'My child', fr: 'Mon enfant', es: 'Mi peque', pt: 'Minha criança' }), ageBand: age, locale: course }, { ...DEFAULT_IDENTITY, name: course === 'fr-FR' ? 'Léon' : 'Leon' });
    // createLearner reloaded the household: start from the stored one, not this screen's copy.
    const h = await store.loadHousehold();
    if (!more) {
      await saveHousehold({
        ...h,
        settings: { ...h.settings, dailyGoal: daily, reminder: reminder ?? undefined, parentLocale: ui },
        onboarding: { heardFrom, why, level },
      });
      if (reminder) void setReminder(reminder, ui);
    }
    track({ e: 'onboarding_done' });
    router.replace({ pathname: '/studio', params: { next: 'placement', goal: subject, level: level ?? 'letters' } });
  };

  const question: Partial<Record<Step, string>> = {
    course: T({ en: 'Hi! Which language will your child learn to read in?', fr: 'Bonjour ! Dans quelle langue votre enfant va-t-il apprendre à lire ?', es: '¡Hola! ¿En qué idioma va a aprender a leer su peque?', pt: 'Oi! Em que língua sua criança vai aprender a ler?' }),
    source: T({ en: 'How did you hear about LEON?', fr: 'Comment avez-vous connu LEON ?', es: '¿Cómo conoció LEON?', pt: 'Como você conheceu o LEON?' }),
    why: T({ en: 'Why is your child learning with LEON?', fr: 'Pourquoi votre enfant apprend-il avec LEON ?', es: '¿Por qué aprende su peque con LEON?', pt: 'Por que sua criança vai aprender com o LEON?' }),
    child: T({ en: 'Who is learning with me?', fr: 'Qui va apprendre avec moi ?', es: '¿Quién va a aprender conmigo?', pt: 'Quem vai aprender comigo?' }),
    level: T({ en: `How much does ${display} read already?`, fr: `Où en est ${display} en lecture ?`, es: `¿Cuánto lee ya ${display}?`, pt: `Quanto ${display} já lê?` }),
    subject: T({ en: 'What should we start with today?', fr: 'Par quoi commence-t-on aujourd’hui ?', es: '¿Por dónde empezamos hoy?', pt: 'Por onde começamos hoje?' }),
    daily: T({ en: 'What’s your daily learning goal?', fr: 'Quel est votre objectif quotidien ?', es: '¿Cuál es su objetivo diario?', pt: 'Qual é a sua meta diária?' }),
    plan: T({ en: `Here’s ${display}’s path!`, fr: `Voici le chemin de ${display} !`, es: `¡Este es el camino de ${display}!`, pt: `Esta é a trilha de ${display}!` }),
    reminder: T({ en: 'Shall I remind you each day?', fr: 'Je vous fais un petit rappel chaque jour ?', es: '¿Le recuerdo cada día?', pt: 'Quer um lembrete por dia?' }),
  };

  const canContinue: Partial<Record<Step, boolean>> = { course: !!course, why: !!why, level: !!level, child: true, subject: true, daily: true, plan: true };

  return (
    <Screen tint={colors.skyHigh}>
      <View style={styles.header}>
        <Squish onPress={back} label={T({ en: 'Back', fr: 'Retour', es: 'Atrás', pt: 'Voltar' })} style={styles.round} testID="setup-back">
          <BackArrow />
        </Squish>
        <View style={{ flex: 1 }}>
          <ProgressBar value={(i + 1) / flow.length} label={T({ en: 'Setup progress', fr: 'Progression', es: 'Progreso', pt: 'Progresso' })} />
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" tabIndex={0} accessibilityLabel={question[step] ?? T({ en: 'Setup', fr: 'Configuration', es: 'Configuración', pt: 'Configuração' })}>
          <Ask text={question[step]} id={step} />

          {step === 'course' && (
            <Rise key="course" style={styles.list}>
              {COURSES.map((c) => (
                <Option
                  key={c.locale}
                  selected={course === c.locale}
                  onPress={() => {
                    setCourse(c.locale);
                    setUi(c.locale);
                    void speak(tr(c.locale, { en: 'English!', fr: 'Français !', es: '¡Español!', pt: 'Português!' }), { locale: c.locale });
                  }}
                  testID={c.id}
                  label={c.name}
                  icon={<Flag kind={c.flag} size={40} />}
                />
              ))}
            </Rise>
          )}

          {step === 'source' && (
            <Rise key="source" style={styles.list}>
              {SOURCES.map((s) => (
                <Option key={s.id} selected={heardFrom === s.id} onPress={() => setHeardFrom(s.id)} testID={`source-${s.id}`} label={T(s.t)} />
              ))}
              <Text style={styles.small}>{T({ en: 'Stays on this device. It only helps the family see how they found LEON; nothing is sent.', fr: 'Reste sur cet appareil. Rien n’est envoyé.', es: 'Se queda en este dispositivo. No se envía nada.', pt: 'Fica neste aparelho. Nada é enviado.' })}</Text>
            </Rise>
          )}

          {step === 'why' && (
            <Rise key="why" style={styles.list}>
              {WHYS.map((w) => (
                <Option key={w.id} selected={why === w.id} onPress={() => setWhy(w.id)} testID={`why-${w.id}`} label={T(w.t)} />
              ))}
            </Rise>
          )}

          {step === 'gate' && (
            <Rise key="gate">
              <ParentGate
                onPass={() => {
                  markGrownUp();
                  next();
                }}
                locale={ui}
              />
            </Rise>
          )}

          {step === 'privacy' && (
            <Rise key="privacy" style={styles.section}>
              <Text style={styles.h1} accessibilityRole="header">{T({ en: 'Your family’s data', fr: 'Les données de votre famille', es: 'Los datos de su familia', pt: 'Os dados da sua família' })}</Text>
              <View style={[styles.card, shadow.card, { gap: space.m }]}>
                {PRIVACY_ROWS.map(([icon, l]) => (
                  <View key={icon} style={styles.iconRow}>
                    <SmallIcon kind={icon} />
                    <Text style={styles.rowText}>{T(l)}</Text>
                  </View>
                ))}
              </View>
              <ToggleCard
                title={T({ en: 'Leon may listen when my child reads aloud', fr: 'Léon peut écouter mon enfant lire à voix haute', es: 'Leon puede escuchar cuando mi peque lee en voz alta', pt: 'Leon pode ouvir quando minha criança lê em voz alta' })}
                sub={T({ en: 'Optional. Every activity also works by tapping.', fr: 'Facultatif. Chaque activité marche aussi en touchant.', es: 'Opcional. Todo funciona también tocando.', pt: 'Opcional. Tudo também funciona tocando.' })}
                value={voiceProcessing}
                onChange={setVoiceProcessing}
                label="Voice processing"
              />
              <ToggleCard
                title={T({ en: 'Allow cloud AI explanations', fr: 'Autoriser les explications par IA en ligne', es: 'Permitir explicaciones de IA en línea', pt: 'Permitir explicações de IA on-line' })}
                sub={T({ en: 'Off by default. Connected mode only, through the LEON gateway. No name or recordings are sent.', fr: 'Désactivé par défaut. Mode connecté uniquement, via la passerelle LEON. Ni prénom ni enregistrement envoyé.', es: 'Desactivado por defecto. Solo en modo conectado, a través de la pasarela LEON. No se envían nombres ni grabaciones.', pt: 'Desligado por padrão. Só no modo conectado, pelo gateway do LEON. Nenhum nome ou gravação é enviado.' })}
                value={cloudAI}
                onChange={setCloudAI}
                label="Cloud AI"
              />
              <Squish onPress={() => setShowDetails(!showDetails)} haptic="select" label={T({ en: 'Read the details', fr: 'Lire les détails', es: 'Leer los detalles', pt: 'Ler os detalhes' })} style={styles.detailsBtn} testID="privacy-details">
                <Text style={styles.link}>{T({ en: 'Read the details', fr: 'Lire les détails', es: 'Leer los detalles', pt: 'Ler os detalhes' })}</Text>
              </Squish>
              {showDetails && (
                <View style={[styles.card, { gap: space.s }]}>
                  {DETAILS.map((d, k) => (
                    <Text key={k} style={styles.li}>• {T(d)}</Text>
                  ))}
                  <Squish onPress={() => router.push({ pathname: '/privacy', params: { lang: ui.slice(0, 2) } })} haptic="select" label={T({ en: 'Read the full policy', fr: 'Lire la politique complète', es: 'Leer la política completa', pt: 'Ler a política completa' })} style={styles.detailsBtn} testID="setup-open-privacy">
                    <Text style={styles.link}>{T({ en: 'Read the full policy', fr: 'Lire la politique complète', es: 'Leer la política completa', pt: 'Ler a política completa' })}</Text>
                  </Squish>
                </View>
              )}
              <Text style={styles.small}>
                {T({
                  en: `Draft notice ${PRIVACY_POLICY_VERSION}. This is a test build: do not use real children’s data until the legal review is complete.`,
                  fr: `Notice provisoire ${PRIVACY_POLICY_VERSION}. Version de test : n’utilisez pas les données réelles d’un enfant avant la revue juridique.`,
                  es: `Aviso provisional ${PRIVACY_POLICY_VERSION}. Versión de prueba: no use datos reales de niños hasta la revisión legal.`,
                  pt: `Aviso provisório ${PRIVACY_POLICY_VERSION}. Versão de teste: não use dados reais de crianças antes da revisão jurídica.`,
                })}
              </Text>
              <Button
                title={T({ en: 'I agree, continue', fr: 'J’accepte, continuer', es: 'Acepto, continuar', pt: 'Concordo, continuar' })}
                testID="consent-continue"
                onPress={async () => {
                  await saveHousehold({ ...household, consent: { parentVerifiedAt: new Date().toISOString(), noticeVersion: PRIVACY_POLICY_VERSION, voiceProcessing, cloudAI } });
                  next();
                }}
              />
            </Rise>
          )}

          {step === 'child' && (
            <Rise key="child" style={styles.section}>
              <View>
                <Text style={styles.label}>{T({ en: 'First name or nickname', fr: 'Prénom ou surnom', es: 'Nombre o apodo', pt: 'Nome ou apelido' })}</Text>
                <TextInput value={name} onChangeText={setName} style={styles.input} placeholder={T({ en: 'e.g. Sam', fr: 'ex. Mila', es: 'p. ej. Lucía', pt: 'ex.: Bia' })} placeholderTextColor="#9AA3C4" accessibilityLabel={T({ en: 'First name or nickname', fr: 'Prénom ou surnom', es: 'Nombre o apodo', pt: 'Nome ou apelido' })} testID="child-name" maxLength={24} returnKeyType="done" />
                <Text style={styles.small}>{T({ en: 'Optional. It stays on this device.', fr: 'Facultatif. Il reste sur cet appareil.', es: 'Opcional. Se queda en este dispositivo.', pt: 'Opcional. Fica neste aparelho.' })}</Text>
              </View>
              <View>
                <Text style={styles.label}>{T({ en: 'How old?', fr: 'Quel âge ?', es: '¿Qué edad tiene?', pt: 'Quantos anos?' })}</Text>
                <View style={styles.row}>
                  {(['4-5', '6-7'] as AgeBand[]).map((a) => (
                    <PickCard key={a} selected={age === a} onPress={() => setAge(a)} testID={`age-${a}`} label={`${a} ${T({ en: 'years', fr: 'ans', es: 'años', pt: 'anos' })}`}>
                      <Cupcake candles={a === '4-5' ? 4 : 6} size={64} />
                      <Text style={styles.cardTitle}>{a} {T({ en: 'years', fr: 'ans', es: 'años', pt: 'anos' })}</Text>
                    </PickCard>
                  ))}
                </View>
              </View>
            </Rise>
          )}

          {step === 'level' && (
            <Rise key="level" style={styles.list}>
              {LEVELS.map((l, k) => (
                <Option key={l.id} selected={level === l.id} onPress={() => setLevel(l.id)} testID={`level-${l.id}`} label={T(l.t)} sub={T(l.sub)} icon={<Bars n={k + 1} />} />
              ))}
            </Rise>
          )}

          {step === 'subject' && (
            <Rise key="subject" style={styles.row}>
              <PickCard selected={subject === 'reading'} onPress={() => setSubject('reading')} testID="goal-reading" label={T({ en: 'Reading', fr: 'La lecture', es: 'La lectura', pt: 'A leitura' })}>
                <BookArt size={70} />
                <Text style={styles.cardTitle}>{T({ en: 'Reading', fr: 'La lecture', es: 'La lectura', pt: 'A leitura' })}</Text>
                <Text style={styles.cardSub}>{T({ en: 'sounds, letters, first words', fr: 'sons, lettres, premiers mots', es: 'sonidos, letras, primeras palabras', pt: 'sons, letras, primeiras palavras' })}</Text>
              </PickCard>
              <PickCard selected={subject === 'math'} onPress={() => setSubject('math')} testID="goal-math" label={T({ en: 'Numbers', fr: 'Les nombres', es: 'Los números', pt: 'Os números' })}>
                <BlocksArt size={70} />
                <Text style={styles.cardTitle}>{T({ en: 'Numbers', fr: 'Les nombres', es: 'Los números', pt: 'Os números' })}</Text>
                <Text style={styles.cardSub}>{T({ en: 'counting, adding', fr: 'compter, additionner', es: 'contar, sumar', pt: 'contar, somar' })}</Text>
              </PickCard>
            </Rise>
          )}

          {step === 'daily' && (
            <Rise key="daily" style={styles.list}>
              {GOALS.map((g) => (
                <Option key={g.min} selected={daily === g.min} onPress={() => setDaily(g.min)} testID={`daily-goal-${g.min}`} label={T(g.t)} right={`${g.min} min ${T({ en: 'a day', fr: 'par jour', es: 'al día', pt: 'por dia' })}`} />
              ))}
              <Text style={styles.small}>{T({ en: 'A goal, not a rule: no streaks, nothing is lost on a busy day. You can also set a time limit later in the parent space.', fr: 'Un objectif, pas une règle : pas de série à tenir, rien n’est perdu un jour chargé. Vous pourrez aussi fixer une limite de temps dans l’espace parent.', es: 'Un objetivo, no una regla: sin rachas, nada se pierde un día ocupado. También puede fijar un límite de tiempo en el espacio de familias.', pt: 'Uma meta, não uma regra: sem sequências, nada se perde num dia corrido. Você também pode definir um limite de tempo no espaço dos responsáveis.' })}</Text>
            </Rise>
          )}

          {step === 'plan' && plan && (
            <Rise key="plan" style={styles.section}>
              <View style={[styles.card, shadow.card, { gap: space.m }]} testID="setup-plan">
                <PlanRow n={plan.sounds} text={T({ en: 'letter-sounds, one at a time', fr: 'sons et lettres, un à la fois', es: 'sonidos y letras, uno a uno', pt: 'sons e letras, um de cada vez' })} />
                <PlanRow n={plan.practice} text={T({ en: 'little books that use only the letters already learnt', fr: 'petits livres avec seulement les lettres déjà apprises', es: 'libritos solo con las letras ya aprendidas', pt: 'livrinhos só com as letras já aprendidas' })} />
                <PlanRow n={plan.open} text={T({ en: 'picture books to read together (level 1 free, all levels with LEON Plus)', fr: 'albums à lire ensemble (niveau 1 gratuit, tous les niveaux avec LEON Plus)', es: 'libros ilustrados para leer juntos (nivel 1 gratis, todos con LEON Plus)', pt: 'livros ilustrados para ler juntos (nível 1 grátis, todos com o LEON Plus)' })} />
                <PlanRow n={24} text={T({ en: 'number skills, from counting to 100 to first groups', fr: 'compétences en nombres, de compter jusqu’à 100 aux premiers groupes', es: 'habilidades numéricas, de contar hasta 100 a los primeros grupos', pt: 'habilidades com números, de contar até 100 aos primeiros grupos' })} />
              </View>
              <View style={[styles.card, { gap: space.s }]}>
                <Text style={styles.label}>{T({ en: 'First steps', fr: 'Premières étapes', es: 'Primeros pasos', pt: 'Primeiros passos' })}</Text>
                {plan.first.map((g, k) => (
                  <Text key={k} style={styles.li}>
                    {k + 1}. {g}
                  </Text>
                ))}
                <Text style={styles.small}>
                  {T({ en: `${daily} minutes a day: a short warm-up, something to read, a number puzzle. Leon adapts to what ${display} finds easy or hard.`, fr: `${daily} minutes par jour : un échauffement, un peu de lecture, une énigme de nombres. Léon s’adapte à ce que ${display} trouve facile ou difficile.`, es: `${daily} minutos al día: un calentamiento, algo para leer y un reto de números. Leon se adapta a lo que ${display} encuentra fácil o difícil.`, pt: `${daily} minutos por dia: um aquecimento, algo para ler e um desafio de números. Leon se adapta ao que ${display} acha fácil ou difícil.` })}
                </Text>
              </View>
            </Rise>
          )}

          {step === 'reminder' && (
            <Rise key="reminder" style={styles.list}>
              {REMINDER_TIMES.map((t) => (
                <Option key={formatTime(t)} selected={reminder?.hour === t.hour && reminder?.minute === t.minute} onPress={() => setReminderTime(t)} testID={`remind-${formatTime(t)}`} label={formatTime(t)} />
              ))}
              <Text style={styles.small}>
                {remindersAvailable()
                  ? T({ en: 'One gentle note a day for you, never for your child. Change or stop it any time in the parent space.', fr: 'Une petite note par jour pour vous, jamais pour l’enfant. Modifiable à tout moment dans l’espace parent.', es: 'Una nota amable al día para usted, nunca para su peque. Puede cambiarla en el espacio de familias.', pt: 'Uma nota gentil por dia para você, nunca para a criança. Mude quando quiser no espaço dos responsáveis.' })
                  : T({ en: 'Reminders work in the phone app; in this browser preview the choice is only saved.', fr: 'Les rappels fonctionnent dans l’application du téléphone ; dans cet aperçu, le choix est seulement enregistré.', es: 'Los recordatorios funcionan en la app del teléfono; aquí solo se guarda la elección.', pt: 'Os lembretes funcionam no app do telefone; aqui a escolha só é salva.' })}
              </Text>
            </Rise>
          )}

          {step === 'handoff' && (
            <Rise key="handoff" style={styles.slide}>
              <View style={styles.leonStage}>
                <View style={[styles.sun, { backgroundColor: '#FFE7A8' }]} />
                <Teacher identity={DEFAULT_IDENTITY} pose="celebrate" size={180} />
              </View>
              <Text style={styles.h1} accessibilityRole="header">{T({ en: 'All set!', fr: 'C’est prêt !', es: '¡Todo listo!', pt: 'Tudo pronto!' })}</Text>
              <Text style={styles.lead}>
                {T({
                  en: `Now hand the phone to ${display}. They will choose how Leon looks, then do their first lesson. Then Leon will give the phone back to you.`,
                  fr: `Donnez maintenant le téléphone à ${display}. Il ou elle va choisir à quoi ressemble Léon, puis faire sa première leçon. Ensuite, Léon vous rendra la main.`,
                  es: `Ahora dé el teléfono a ${display}. Elegirá cómo es Leon y hará su primera lección. Después, Leon le devolverá el teléfono a usted.`,
                  pt: `Agora entregue o telefone para ${display}. Vai escolher como o Leon é e fazer a primeira lição. Depois, o Leon devolve o telefone para você.`,
                })}
              </Text>
            </Rise>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        {step === 'source' && <Button title={T({ en: 'Skip', fr: 'Passer', es: 'Omitir', pt: 'Pular' })} kind="quiet" onPress={next} testID="setup-skip" />}
        {step === 'reminder' && (
          <Button
            title={T({ en: 'Not now', fr: 'Pas maintenant', es: 'Ahora no', pt: 'Agora não' })}
            kind="quiet"
            onPress={() => {
              setReminderTime(null);
              next();
            }}
            testID="setup-skip"
          />
        )}
        {step !== 'gate' && step !== 'privacy' && step !== 'handoff' && (
          <Button title={T({ en: 'Continue', fr: 'Continuer', es: 'Continuar', pt: 'Continuar' })} onPress={next} disabled={step === 'source' ? !heardFrom : step === 'reminder' ? !reminder : canContinue[step] === false} testID="setup-continue" />
        )}
        {step === 'handoff' && <Button title={T({ en: 'Let’s go!', fr: 'C’est parti !', es: '¡Vamos!', pt: 'Vamos lá!' })} onPress={handoff} disabled={busy} testID="handoff-go" />}
      </View>
    </Screen>
  );
}

function deviceLocale(): Locale {
  const l = (Intl.DateTimeFormat().resolvedOptions().locale || 'en').slice(0, 2);
  return l === 'fr' ? 'fr-FR' : l === 'es' ? 'es-ES' : l === 'pt' ? 'pt-BR' : 'en-US';
}

const PRIVACY_ROWS: [RowIcon, L4][] = [
  ['device', { en: 'Progress stays on this device', fr: 'La progression reste sur cet appareil', es: 'El progreso se queda en este dispositivo', pt: 'O progresso fica neste aparelho' }],
  ['noads', { en: 'No ads, no tracking, nothing sold', fr: 'Ni pub, ni pistage, rien n’est vendu', es: 'Sin anuncios, sin rastreo, nada se vende', pt: 'Sem anúncios, sem rastreio, nada é vendido' }],
  ['mic', { en: 'Recordings are never stored', fr: 'Aucun enregistrement n’est conservé', es: 'Nunca se guardan grabaciones', pt: 'Nenhuma gravação é guardada' }],
  ['trash', { en: 'Export or delete everything, any time', fr: 'Exportez ou supprimez tout, à tout moment', es: 'Exporte o borre todo cuando quiera', pt: 'Exporte ou apague tudo quando quiser' }],
];
const DETAILS: L4[] = [
  { en: 'Stored on this device: skills, answers, what helped, lesson episodes. No audio, no raw transcripts.', fr: 'Stocké sur l’appareil : compétences, réponses, ce qui a aidé, épisodes de leçon. Pas d’audio ni de transcription brute.', es: 'Guardado en el dispositivo: habilidades, respuestas, lo que ayudó, episodios. Sin audio ni transcripciones.', pt: 'Guardado no aparelho: habilidades, respostas, o que ajudou, episódios. Sem áudio nem transcrições.' },
  { en: 'Voice: on phones and tablets, speech is recognised on the device itself. Optional cloud scoring exists only if you turn it on later.', fr: 'Voix : sur téléphone et tablette, la parole est reconnue sur l’appareil. L’évaluation en ligne n’existe que si vous l’activez plus tard.', es: 'Voz: en teléfonos y tabletas, el habla se reconoce en el propio dispositivo. La evaluación en línea solo existe si la activa más tarde.', pt: 'Voz: em celulares e tablets, a fala é reconhecida no próprio aparelho. A avaliação on-line só existe se você ativá-la depois.' },
  { en: 'Connected mode: only the level, skill and mistake go through the LEON gateway. The API key stays on the server, never in the app.', fr: 'Mode connecté : seuls le niveau, la compétence et l’erreur passent par la passerelle LEON. La clé d’API reste sur le serveur.', es: 'Modo conectado: solo el nivel, la habilidad y el error pasan por la pasarela LEON. La clave de API se queda en el servidor.', pt: 'Modo conectado: só o nível, a habilidade e o erro passam pelo gateway do LEON. A chave de API fica no servidor.' },
  { en: 'Purchases, external links and settings sit behind the grown-up check. Your child never sees a price.', fr: 'Achats, liens externes et réglages sont derrière la vérification adulte. Votre enfant ne voit jamais de prix.', es: 'Compras, enlaces externos y ajustes están tras la comprobación de adulto. Su peque nunca ve un precio.', pt: 'Compras, links externos e ajustes ficam atrás da verificação de adulto. Sua criança nunca vê um preço.' },
];

/* ------------------------------- pieces ---------------------------------- */

/** Leon asks the question in a bubble, like the owl in Duolingo's opening. */
function Ask({ text, id }: { text?: string; id: string }) {
  if (!text) return null;
  return (
    <View style={styles.ask}>
      <Teacher identity={DEFAULT_IDENTITY} pose="talk" size={92} />
      <View style={{ flex: 1 }}>
        <Bubble text={text} compact testID={`ask-${id}`} />
      </View>
    </View>
  );
}

function Option({ selected, onPress, testID, label, sub, icon, right }: { selected: boolean; onPress: () => void; testID: string; label: string; sub?: string; icon?: React.ReactNode; right?: string }) {
  return (
    <Squish onPress={onPress} haptic="select" role="radio" selected={selected} testID={testID} style={[styles.option, selected && styles.optionOn]}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={styles.optionText}>{label}</Text>
        {sub ? <Text style={styles.optionSub}>{sub}</Text> : null}
      </View>
      {right ? <Text style={styles.optionRight}>{right}</Text> : null}
    </Squish>
  );
}

function PickCard({ selected, onPress, children, testID, label }: { selected: boolean; onPress: () => void; children: React.ReactNode; testID: string; label: string }) {
  return (
    <Squish onPress={onPress} haptic="select" role="radio" selected={selected} label={label} testID={testID} style={[styles.pick, shadow.card, selected && styles.pickOn]}>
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

function PlanRow({ n, text }: { n: number; text: string }) {
  return (
    <View style={styles.iconRow}>
      <Text style={styles.planN}>{n.toLocaleString()}</Text>
      <Text style={styles.rowText}>{text}</Text>
    </View>
  );
}

function Bars({ n }: { n: number }) {
  return (
    <Svg width={30} height={26} viewBox="0 0 30 26" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[0, 1, 2, 3].map((k) => (
        <Path key={k} d={`M${3 + k * 7} 24V${18 - k * 5}`} stroke={k < n ? colors.consonant : '#D6E6F5'} strokeWidth={5} strokeLinecap="round" />
      ))}
    </Svg>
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
  header: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.l, paddingTop: space.s },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  scroll: { padding: space.l, paddingBottom: space.l, gap: space.l, flexGrow: 1 },
  ask: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s },
  list: { gap: space.s },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.m },
  leonStage: { alignItems: 'center', justifyContent: 'flex-end', height: 230, width: 240 },
  sun: { position: 'absolute', top: 10, width: 190, height: 190, borderRadius: 95, backgroundColor: '#FFF1C7' },
  section: { gap: space.m },
  h1: { fontFamily: fonts.displayBold, fontSize: 30, lineHeight: 36, color: colors.ink },
  lead: { fontFamily: fonts.body, fontSize: 17, lineHeight: 26, color: colors.inkSoft, maxWidth: 520, textAlign: 'center' },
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
  option: { flexDirection: 'row', alignItems: 'center', gap: space.m, backgroundColor: colors.paper, borderRadius: radius.l, paddingHorizontal: space.l, paddingVertical: space.m, minHeight: 60, borderWidth: 3, borderColor: '#E3EAF4' },
  optionOn: { borderColor: colors.consonant, backgroundColor: '#EEF4FF' },
  optionText: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  optionSub: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft, marginTop: 2 },
  optionRight: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.inkSoft },
  pick: { flex: 1, alignItems: 'center', paddingVertical: space.l, paddingHorizontal: space.m, borderRadius: radius.l, backgroundColor: colors.paper, borderWidth: 3, borderColor: 'transparent', gap: 4, minHeight: 150 },
  pickOn: { borderColor: colors.marigold, backgroundColor: '#FFFBEF' },
  cardTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.ink, marginTop: 4 },
  cardSub: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  check: { position: 'absolute', top: 10, right: 10, width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#D6E6F5', alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.marigoldDeep, borderColor: colors.marigoldDeep },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  toggleTitle: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 22, color: colors.ink },
  planN: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.consonant, minWidth: 64, textAlign: 'right' },
  footer: { paddingHorizontal: space.xl, paddingBottom: space.l, paddingTop: space.s, gap: space.s },
});
