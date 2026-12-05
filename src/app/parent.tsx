import { router } from 'expo-router';
import { achievements, certificate, metGraphemes, miniBook, practiceWords, tracingSheet, wordCards } from '@/core/parent/printables';
import { allows, entitlementState, hasPlus, maxProfiles, planById, planName } from '@/core/commerce/plans';
import { markGrownUp } from '@/services/grownUp';
import { bookCacheUsage, clearBookCache } from '@/services/bookCache';
import { printHtml } from '@/services/print';
import { projectSummaryPrint, worldBookPrint, worldPicturePrint, type ArtFn } from '@/core/parent/worldExport';
import { spriteSvg } from '@/ui/world/spriteSvg';
import { manageSubscriptions, restore } from '@/services/purchases';
import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import Constants from 'expo-constants';

import { getSkill, hasSkill, skillTitle } from '@/core/curriculum/skills';
import type { Household, LearnerMemory } from '@/core/memory/schema';
import type { ErrorRecord } from '@/core/memory/store';
import { DAILY_CHOICES, minutesToday } from '@/core/parent/time';
import { classSummary, isValidAlias, type ClassSummary } from '@/core/parent/school';
import { weeklyReport } from '@/core/parent/weekly';
import { metrics } from '@/core/analytics/events';
import { pilotSummary, SURVEY_QUESTIONS, type SurveyId } from '@/core/analytics/pilot';
import { chooseNextSkill, lessonLength } from '@/core/curriculum/engine';
import { garden, storyOfTheDay } from '@/core/daily/ritual';
import { canDo } from '@/core/progress/cando';
import { template as projectTemplate } from '@/core/world/build';
import { say as sayL4 } from '@/core/world/catalog';
import { evidenceLadder, RUNG_TEXT } from '@/core/world/knowledge';
import { dropInterest, interestsOf, THEME_NAMES } from '@/core/world/themes';
import { formatTime, REMINDER_TIMES } from '@/core/parent/reminder';
import { setReminder } from '@/services/reminder';
import { deleteAllClips, deleteClip, playClip } from '@/services/recorder';
import { pruneRecordings, removeRecording } from '@/core/media/recordings';
import { chapterMedals } from '@/core/progress/journey';
import { fluencySummary } from '@/core/reading/fluency';
import { LOCALES, tr, type Locale } from '@/core/types';
import * as sync from '@/services/sync';
import { store, useLeon } from '@/state/LeonContext';
import { parentT } from '@/state/parent-i18n';
import { Badge, Button, Card, Meter, Screen, Squish } from '@/ui/components';
import { ParentGate } from '@/ui/ParentGate';
import { goHome } from '@/ui/navigation';
import { colors, fonts, radius, space } from '@/ui/theme';

/**
 * Parents' space — separated behind the parental gate. It distinguishes what
 * LEON OBSERVED (answers the child gave) from what it ESTIMATES (knowledge
 * tracing probabilities), never shows time-in-app as evidence of learning,
 * and never invents statistics.
 */

// Must match server/src/gateway.ts ALLOWED_MODELS. Other providers are not implemented yet (docs/DECISIONS.md).
const MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5'] as const;

/** The parent space speaks the parent's language (chosen here), else the child's. */
function useX() {
  const { household, learner } = useLeon();
  return parentT(household.settings.parentLocale ?? learner?.profile.locale ?? 'en-US');
}

const LANG_NAMES = { 'en-US': 'English', 'fr-FR': 'Français', 'es-ES': 'Español', 'pt-BR': 'Português' } as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.s }}>
      <Text style={styles.h2}>{title}</Text>
      {children}
    </View>
  );
}

export default function Parent() {
  const { learner, learners, household, saveHousehold, saveLearner, switchLearner, deleteLearner, deleteEverything } = useLeon();
  const [open, setOpen] = useState(false);
  const [exported, setExported] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'child' | 'all' | null>(null);
  const [serverUrl, setServerUrl] = useState(household.settings.serverUrl ?? '');
  const x = useX();

  if (!open) {
    return (
      <Screen tint={colors.skyHigh}>
        <ParentGate onPass={() => { markGrownUp(); setOpen(true); }} onCancel={() => router.back()} locale={learner?.profile.locale} announce />
      </Screen>
    );
  }

  const s = household.settings;
  const setSettings = (patch: Partial<typeof s>) => saveHousehold({ ...household, settings: { ...s, ...patch } });
  const skills = learner ? Object.values(learner.skills).filter((x) => hasSkill(x.skillId)) : [];
  const episodes = learner ? [...learner.episodes].reverse().slice(0, 8) : [];
  const goal = learner?.goals.find((g) => g.id === 'focus' && !g.retractedAt)?.value;

  return (
    <Screen tint={colors.paperShade}>
      <ScrollView contentContainerStyle={styles.scroll} testID="parent-dashboard">
        <View style={styles.head}>
          <Text style={styles.h1}>{x('Parents')}</Text>
          <Button title={x('Done')} kind="secondary" onPress={goHome} testID="parent-done" />
        </View>
        <View style={styles.row} accessibilityLabel={x('Language')}>
          {LOCALES.map((l) => (
            <Squish key={l} onPress={() => setSettings({ parentLocale: l })} label={LANG_NAMES[l]} style={[styles.pill, (s.parentLocale ?? learner?.profile.locale ?? 'en-US') === l && styles.pillOn]} testID={`parent-lang-${l}`}>
              <Text style={[styles.pillText, (s.parentLocale ?? learner?.profile.locale ?? 'en-US') === l && { color: '#FFFFFF' }]}>{LANG_NAMES[l]}</Text>
            </Squish>
          ))}
        </View>

        <Section title={x('Children')}>
          <View style={styles.row}>
            {learners.map((m) => (
              <Squish key={m.profile.id} onPress={() => switchLearner(m.profile.id)} label={`${m.profile.displayName} · ${m.profile.ageBand} · ${m.profile.locale.slice(0, 2).toUpperCase()}`} style={[styles.pill, m.profile.id === learner?.profile.id && styles.pillOn]} testID={`profile-${m.profile.displayName}`}>
                <Text style={[styles.pillText, m.profile.id === learner?.profile.id && { color: '#FFFFFF' }]}>
                  {m.profile.displayName} · {m.profile.ageBand} · {m.profile.locale.slice(0, 2).toUpperCase()}
                </Text>
              </Squish>
            ))}
            <Button
              title={x('Add a child')}
              kind="secondary"
              onPress={() => (learners.length < maxProfiles(household.entitlement, new Date()) ? router.push('/setup') : router.push({ pathname: '/plus', params: { from: 'profiles' } }))}
              testID="add-child"
            />
          </View>
          {learner && <Button title={x('Change {name}’s look & voice', { name: learner.identity.name })} kind="secondary" onPress={() => router.push('/studio')} />}
        </Section>

        <PlusSection />
        {learner && <WeeklyCard learner={learner} />}
        {learner && <ProgressCard learner={learner} />}
        {learner && <WorldCard learner={learner} />}
        {learner && <ReadingAloudCard learner={learner} />}
        {learner && <ReminderCard />}
        {learner && <PilotCard learner={learner} />}

        {learner && (
          <Section title={x('What {name} is learning', { name: learner.profile.displayName })}>
            {skills.length === 0 && <Text style={styles.p}>{x('Nothing recorded yet. Progress appears here after the first lesson — LEON does not show anything it has not observed.')}</Text>}
            {skills.map((st) => {
              const def = getSkill(st.skillId);
              return (
                <Card key={st.skillId} style={{ gap: 6 }}>
                  <View style={styles.cardHead}>
                    <Text style={styles.skill}>{def.title}</Text>
                    <Badge text={x(st.status)} tone={st.status === 'mastered' ? 'ok' : st.status === 'review-due' ? 'warn' : 'info'} />
                  </View>
                  <Text style={styles.small}>{def.objective}</Text>
                  <Text style={styles.obs}>
                    {x('Observed: {a} correct on their own · {b} correct with help · {c} not yet', { a: st.independentCorrect, b: st.assistedCorrect, c: st.incorrect })}
                  </Text>
                  <Text style={styles.small}>{x('Estimate (statistical, not a test score): {p}% likely known', { p: Math.round(st.pKnown * 100) })}</Text>
                  <Meter value={st.pKnown} />
                  {Object.keys(st.errorPatterns).length > 0 && (
                    <Text style={styles.small}>{x('Patterns seen')}: {Object.entries(st.errorPatterns).map(([k, v]) => `${k.replace(/-/g, ' ')} (${v}×)`).join(', ')}</Text>
                  )}
                  {st.explanationsThatWorked.length > 0 && <Text style={styles.small}>{x('What helped')}: {st.explanationsThatWorked.join(', ').replace(/-/g, ' ')}</Text>}
                  {st.nextReviewAt && <Text style={styles.small}>{x('Next review')}: {new Date(st.nextReviewAt).toLocaleDateString()}</Text>}
                </Card>
              );
            })}
          </Section>
        )}

        {learner && episodes.length > 0 && (
          <Section title={x('Recent sessions')}>
            {episodes.map((e) => (
              <Card key={e.id} style={{ gap: 4 }}>
                <Text style={styles.skill}>{new Date(e.startedAt).toLocaleString()} · {e.completed ? x('completed') : x('stopped early')}</Text>
                <Text style={styles.small}>
                  {x('{a} on their own · {b} with help · {c} not yet · {d} unclear audio (not counted)', { a: e.summary.independentCorrect, b: e.summary.assistedCorrect, c: e.summary.incorrect, d: e.summary.uncertain })}
                </Text>
                {e.summary.struggledWith.length > 0 && <Text style={styles.small}>{x('Needed support with')}: {e.summary.struggledWith.map((x) => (hasSkill(x) ? getSkill(x).title : x)).join('; ')}</Text>}
                <Text style={styles.small}>{x('Teaching engine')}: {e.provider}</Text>
              </Card>
            ))}
          </Section>
        )}

        {learner && (
          <Section title={x('Goal')}>
            <View style={styles.row}>
              {(['reading', 'math'] as const).map((g) => (
                <Squish key={g} onPress={() => saveLearner({ ...learner, goals: store.upsertFact(learner.goals, 'focus', g, 'parent', 1, 'parent set focus') })} label={g} style={[styles.pill, goal === g && styles.pillOn]}>
                  <Text style={[styles.pillText, goal === g && { color: '#FFFFFF' }]}>{g === 'reading' ? x('Focus on reading') : x('Focus on numbers')}</Text>
                </Squish>
              ))}
            </View>
          </Section>
        )}

        <Section title={x('Teacher engine')}>
          <Card style={{ gap: space.s }}>
            <Text style={styles.p}>
              {s.mode === 'demo'
                ? x('Demo mode: lessons, assessment and memory run fully on this device with a deterministic teaching engine. No AI model is called.')
                : x('Connected mode: when a child needs another explanation, LEON asks an AI model through the LEON gateway. Every proposal is checked before it reaches the screen; assessment and memory stay on the device.')}
            </Text>
            <View style={styles.row}>
              {(['demo', 'connected'] as const).map((m) => (
                <Squish key={m} onPress={() => setSettings({ mode: m })} label={m} style={[styles.pill, s.mode === m && styles.pillOn]} testID={`mode-${m}`}>
                  <Text style={[styles.pillText, s.mode === m && { color: '#FFFFFF' }]}>{m === 'demo' ? x('Demo (offline)') : x('Connected')}</Text>
                </Squish>
              ))}
            </View>
            {s.mode === 'connected' && (
              <>
                <Text style={styles.small}>{x('Gateway URL (your LEON server; API keys live there, never in the app)')}</Text>
                <TextInput value={serverUrl} onChangeText={setServerUrl} onBlur={() => setSettings({ serverUrl: serverUrl.trim() || undefined })} style={styles.input} placeholder="https://your-gateway.example" autoCapitalize="none" />
                <View style={styles.row}>
                  {MODELS.map((m) => (
                    <Squish key={m} onPress={() => setSettings({ provider: m })} label={m} style={[styles.pill, s.provider === m && styles.pillOn]}>
                      <Text style={[styles.pillText, s.provider === m && { color: '#FFFFFF' }]}>{m}</Text>
                    </Squish>
                  ))}
                </View>
                {!household.consent?.cloudAI && <Badge text={x('Cloud AI is not allowed in your consent settings, so LEON stays on the demo engine.')} tone="warn" />}
                {household.consent && (
                  <View style={styles.toggle}>
                    <Text style={[styles.p, { flex: 1 }]}>{x('Allow cloud AI explanations')}</Text>
                    <Switch accessibilityLabel={x('Allow cloud AI explanations')} value={!!household.consent.cloudAI} onValueChange={(v) => saveHousehold({ ...household, consent: { ...household.consent!, cloudAI: v } })} />
                  </View>
                )}
              </>
            )}
          </Card>
        </Section>

        <Section title={x('Comfort')}>
          <Card style={{ gap: space.s }}>
            <View style={styles.toggle}>
              <Text style={[styles.p, { flex: 1 }]}>{x('Sound and voice')}</Text>
              <Switch accessibilityLabel={x('Sound and voice')} value={s.soundOn} onValueChange={(v) => setSettings({ soundOn: v })} />
            </View>
            <View style={styles.toggle}>
              <Text style={[styles.p, { flex: 1 }]}>{x('Reduce motion')}</Text>
              <Switch accessibilityLabel={x('Reduce motion')} value={s.reduceMotion} onValueChange={(v) => setSettings({ reduceMotion: v })} />
            </View>
            <View style={styles.toggle}>
              <Text style={[styles.p, { flex: 1 }]}>{x('Pictures for shared-reading books')}</Text>
              <Switch accessibilityLabel={x('Pictures for shared-reading books')} value={s.bookPictures !== false} onValueChange={(v) => setSettings({ bookPictures: v })} testID="book-pictures" />
            </View>
            <Text style={styles.small}>{x('Book pictures are downloaded from open libraries (African Storybook, StoryWeaver, Global Digital Library). No name or data about your child is sent. Off: the books show without pictures.')}</Text>
            <Text style={[styles.p, { marginTop: space.s }]}>{x('Daily lesson time')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {DAILY_CHOICES.map((n) => (
                <Squish key={n} onPress={() => setSettings({ dailyMinutes: n })} selected={(s.dailyMinutes ?? 0) === n} label={n ? x('{n} min', { n }) : x('No limit')} style={[styles.pill, (s.dailyMinutes ?? 0) === n && styles.pillOn]} testID={`daily-${n}`}>
                  <Text style={[styles.pillText, (s.dailyMinutes ?? 0) === n && { color: '#FFFFFF' }]}>{n ? x('{n} min', { n }) : x('No limit')}</Text>
                </Squish>
              ))}
            </View>
            <Text style={styles.small}>{x('When the time is up, Leon says goodbye kindly. Songs, books and games stay open; a grown-up can add 10 minutes.')}</Text>
            {learner && <Text style={styles.small}>{x('Today: {n} min of lessons', { n: minutesToday(learner, new Date()) })}</Text>}
            <View style={styles.toggle}>
              <Text style={[styles.p, { flex: 1 }]}>{x('A grown-up listens to read-aloud')}</Text>
              <Switch accessibilityLabel={x('A grown-up listens to read-aloud')} value={!!s.grownUpListens} onValueChange={(v) => setSettings({ grownUpListens: v })} testID="grown-up-listens" />
            </View>
            <Text style={styles.small}>{x('When on, you tap “Read it right” or “Not yet” after each word. No microphone is used.')}</Text>
            <View style={styles.row}>
              <Text style={[styles.p, { flex: 1 }]}>{x('Keep read-aloud recordings')}</Text>
              <Switch accessibilityLabel={x('Keep read-aloud recordings')} value={!!s.keepReadings} disabled={!household.consent?.voiceProcessing} onValueChange={(v) => setSettings({ keepReadings: v })} testID="keep-readings" />
            </View>
            <Text style={styles.small}>{x('Off by default. When on, your child can tap “Record me” on a book page; the recording stays on this device only (never uploaded, synced or exported) so you can listen later here. Each one is deleted after 30 days; at most 40 are kept.')}</Text>
            {!household.consent?.voiceProcessing && <Text style={styles.small}>{x('Needs voice consent.')}</Text>}
            <View style={styles.toggle}>
              <Text style={[styles.p, { flex: 1 }]}>{x('Cloud scoring of read-aloud (connected mode)')}</Text>
              <Switch accessibilityLabel={x('Cloud scoring of read-aloud (connected mode)')}
                value={!!s.cloudSpeech}
                disabled={!(s.mode === 'connected' && s.serverUrl && household.consent?.voiceProcessing && household.consent?.cloudAI)}
                onValueChange={(v) => setSettings({ cloudSpeech: v })}
                testID="cloud-speech"
              />
            </View>
            <Text style={styles.small}>{x('Off by default. When on, a 3-second recording of each read-aloud word goes to your LEON server, which asks a pronunciation service (Azure AI Speech) for word scores. Recordings are never stored. LEON decides, kindly: unclear recordings never count against your child.')}</Text>
            {!(s.mode === 'connected' && s.serverUrl) && <Text style={styles.small}>{x('Needs connected mode, voice consent and cloud consent.')}</Text>}
          </Card>
        </Section>

        <PrintSection />
        <FamilySection />
          <TeacherSection />

        <Section title={x('Privacy & data')}>
          <Card style={{ gap: space.s }}>
            <Text style={styles.p}>{x('Everything LEON knows is stored on this device. No raw conversations are kept, and no recordings unless you turn on “Keep read-aloud recordings”.')}</Text>
            <Button title={x('Read the privacy policy')} kind="secondary" onPress={() => router.push('/privacy')} testID="open-privacy" />
            <OfflineBooks />
            {learner && <Button title={x('Export this child’s data')} kind="secondary" onPress={async () => setExported(await store.exportLearner(learner.profile.id))} testID="export" />}
            {exported && (
              <ScrollView style={styles.exportBox} nestedScrollEnabled>
                <Text selectable style={styles.mono} testID="export-json">{exported}</Text>
              </ScrollView>
            )}
            {learner && (
              <Button
                title={confirm === 'child' ? x('Tap again to delete {name}’s data', { name: learner.profile.displayName }) : x('Delete {name}’s data', { name: learner.profile.displayName })}
                kind="danger"
                testID="delete-child"
                onPress={async () => {
                  if (confirm !== 'child') return setConfirm('child');
                  for (const r of learner.recordings ?? []) await deleteClip(r.id);
                  await deleteLearner(learner.profile.id);
                  setConfirm(null);
                  setExported(null);
                }}
              />
            )}
            <Button
              title={confirm === 'all' ? x('Tap again to erase everything') : x('Erase all LEON data on this device')}
              kind="danger"
              testID="delete-all"
              onPress={async () => {
                if (confirm !== 'all') return setConfirm('all');
                await deleteAllClips();
                await deleteEverything();
                router.replace('/welcome');
              }}
            />
          </Card>
        </Section>

        <Section title={x('Help')}>
          <Card>
            <Text style={styles.p}>{x('Support is not yet staffed for this test build. Please send feedback to the person who shared it with you. In demo mode LEON is a scripted teacher, not AI. In connected mode an AI model picks among LEON’s explanations and can make mistakes. LEON supports parents and teachers; it does not replace them.')}</Text>
          </Card>
          <ProblemsCard />
        </Section>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stat: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  scroll: { padding: space.l, gap: space.xl, paddingBottom: 80 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h1: { fontFamily: fonts.displayBold, fontSize: 34, color: colors.ink },
  h2: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  p: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.inkSoft },
  obs: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.ink },
  skill: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.ink, flexShrink: 1 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', gap: space.s, alignItems: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, alignItems: 'center' },
  pill: { paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: colors.paper },
  pillOn: { backgroundColor: colors.ink },
  pillText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.ink },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 44 },
  input: { fontFamily: fonts.body, fontSize: 16, backgroundColor: colors.paperShade, borderRadius: radius.s, paddingHorizontal: 12, minHeight: 46, color: colors.ink },
  exportBox: { maxHeight: 220, backgroundColor: colors.paperShade, borderRadius: radius.s, padding: space.s },
  mono: { fontFamily: 'monospace', fontSize: 11, color: colors.ink },
});

/**
 * Optional pilot study: a 3-question survey for the parent and an aggregated,
 * name-free summary the parent can read and, if they choose, share themselves.
 * The app never sends it.
 */
function PilotCard({ learner }: { learner: LearnerMemory }) {
  const { household, saveHousehold } = useLeon();
  const [show, setShow] = useState(false);
  const L = household.settings.parentLocale ?? learner.profile.locale;
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(L, l);
  const survey = household.survey ?? {};
  const answer = (id: SurveyId, v: 1 | 2 | 3 | 4 | 5) => saveHousehold({ ...household, survey: { ...survey, [id]: v, at: new Date().toISOString() } });
  const summary = JSON.stringify(pilotSummary(household.events ?? [], learner, new Date(), Constants.expoConfig?.version ?? 'unknown', survey), null, 2);
  return (
    <Section title={T({ en: 'Pilot study (optional)', fr: 'Étude pilote (facultative)', es: 'Estudio piloto (opcional)', pt: 'Estudo piloto (opcional)' })}>
      <Card style={{ gap: 8 }} testID="pilot-card">
        <Text style={styles.small}>{T({ en: 'Only if you agreed to take part in a LEON pilot. Your answers stay on this device. The summary below has no name, no answers and no dates; nothing is sent unless you share it yourself.', fr: 'Seulement si vous avez accepté de participer à un pilote LEON. Vos réponses restent sur cet appareil. Le résumé ci-dessous ne contient ni nom, ni réponse, ni date ; rien n’est envoyé sauf si vous le partagez vous-même.', es: 'Solo si aceptaste participar en un piloto de LEON. Tus respuestas se quedan en este dispositivo. El resumen no tiene nombres, respuestas ni fechas; nada se envía salvo que lo compartas tú.', pt: 'Só se você aceitou participar de um piloto do LEON. Suas respostas ficam neste aparelho. O resumo não tem nomes, respostas nem datas; nada é enviado a menos que você mesmo compartilhe.' })}</Text>
        {SURVEY_QUESTIONS.map((q) => (
          <View key={q.id} style={{ gap: 4 }}>
            <Text style={styles.p}>{tr(L, q)}</Text>
            <View style={styles.row}>
              {([1, 2, 3, 4, 5] as const).map((v) => (
                <Squish key={v} onPress={() => answer(q.id, v)} label={`${v}`} style={[styles.pill, survey[q.id] === v && styles.pillOn]} testID={`survey-${q.id}-${v}`}>
                  <Text style={[styles.pillText, survey[q.id] === v && { color: '#FFFFFF' }]}>{v}</Text>
                </Squish>
              ))}
            </View>
          </View>
        ))}
        <Text style={styles.small}>{T({ en: '1 = not at all · 5 = completely', fr: '1 = pas du tout · 5 = tout à fait', es: '1 = nada · 5 = totalmente', pt: '1 = nada · 5 = totalmente' })}</Text>
        <View style={styles.row}>
          <Button title={show ? T({ en: 'Hide summary', fr: 'Masquer le résumé', es: 'Ocultar resumen', pt: 'Ocultar resumo' }) : T({ en: 'Show summary', fr: 'Voir le résumé', es: 'Ver resumen', pt: 'Ver resumo' })} kind="secondary" onPress={() => setShow(!show)} testID="pilot-show" />
          {show && Platform.OS !== 'web' && <Button title={T({ en: 'Share…', fr: 'Partager…', es: 'Compartir…', pt: 'Compartilhar…' })} kind="quiet" onPress={() => void Share.share({ message: summary })} testID="pilot-share" />}
        </View>
        {show && <Text selectable style={styles.mono} testID="pilot-summary">{summary}</Text>}
      </Card>
    </Section>
  );
}

/** A daily reminder for the grown-up: off by default, one a day at most, on this device only. */
function ReminderCard() {
  const { household, learner, saveHousehold } = useLeon();
  const [note, setNote] = useState<string | null>(null);
  const L = household.settings.parentLocale ?? learner?.profile.locale ?? 'en-US';
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(L, l);
  const cur = household.settings.reminder;
  const choose = async (t: { hour: number; minute: number } | null) => {
    const r = await setReminder(t, L);
    if (r === 'denied') return setNote(T({ en: 'Notifications are not allowed for LEON in the phone settings.', fr: 'Les notifications ne sont pas autorisées pour LEON dans les réglages du téléphone.', es: 'Las notificaciones no están permitidas para LEON en los ajustes del teléfono.', pt: 'As notificações não estão permitidas para o LEON nos ajustes do telefone.' }));
    setNote(r === 'unavailable' ? T({ en: 'Reminders work in the phone app, not in the browser demo.', fr: 'Les rappels fonctionnent dans l’application du téléphone, pas dans la démo du navigateur.', es: 'Los recordatorios funcionan en la app del teléfono, no en la demo del navegador.', pt: 'Os lembretes funcionam no app do telefone, não na demo do navegador.' }) : null);
    await saveHousehold({ ...household, settings: { ...household.settings, reminder: t ?? undefined } });
  };
  return (
    <Section title={T({ en: 'Daily reminder', fr: 'Rappel quotidien', es: 'Recordatorio diario', pt: 'Lembrete diário' })}>
      <Card style={{ gap: 8 }} testID="reminder-card">
        <Text style={styles.small}>{T({ en: 'Off unless you turn it on. One gentle message a day for you, the grown-up — never about missed days. Scheduled on this phone only.', fr: 'Désactivé sauf si vous l’activez. Un message doux par jour pour vous, l’adulte — jamais sur les jours manqués. Programmé sur ce téléphone uniquement.', es: 'Apagado salvo que lo actives. Un mensaje amable al día para ti, el adulto, nunca sobre días perdidos. Programado solo en este teléfono.', pt: 'Desligado a menos que você ative. Uma mensagem gentil por dia para você, o adulto, nunca sobre dias perdidos. Agendado só neste telefone.' })}</Text>
        <View style={styles.row}>
          <Squish onPress={() => choose(null)} label="off" style={[styles.pill, !cur && styles.pillOn]} testID="reminder-off">
            <Text style={[styles.pillText, !cur && { color: '#FFFFFF' }]}>{T({ en: 'Off', fr: 'Désactivé', es: 'Apagado', pt: 'Desligado' })}</Text>
          </Squish>
          {REMINDER_TIMES.map((t) => {
            const on = cur?.hour === t.hour && cur?.minute === t.minute;
            return (
              <Squish key={formatTime(t)} onPress={() => choose(t)} label={formatTime(t)} style={[styles.pill, on && styles.pillOn]} testID={`reminder-${formatTime(t)}`}>
                <Text style={[styles.pillText, on && { color: '#FFFFFF' }]}>{formatTime(t)}</Text>
              </Squish>
            );
          })}
        </View>
        {note && <Text style={styles.small} testID="reminder-note">{note}</Text>}
      </Card>
    </Section>
  );
}

const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);

/**
 * What the child can do (stated concretely), what is fragile, what comes next,
 * the learning rhythm and on-device usage numbers. All derived from recorded
 * answers and events on this device; nothing is estimated beyond the BKT figures.
 */
function ProgressCard({ learner }: { learner: LearnerMemory }) {
  const { household, saveHousehold } = useLeon();
  const L = household.settings.parentLocale ?? learner.profile.locale;
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(L, l);
  const now = new Date();
  const states = Object.values(learner.skills).filter((st) => hasSkill(st.skillId));
  const mastered = states.filter((st) => st.status === 'mastered' || st.status === 'review-due');
  const fragile = states.filter((st) => st.status === 'learning' && (st.incorrect > 0 || st.pKnown < 0.6));
  const due = states.filter((st) => st.status === 'review-due');
  const aim = household.settings.weeklyAim ?? 3;
  const g = garden(learner, now, aim);
  const m = metrics(household.events ?? [], learner, now);
  const nexts = (['reading', 'math'] as const).map((sub) => chooseNextSkill(learner, sub)).filter((n) => n.reason !== 'all-mastered');
  const yes = (b: boolean | null) => (b === null ? T({ en: 'not yet known', fr: 'pas encore connu', es: 'aún no se sabe', pt: 'ainda não se sabe' }) : b ? '✓' : '—');
  return (
    <Section title={T({ en: 'Progress', fr: 'Progrès', es: 'Progreso', pt: 'Progresso' })}>
      <Card style={{ gap: 8 }} testID="progress-card">
        <Text style={styles.skill}>{T({ en: `What ${learner.profile.displayName} can do`, fr: `Ce que ${learner.profile.displayName} sait faire`, es: `Lo que ${learner.profile.displayName} sabe hacer`, pt: `O que ${learner.profile.displayName} sabe fazer` })}</Text>
        {mastered.length === 0 ? (
          <Text style={styles.small}>{T({ en: 'Nothing mastered yet. A skill counts as mastered only after several correct answers given without help.', fr: 'Rien de maîtrisé pour l’instant. Une compétence n’est maîtrisée qu’après plusieurs bonnes réponses données sans aide.', es: 'Nada dominado todavía. Una habilidad cuenta como dominada solo tras varias respuestas correctas sin ayuda.', pt: 'Nada dominado ainda. Uma habilidade só conta como dominada após várias respostas certas sem ajuda.' })}</Text>
        ) : (
          mastered.slice(-8).map((st) => <Text key={st.skillId} style={styles.p} testID="parent-can-do">• {canDo(st.skillId, L)}</Text>)
        )}
        {mastered.length > 8 && <Text style={styles.small}>+{mastered.length - 8}</Text>}
        {(fragile.length > 0 || due.length > 0) && (
          <>
            <Text style={styles.skill}>{T({ en: 'Needs a little more practice', fr: 'À consolider', es: 'Necesita un poco más de práctica', pt: 'Precisa de um pouco mais de prática' })}</Text>
            {fragile.slice(0, 4).map((st) => <Text key={st.skillId} style={styles.small}>• {skillTitle(st.skillId, L)}</Text>)}
            {due.slice(0, 4).map((st) => <Text key={st.skillId} style={styles.small}>• {skillTitle(st.skillId, L)} — {T({ en: 'due for review (it comes back in the warm-up)', fr: 'à revoir (revient dans l’échauffement)', es: 'toca repasar (vuelve en el calentamiento)', pt: 'hora de revisar (volta no aquecimento)' })}</Text>)}
          </>
        )}
        {nexts.length > 0 && (
          <>
            <Text style={styles.skill}>{T({ en: 'Next goals', fr: 'Prochains objectifs', es: 'Próximos objetivos', pt: 'Próximos objetivos' })}</Text>
            {nexts.map((n) => <Text key={n.skillId} style={styles.small}>• {skillTitle(n.skillId, L)}</Text>)}
          </>
        )}
        <Text style={styles.small} testID="medals-summary">{T({ en: `Chapter medals: ${chapterMedals(learner, 'reading').length} in reading, ${chapterMedals(learner, 'math').length} in numbers (a medal = every skill of the chapter mastered).`, fr: `Médailles de chapitre : ${chapterMedals(learner, 'reading').length} en lecture, ${chapterMedals(learner, 'math').length} en nombres (une médaille = toutes les compétences du chapitre maîtrisées).`, es: `Medallas de capítulo: ${chapterMedals(learner, 'reading').length} en lectura, ${chapterMedals(learner, 'math').length} en números (una medalla = todas las habilidades del capítulo dominadas).`, pt: `Medalhas de capítulo: ${chapterMedals(learner, 'reading').length} em leitura, ${chapterMedals(learner, 'math').length} em números (uma medalha = todas as habilidades do capítulo dominadas).` })}</Text>
        <Text style={styles.skill}>{T({ en: 'Learning rhythm', fr: 'Rythme', es: 'Ritmo', pt: 'Ritmo' })}</Text>
        {lessonLength(learner, now).reason === 'shorter-after-stops' && <Text style={styles.small} testID="shorter-lessons">{T({ en: 'Lessons are shorter for now (3 questions): two recent lessons were stopped early. They go back to the usual length after two finished lessons.', fr: 'Les leçons sont plus courtes pour l’instant (3 questions) : deux leçons récentes ont été arrêtées avant la fin. Elles reprennent leur longueur habituelle après deux leçons terminées.', es: 'Las lecciones son más cortas por ahora (3 preguntas): dos lecciones recientes se detuvieron antes. Vuelven a su duración habitual tras dos lecciones terminadas.', pt: 'As lições estão mais curtas por enquanto (3 perguntas): duas lições recentes foram interrompidas. Voltam ao tamanho normal após duas lições concluídas.' })}</Text>}
        <Text style={styles.small} testID="garden-summary">{T({ en: `${g.thisWeek} learning days this week (family aim: ${aim}) · ${g.total} in total. A missed day is never lost or punished.`, fr: `${g.thisWeek} jours d’apprentissage cette semaine (objectif de la famille : ${aim}) · ${g.total} au total. Un jour sans n’est jamais perdu ni puni.`, es: `${g.thisWeek} días de aprendizaje esta semana (meta familiar: ${aim}) · ${g.total} en total. Un día sin aprender nunca se pierde ni se castiga.`, pt: `${g.thisWeek} dias de aprendizado nesta semana (meta da família: ${aim}) · ${g.total} no total. Um dia sem aprender nunca é perdido nem punido.` })}</Text>
        <View style={styles.row}>
          {[2, 3, 4, 5].map((n) => (
            <Squish key={n} onPress={() => saveHousehold({ ...household, settings: { ...household.settings, weeklyAim: n } })} label={`${n}`} style={[styles.pill, aim === n && styles.pillOn]} testID={`aim-${n}`}>
              <Text style={[styles.pillText, aim === n && { color: '#FFFFFF' }]}>{T({ en: `${n} days/week`, fr: `${n} j/sem.`, es: `${n} días/sem.`, pt: `${n} dias/sem.` })}</Text>
            </Squish>
          ))}
        </View>
        <Text style={styles.skill}>{T({ en: 'Usage on this device', fr: 'Utilisation sur cet appareil', es: 'Uso en este dispositivo', pt: 'Uso neste aparelho' })}</Text>
        <Text style={styles.small} testID="usage-metrics">
          {T({ en: 'Days with real learning (last 28 days)', fr: 'Jours d’apprentissage réel (28 derniers jours)', es: 'Días de aprendizaje real (últimos 28 días)', pt: 'Dias de aprendizado real (últimos 28 dias)' })}: {m.realLearningDays28}
          {'\n'}{T({ en: 'Active days (last 7)', fr: 'Jours actifs (7 derniers)', es: 'Días activos (últimos 7)', pt: 'Dias ativos (últimos 7)' })}: {m.activeDaysLast7}
          {'\n'}{T({ en: 'Activities finished', fr: 'Activités terminées', es: 'Actividades terminadas', pt: 'Atividades concluídas' })}: {pct(m.completionRate)}
          {'\n'}{T({ en: 'Extra activities chosen after the daily path', fr: 'Activités en plus choisies après le parcours du jour', es: 'Actividades extra elegidas tras el camino del día', pt: 'Atividades extras escolhidas após o caminho do dia' })}: {m.voluntaryExtras}
          {'\n'}{T({ en: 'Mastered skills still remembered', fr: 'Compétences maîtrisées toujours retenues', es: 'Habilidades dominadas aún recordadas', pt: 'Habilidades dominadas ainda lembradas' })}: {m.stillRemembered.kept}/{m.stillRemembered.ofMastered}
          {'\n'}{T({ en: 'Came back on day 1 / 7 / 30', fr: 'Revenu au jour 1 / 7 / 30', es: 'Volvió el día 1 / 7 / 30', pt: 'Voltou no dia 1 / 7 / 30' })}: {yes(m.retention.d1)} · {yes(m.retention.d7)} · {yes(m.retention.d30)}
        </Text>
        <Text style={styles.small}>{T({ en: 'These numbers are counted on this device only. They contain no names, answers or recordings, and are never sent anywhere.', fr: 'Ces chiffres sont comptés sur cet appareil uniquement. Ils ne contiennent ni nom, ni réponse, ni enregistrement, et ne sont jamais envoyés.', es: 'Estas cifras se cuentan solo en este dispositivo. No contienen nombres, respuestas ni grabaciones y nunca se envían.', pt: 'Estes números são contados só neste aparelho. Não contêm nomes, respostas nem gravações e nunca são enviados.' })}</Text>
        <Button title={T({ en: 'Delete usage numbers', fr: 'Effacer ces chiffres', es: 'Borrar estas cifras', pt: 'Apagar estes números' })} kind="quiet" onPress={() => saveHousehold({ ...household, events: [] })} testID="delete-usage" />
      </Card>
    </Section>
  );
}

/**
 * The evidence ladder and the child's world (D-074): what each skill has
 * really shown, from introduced to used in a new situation, plus projects
 * finished and the interests the child chose. Observed data only.
 */
function WorldCard({ learner }: { learner: LearnerMemory }) {
  const { household, saveLearner } = useLeon();
  const L = household.settings.parentLocale ?? learner.profile.locale;
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(L, l);
  const practised = Object.values(learner.skills)
    .filter((st) => hasSkill(st.skillId) && st.attempts > 0)
    .sort((a, b) => (b.lastPracticedAt ?? '').localeCompare(a.lastPracticedAt ?? ''))
    .slice(0, 8);
  const w = learner.world;
  const done = (w?.projects ?? []).filter((p) => p.doneAt);
  const helped = (w?.done ?? []).filter((d) => d.outcome !== 'not-yet');
  const alone = helped.filter((d) => d.outcome === 'independent').length;
  const likes = interestsOf(learner);
  return (
    <Section title={T({ en: 'What each skill has shown', fr: 'Ce que chaque compétence a montré', es: 'Lo que cada habilidad ha mostrado', pt: 'O que cada habilidade mostrou' })}>
      <Card style={{ gap: 8 }} testID="world-card">
        <Text style={styles.small}>{T({ en: 'Each step is counted from real answers: in lessons, and when the skill is used in the child’s world (helping a friend with a count, reading a sign). Help from Leon is shown as help.', fr: 'Chaque étape vient de vraies réponses : en leçon, et quand la compétence sert dans le monde de l’enfant (aider un ami à compter, lire un panneau). L’aide de Léon est comptée comme une aide.', es: 'Cada paso sale de respuestas reales: en las lecciones y cuando la habilidad se usa en el mundo del niño (ayudar a contar, leer un letrero). La ayuda de Leon cuenta como ayuda.', pt: 'Cada etapa vem de respostas reais: nas lições e quando a habilidade é usada no mundo da criança (ajudar a contar, ler uma placa). A ajuda do Leon conta como ajuda.' })}</Text>
        {practised.length === 0 && <Text style={styles.small}>{T({ en: 'Nothing practised yet.', fr: 'Rien de pratiqué pour l’instant.', es: 'Nada practicado todavía.', pt: 'Nada praticado ainda.' })}</Text>}
        {practised.map((st) => {
          const rungs = evidenceLadder(learner, st.skillId);
          return (
            <View key={st.skillId} testID="evidence-row">
              <Text style={styles.p}>{skillTitle(st.skillId, L)}</Text>
              <Text style={styles.small}>{rungs.map((r) => `✓ ${tr(L, RUNG_TEXT[r])}`).join('   ')}</Text>
            </View>
          );
        })}
        <Text style={styles.skill}>{T({ en: 'In the child’s world', fr: 'Dans le monde de l’enfant', es: 'En el mundo del niño', pt: 'No mundo da criança' })}</Text>
        <Text style={styles.small} testID="world-summary">
          {T({ en: `Friends helped: ${helped.length} (${alone} without help). Projects finished: ${done.length}.`, fr: `Amis aidés : ${helped.length} (dont ${alone} sans aide). Projets terminés : ${done.length}.`, es: `Amigos ayudados: ${helped.length} (${alone} sin ayuda). Proyectos terminados: ${done.length}.`, pt: `Amigos ajudados: ${helped.length} (${alone} sem ajuda). Projetos concluídos: ${done.length}.` })}
          {done.length > 0 && `\n${done.slice(-5).map((p) => { const t = projectTemplate(p.template); return t ? `• ${sayL4(t.name, L)}` : ''; }).join('\n')}`}
        </Text>
        <Text style={styles.skill}>{T({ en: 'Interests chosen by the child', fr: 'Centres d’intérêt choisis par l’enfant', es: 'Intereses elegidos por el niño', pt: 'Interesses escolhidos pela criança' })}</Text>
        <Text style={styles.small}>{T({ en: 'They only change the objects and friends in missions and projects, never what is learned. Remove one at any time.', fr: 'Ils changent seulement les objets et les amis des missions et des projets, jamais ce qui est appris. Vous pouvez en retirer un à tout moment.', es: 'Solo cambian los objetos y amigos de las misiones y proyectos, nunca lo que se aprende. Puede quitar uno cuando quiera.', pt: 'Só mudam os objetos e amigos das missões e projetos, nunca o que se aprende. Remova um quando quiser.' })}</Text>
        <View style={styles.row}>
          {likes.length === 0 && <Text style={styles.small}>—</Text>}
          {likes.map((th) => (
            <Squish key={th} onPress={() => void saveLearner(dropInterest(learner, th, new Date()))} label={`${sayL4(THEME_NAMES[th], L)} ✕`} style={styles.pill} testID={`interest-${th}`}>
              <Text style={styles.pillText}>{sayL4(THEME_NAMES[th], L)} ✕</Text>
            </Squish>
          ))}
        </View>
        <WorldExport learner={learner} locale={L} />
      </Card>
    </Section>
  );
}

/**
 * Optional exports of the child's world (D-082): printed or saved as PDF on
 * this device when the parent asks. Nothing is shared or posted; no name is printed.
 */
function WorldExport({ learner, locale }: { learner: LearnerMemory; locale: Locale }) {
  const [msg, setMsg] = useState<string | null>(null);
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const w = learner.world;
  if (!w) return null;
  const art: ArtFn = (sp) => spriteSvg({ sprite: sp.id, label: sp.label, full: sp.full, drawing: sp.drawingId ? (learner.drawings ?? []).find((d) => d.id === sp.drawingId) : undefined }, 84);
  const book = (learner.myBooks ?? []).find((b) => b.id.startsWith('world-'));
  const go = async (html: string) => setMsg((await printHtml(html)) ? null : T({ en: 'Printing is not available here.', fr: 'L’impression n’est pas disponible ici.', es: 'La impresión no está disponible aquí.', pt: 'A impressão não está disponível aqui.' }));
  return (
    <View style={{ gap: 6 }} testID="world-export">
      <Text style={styles.skill}>{T({ en: 'Keep a copy (print or PDF)', fr: 'Garder une copie (imprimer ou PDF)', es: 'Guardar una copia (imprimir o PDF)', pt: 'Guardar uma cópia (imprimir ou PDF)' })}</Text>
      <Text style={styles.small}>{T({ en: 'Made on this device only when you ask. Nothing is shared or posted, and no name is printed.', fr: 'Créé sur cet appareil seulement quand vous le demandez. Rien n’est partagé ni publié, et aucun prénom n’est imprimé.', es: 'Se crea en este dispositivo solo cuando lo pide. Nada se comparte ni se publica, y no se imprime ningún nombre.', pt: 'Criado neste aparelho só quando você pede. Nada é compartilhado nem publicado, e nenhum nome é impresso.' })}</Text>
      <View style={styles.row}>
        <Button title={T({ en: 'Picture of the world', fr: 'Image du monde', es: 'Imagen del mundo', pt: 'Imagem do mundo' })} kind="secondary" onPress={() => void go(worldPicturePrint(w, locale, art))} testID="export-world" />
        {book && <Button title={T({ en: 'World book', fr: 'Livre du monde', es: 'Libro del mundo', pt: 'Livro do mundo' })} kind="secondary" onPress={() => void go(worldBookPrint(book, art))} testID="export-book" />}
        <Button title={T({ en: 'What was built', fr: 'Ce qui a été construit', es: 'Lo que se construyó', pt: 'O que foi construído' })} kind="secondary" onPress={() => void go(projectSummaryPrint(learner, w, locale, (id) => skillTitle(id, locale), new Date()))} testID="export-projects" />
      </View>
      {msg && <Text style={styles.small}>{msg}</Text>}
    </View>
  );
}

/** Read-aloud fluency (D-059) and the read-aloud level check (D-060). Observed numbers only. */
function ReadingAloudCard({ learner }: { learner: LearnerMemory }) {
  const { household, saveLearner } = useLeon();
  const x = useX();
  const clips = (learner.recordings ?? []).filter((r) => r.kind === 'reading');
  // Recordings older than 30 days are deleted when the grown-up opens this space (and whenever a new one is kept).
  useEffect(() => {
    const { keep, drop } = pruneRecordings(learner.recordings, new Date());
    if (!drop.length) return;
    void (async () => {
      for (const d of drop) await deleteClip(d.id);
      await saveLearner({ ...learner, recordings: keep });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [learner.profile.id]);
  const L = household.settings.parentLocale ?? learner.profile.locale;
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(L, l);
  const f = fluencySummary(learner.fluency ?? []);
  const max = Math.max(1, ...f.weeks.map((w) => w.wcpm));
  const trend = f.trend === 'up' ? T({ en: 'going up', fr: 'en progrès', es: 'subiendo', pt: 'subindo' }) : f.trend === 'down' ? T({ en: 'a little lower lately (tired days happen)', fr: 'un peu plus bas ces derniers temps (ça arrive, les jours de fatigue)', es: 'un poco más bajo últimamente (pasa en días cansados)', pt: 'um pouco mais baixo ultimamente (acontece em dias cansados)' }) : f.trend === 'steady' ? T({ en: 'steady', fr: 'stable', es: 'estable', pt: 'estável' }) : null;
  return (
    <Section title={T({ en: 'Reading aloud', fr: 'Lecture à voix haute', es: 'Lectura en voz alta', pt: 'Leitura em voz alta' })}>
      <Card style={{ gap: 8 }} testID="fluency-card">
        {f.wcpm == null ? (
          <Text style={styles.small}>{T({ en: 'Not enough read-aloud pages yet. When your child taps “I’ll read” on a book page, LEON counts the words it heard per minute. At least 3 pages are needed.', fr: 'Pas encore assez de pages lues à voix haute. Quand votre enfant touche « Je lis » sur une page de livre, LEON compte les mots entendus par minute. Il faut au moins 3 pages.', es: 'Aún no hay suficientes páginas leídas en voz alta. Cuando su hijo toca «Yo leo» en una página, LEON cuenta las palabras oídas por minuto. Se necesitan al menos 3 páginas.', pt: 'Ainda não há páginas suficientes lidas em voz alta. Quando a criança toca “Eu leio” numa página, o LEON conta as palavras ouvidas por minuto. São precisas pelo menos 3 páginas.' })}</Text>
        ) : (
          <>
            <View style={styles.row}>
              <Stat n={f.wcpm} label={T({ en: 'words per minute (about)', fr: 'mots par minute (environ)', es: 'palabras por minuto (aprox.)', pt: 'palavras por minuto (aprox.)' })} />
              <Stat n={f.accuracy ?? 0} label={T({ en: '% of words heard', fr: '% de mots entendus', es: '% de palabras oídas', pt: '% de palavras ouvidas' })} />
              <Stat n={f.pages} label={T({ en: 'pages measured', fr: 'pages mesurées', es: 'páginas medidas', pt: 'páginas medidas' })} />
            </View>
            {trend && <Text style={styles.small} testID="fluency-trend">{T({ en: 'Trend', fr: 'Tendance', es: 'Tendencia', pt: 'Tendência' })}: {trend}</Text>}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 64 }} accessibilityLabel={f.weeks.map((w) => `${w.weekStart}: ${w.wcpm}`).join(', ')}>
              {f.weeks.map((w) => (
                <View key={w.weekStart} style={{ width: 18, height: Math.max(4, (56 * w.wcpm) / max), backgroundColor: colors.meadowDeep, borderRadius: 4 }} />
              ))}
            </View>
          </>
        )}
        <Text style={styles.small}>{T({ en: 'Median of the last 5 pages, from the phone’s speech recognition, which often misses children’s words: read it as a trend, not a score. Pages the recogniser could not follow are not counted. It never changes what LEON thinks your child knows.', fr: 'Médiane des 5 dernières pages, mesurée par la reconnaissance vocale du téléphone, qui rate souvent des mots d’enfants : c’est une tendance, pas une note. Les pages que la reconnaissance n’a pas pu suivre ne comptent pas. Cela ne change jamais ce que LEON pense que votre enfant sait.', es: 'Mediana de las 5 últimas páginas, medida con el reconocimiento de voz del teléfono, que a menudo pierde palabras de niños: es una tendencia, no una nota. Las páginas que no pudo seguir no cuentan. Nunca cambia lo que LEON cree que su hijo sabe.', pt: 'Mediana das 5 últimas páginas, medida pelo reconhecimento de voz do telefone, que muitas vezes perde palavras de crianças: é uma tendência, não uma nota. Páginas que não conseguiu acompanhar não contam. Nunca muda o que o LEON acha que a criança sabe.' })}</Text>
        {clips.length > 0 && (
          <View style={{ gap: 6 }} testID="recordings">
            <Text style={styles.skill}>{x('Recordings on this device')}</Text>
            {clips.map((r) => (
              <View key={r.id} style={[styles.row, { alignItems: 'center' }]}>
                <Text style={[styles.small, { flex: 1 }]}>{new Date(r.at).toLocaleDateString()} · {r.label} · {r.seconds}s</Text>
                <Button title={x('Listen')} kind="secondary" onPress={() => void playClip(r.id)} />
                <Button title={x('Delete')} kind="quiet" onPress={async () => { await deleteClip(r.id); await saveLearner(removeRecording(learner, r.id)); }} />
              </View>
            ))}
          </View>
        )}
        <Button title={T({ en: 'Check the reading level aloud', fr: 'Vérifier le niveau en lisant à voix haute', es: 'Comprobar el nivel leyendo en voz alta', pt: 'Verificar o nível lendo em voz alta' })} kind="secondary" onPress={() => router.push('/read-check')} testID="open-read-check" />
        <Text style={styles.small}>{T({ en: 'Your child reads a few words, easiest first; LEON stops at the first ones not known yet. Words read become evidence (with the microphone, or you judge each word). Unclear audio is never counted.', fr: 'Votre enfant lit quelques mots, des plus faciles aux plus difficiles ; LEON s’arrête aux premiers pas encore connus. Les mots lus comptent comme observations (avec le micro, ou c’est vous qui jugez chaque mot). Un son peu clair ne compte jamais.', es: 'Su hijo lee algunas palabras, de las más fáciles a las más difíciles; LEON se detiene en las primeras que aún no sabe. Las palabras leídas cuentan como observaciones (con el micrófono, o usted juzga cada palabra). El audio poco claro nunca cuenta.', pt: 'A criança lê algumas palavras, das mais fáceis às mais difíceis; o LEON para nas primeiras que ainda não sabe. As palavras lidas contam como observações (com o microfone, ou você avalia cada palavra). Áudio pouco claro nunca conta.' })}</Text>
      </Card>
    </Section>
  );
}

function WeeklyCard({ learner }: { learner: LearnerMemory }) {
  const { household } = useLeon();
  const [days, setDays] = useState<7 | 30>(7);
  const r = weeklyReport(learner, new Date(), days);
  const L = household.settings.parentLocale ?? learner.profile.locale;
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(L, l);
  const list = (xs: string[]) => (xs.length ? xs.join(' · ') : '—');
  return (
    <Section title={days === 7 ? T({ en: 'This week', fr: 'Cette semaine', es: 'Esta semana', pt: 'Esta semana' }) : T({ en: 'This month', fr: 'Ce mois-ci', es: 'Este mes', pt: 'Este mês' })}>
      <Card style={{ gap: 8 }} testID="weekly-report">
        <View style={styles.row}>
          <Squish onPress={() => setDays(7)} selected={days === 7} label={T({ en: '7 days', fr: '7 jours', es: '7 días', pt: '7 dias' })} style={[styles.pill, days === 7 && { backgroundColor: colors.marigold }]} testID="report-week"><Text style={styles.pillText}>{T({ en: '7 days', fr: '7 jours', es: '7 días', pt: '7 dias' })}</Text></Squish>
          <Squish onPress={() => setDays(30)} selected={days === 30} label={T({ en: '30 days', fr: '30 jours', es: '30 días', pt: '30 dias' })} style={[styles.pill, days === 30 && { backgroundColor: colors.marigold }]} testID="report-month"><Text style={styles.pillText}>{T({ en: '30 days', fr: '30 jours', es: '30 días', pt: '30 dias' })}</Text></Squish>
        </View>
        {r.empty ? (
          <Text style={styles.p}>{T({ en: `No lessons in the last ${days} days. Nothing to report — LEON only reports what it observed.`, fr: `Aucune leçon ces ${days} derniers jours. Rien à signaler : LEON ne rapporte que ce qu’il a observé.`, es: `Ninguna lección en los últimos ${days} días. Nada que contar: LEON solo informa de lo que observó.`, pt: `Nenhuma lição nos últimos ${days} dias. Nada a relatar: o LEON só relata o que observou.` })}</Text>
        ) : (
          <>
            <View style={styles.row}>
              <Stat n={r.lessons} label={T({ en: 'lessons', fr: 'leçons', es: 'lecciones', pt: 'lições' })} />
              <Stat n={r.minutes} label={T({ en: 'minutes', fr: 'minutes', es: 'minutos', pt: 'minutos' })} />
              <Stat n={r.ownCorrect} label={T({ en: 'right on their own', fr: 'réussis seul', es: 'bien sin ayuda', pt: 'certas sozinho' })} />
            </View>
            <Text style={styles.small}>{T({ en: 'Started', fr: 'Commencé', es: 'Empezó', pt: 'Começou' })}: {list(r.started)}</Text>
            <Text style={styles.small}>{T({ en: 'Mastered', fr: 'Maîtrisé', es: 'Domina', pt: 'Domina' })}: {list(r.mastered)}</Text>
            {r.helped.length > 0 && <Text style={styles.small}>{T({ en: 'What helped', fr: 'Ce qui a aidé', es: 'Lo que ayudó', pt: 'O que ajudou' })}: {list(r.helped)}</Text>}
            <Text style={styles.small} testID="report-world">{T({ en: `In the world: ${r.world.helped} friends helped (${r.world.alone} without help), ${r.world.projects} projects and ${r.world.chapters} adventures finished.`, fr: `Dans le monde : ${r.world.helped} amis aidés (dont ${r.world.alone} sans aide), ${r.world.projects} projets et ${r.world.chapters} aventures terminés.`, es: `En el mundo: ${r.world.helped} amigos ayudados (${r.world.alone} sin ayuda), ${r.world.projects} proyectos y ${r.world.chapters} aventuras terminados.`, pt: `No mundo: ${r.world.helped} amigos ajudados (${r.world.alone} sem ajuda), ${r.world.projects} projetos e ${r.world.chapters} aventuras concluídos.` })}</Text>
            {r.next && <Text style={styles.small}>{T({ en: 'Next', fr: 'Ensuite', es: 'Lo siguiente', pt: 'Próximo passo' })}: {r.next}</Text>}
          </>
        )}
        <Text style={styles.skill}>{T({ en: 'Try at home', fr: 'À essayer à la maison', es: 'Para probar en casa', pt: 'Para fazer em casa' })}</Text>
        {r.tips.map((tip) => (
          <Text key={tip} style={styles.small}>• {tip}</Text>
        ))}
      </Card>
    </Section>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ minWidth: 88 }}>
      <Text style={styles.stat}>{n}</Text>
      <Text style={styles.small}>{label}</Text>
    </View>
  );
}

function SchoolBlock({ base, fam, setMsg, run }: { base: string; fam: NonNullable<Household['family']>; setMsg: (m: string) => void; run: (f: () => Promise<void>) => Promise<void> }) {
  const x = useX();
  const { household, saveHousehold, learners } = useLeon();
  const [classCode, setClassCode] = useState('');
  const [alias, setAlias] = useState('');
  const [child, setChild] = useState(learners[0]?.profile.id ?? '');
  const joined = fam.classes ?? [];
  const join = () =>
    run(async () => {
      const code = classCode.trim().toUpperCase();
      if (!/^[A-F0-9]{6}$/.test(code)) return setMsg(x('A class code has 6 letters or digits (A–F, 0–9).'));
      if (!isValidAlias(alias.trim())) return setMsg(x('Choose an alias of 1–16 letters or digits — not the child’s real name.'));
      const memberId = await sync.joinClass(base, fam, code, alias.trim());
      await saveHousehold({ ...household, family: { ...fam, classes: [...joined, { classCode: code, memberId, learnerId: child, alias: alias.trim() }] } });
      setMsg(x('Joined class {code} as “{alias}”. Nothing is shared until you tap “Share counts”.', { code, alias: alias.trim() }));
    });
  const share = () =>
    run(async () => {
      for (const c of joined) {
        const m = learners.find((l) => l.profile.id === c.learnerId);
        if (m) await sync.shareSummary(base, fam, c.classCode, c.memberId, classSummary(m));
      }
      setMsg(x('Shared: lessons finished, skills mastered, current focus and language. Nothing else.'));
    });
  return (
    <View style={{ gap: space.s }} testID="school-block">
      <Text style={styles.small}>{x('Schools: a teacher gives you a class code. Only an alias you choose and four counts are shared — never names, answers or audio. You decide when to share.')}</Text>
      {joined.map((c) => (
        <Text key={c.memberId} style={styles.small}>{'• '}{x('Class {code}', { code: c.classCode })}: “{c.alias}” ({learners.find((l) => l.profile.id === c.learnerId)?.profile.displayName ?? '—'})</Text>
      ))}
      {learners.length > 1 && (
        <View style={styles.row}>
          {learners.map((l) => (
            <Button key={l.profile.id} title={l.profile.displayName} kind={child === l.profile.id ? 'primary' : 'secondary'} onPress={() => setChild(l.profile.id)} />
          ))}
        </View>
      )}
      <TextInput value={classCode} onChangeText={setClassCode} placeholder={x('Class code (e.g. 3FA9C1)')} autoCapitalize="characters" style={styles.input} />
      <TextInput value={alias} onChangeText={setAlias} placeholder={x('Alias shown to the teacher (not the real name)')} style={styles.input} />
      <View style={styles.row}>
        <Button title={x('Join class')} kind="secondary" onPress={join} testID="join-class" />
        {joined.length > 0 && <Button title={x('Share counts')} kind="secondary" onPress={share} />}
      </View>
    </View>
  );
}

/** Teacher space: create a class and see aliases + counts. No child data is readable here. */
/** Book pictures kept for offline reading (D-055): how much space, and a way to free it. Phones only. */
function OfflineBooks() {
  const x = useX();
  const [usage, setUsage] = useState(() => bookCacheUsage());
  if (!usage) return null;
  const mb = Math.max(0, Math.round(usage.bytes / 1024 / 1024));
  return (
    <View style={{ gap: space.xs }} testID="offline-books">
      <Text style={styles.p}>{x('Pictures kept for reading without a connection: {n} books, {mb} MB (at most 30 books and 150 MB).', { n: usage.books, mb })}</Text>
      {usage.books > 0 && (
        <Button
          title={x('Free this space')}
          kind="quiet"
          onPress={() => {
            clearBookCache();
            setUsage(bookCacheUsage());
          }}
        />
      )}
    </View>
  );
}

/** Problems the app recovered from (D-054): on this device only, never sent. */
function ProblemsCard() {
  const x = useX();
  const [list, setList] = useState<ErrorRecord[] | null>(null);
  useEffect(() => {
    let live = true;
    void store.loadErrors().then((l) => live && setList(l));
    return () => {
      live = false;
    };
  }, []);
  if (!list) return null;
  return (
    <Card style={{ gap: space.s }} testID="problems">
      <Text style={styles.h2}>{x('Recent technical problems')}</Text>
      {list.length === 0 ? (
        <Text style={styles.p}>{x('None recorded on this device.')}</Text>
      ) : (
        <>
          <Text style={styles.small}>{x('Kept on this device only and never sent: when, which screen, and the first line of the error. You can copy it for whoever supports you.')}</Text>
          <Text selectable style={styles.mono} testID="problems-list">
            {list
              .slice()
              .reverse()
              .map((e) => `${e.at.slice(0, 16).replace('T', ' ')}  ${e.where}  ${e.message}`)
              .join('\n')}
          </Text>
          <Button title={x('Clear this list')} kind="quiet" onPress={async () => { await store.clearErrors(); setList([]); }} testID="problems-clear" />
        </>
      )}
    </Card>
  );
}

function TeacherSection() {
  const x = useX();
  const { household, saveHousehold } = useLeon();
  const base = household.settings.serverUrl;
  const [msg, setMsg] = useState<string | null>(null);
  const [views, setViews] = useState<Record<string, { alias: string; summary: ClassSummary | null }[]>>({});
  const classes = household.teaching ?? [];
  const run = async (f: () => Promise<void>) => {
    try {
      await f();
    } catch (e) {
      setMsg(x('Not done: {e}', { e: (e as Error).message }));
    }
  };
  if (!base) return null;
  return (
    <Section title={x('Teacher space')}>
      <Card style={{ gap: space.s }} testID="teacher-section">
        <Text style={styles.p}>{x('For teachers: create a class and give the code to families. You will see only the alias each family chose and four counts. Families decide when to share.')}</Text>
        <Button title={x('Create a class')} kind="secondary" onPress={() => run(async () => { const c = await sync.createClass(base); await saveHousehold({ ...household, teaching: [...classes, c] }); setMsg(x('Class created. Give families the code {code}.', { code: c.classCode })); })} />
        {classes.map((c) => (
          <View key={c.classId} style={{ gap: 4 }}>
            <View style={styles.row}>
              <Text style={styles.p}>{x('Class {code}', { code: c.classCode })}</Text>
              <Button title={x('Refresh')} kind="secondary" onPress={() => run(async () => { const v = await sync.classView(base, c.classId, c.teacherToken); setViews({ ...views, [c.classId]: v.members }); })} />
            </View>
            {(views[c.classId] ?? []).map((m, i) => (
              <Text key={i} style={styles.small}>
                {m.alias}: {m.summary ? `${m.summary.lessons} lessons · ${m.summary.mastered} skills mastered · ${m.summary.focus} · ${m.summary.language}` : x('not shared yet')}
              </Text>
            ))}
          </View>
        ))}
        {msg && <Text style={styles.small}>{msg}</Text>}
      </Card>
    </Section>
  );
}

function PlusSection() {
  const x = useX();
  const { household, learner, saveHousehold } = useLeon();
  const [msg, setMsg] = useState<string | null>(null);
  const e = household.entitlement;
  const on = hasPlus(e, new Date());
  const locale = household.settings.parentLocale ?? learner?.profile.locale ?? 'en-US';
  const until = e?.expiresAt ? new Date(e.expiresAt).toLocaleDateString(locale) : null;
  return (
    <Section title="LEON Plus">
      <Card style={{ gap: space.s }} testID="plus-section">
        <Text style={styles.p} testID="plus-status">
          {on
            ? e!.source === 'demo'
              ? x('Demo unlock (no payment) until {d}.', { d: until ?? '—' })
              : x('{plan} — active{until}.', { plan: planName(e!.plan, locale), until: until ? x(' until {d}', { d: until }) : '' })
            : x('Free: every lesson, the daily path and the practice books. Plus adds the whole picture-book library, printables, more profiles and connected extras.')}
        </Text>
        {on && e!.source === 'store' && (() => {
          const st = entitlementState(e, new Date());
          const note = st === 'trial' ? x('Free trial until {d}. No charge if you cancel before.', { d: until ?? '—' }) : st === 'ending' ? x('Will not renew: Plus stays on until {d}.', { d: until ?? '—' }) : st === 'grace' ? x('The renewal is not confirmed yet (no connection, or the store is retrying the payment). Plus stays on for a few days while LEON checks again.') : null;
          return note ? <Text style={styles.small} testID="plus-state">{note}</Text> : null;
        })()}
        <Text style={styles.small}>{x('If Plus ends, your child keeps their world, creations and progress. Only the Plus extras pause.')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          {!on && <Button title={x('See LEON Plus')} onPress={() => router.push({ pathname: '/plus', params: { from: 'parent' } })} testID="plus-open" />}
          {on && e!.source === 'store' && <Button title={x('Manage subscription')} kind="secondary" onPress={async () => setMsg((await manageSubscriptions(planById(e!.plan).productId)) ? null : x('Open your App Store or Google Play account to manage it.'))} />}
          <Button
            title={x('Restore purchases')}
            kind="quiet"
            onPress={async () => {
              const r = await restore(household.settings.mode === 'connected' ? household.settings.serverUrl : null);
              if (r === 'unavailable') return setMsg(x('Purchases are made in the phone app, not in the browser demo.'));
              if (!r) return setMsg(x('No subscription found for this store account.'));
              await saveHousehold({ ...household, entitlement: r });
              setMsg(null);
            }}
          />
          {on && e!.source === 'demo' && <Button title={x('End the demo unlock')} kind="quiet" onPress={() => saveHousehold({ ...household, entitlement: undefined })} testID="plus-demo-end" />}
        </View>
        {msg && <Text style={styles.small}>{msg}</Text>}
      </Card>
    </Section>
  );
}

function PrintSection() {
  const x = useX();
  const { learner, household } = useLeon();
  const [msg, setMsg] = useState<string | null>(null);
  if (!learner) return null;
  const locale = learner.profile.locale;
  const book = storyOfTheDay(learner);
  const go = async (html: string) => setMsg((await printHtml(html)) ? null : x('Printing is not available here.'));
  return (
    <Section title={x('Print and play')}>
      <Card style={{ gap: space.s }} testID="print-section">
        <Text style={styles.p}>{x('Paper practice from what your child has met: no screen needed.')}</Text>
        {!allows('printables', household.entitlement, new Date()) ? (
          <Button title={x('Part of LEON Plus — see what it includes')} kind="secondary" onPress={() => router.push({ pathname: '/plus', params: { from: 'printables' } })} testID="print-plus" />
        ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          <Button title={x('Letters to trace')} kind="secondary" onPress={() => go(tracingSheet(locale, metGraphemes(learner)))} testID="print-letters" />
          <Button title={x('Word cards')} kind="secondary" onPress={() => go(wordCards(locale, practiceWords(learner)))} testID="print-words" />
          {book && <Button title={x('Mini-book to fold')} kind="secondary" onPress={() => go(miniBook(book))} testID="print-book" />}
        </View>
        )}
        <Text style={styles.skill}>{x('Certificates')}</Text>
        {(() => {
          const list = achievements(learner, locale, { reading: chapterMedals(learner, 'reading'), math: chapterMedals(learner, 'math') }, (id) => canDo(id, locale));
          return list.length === 0 ? (
            <Text style={styles.small}>{x('A certificate appears when your child finishes a chapter, masters a skill, reads 10 books or gets 3 stars in spelling. Only what LEON observed.')}</Text>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }} testID="certificates">
              {list.map((a) => <Button key={a.id} title={`★ ${a.text}`} kind="secondary" onPress={() => go(certificate(locale, a, new Date()))} />)}
            </View>
          );
        })()}
        {msg && <Text style={styles.small}>{msg}</Text>}
      </Card>
    </Section>
  );
}

function FamilySection() {
  const x = useX();
  const { household, saveHousehold, learners, reload } = useLeon();
  const base = household.settings.serverUrl;
  const fam = household.family;
  const [msg, setMsg] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [secret, setSecret] = useState('');
  const run = async (f: () => Promise<void>) => {
    try {
      await f();
    } catch (e) {
      setMsg(x('Not done: {e}', { e: (e as Error).message }));
    }
  };
  return (
    <Section title={x('Family, devices & school')}>
      <Card style={{ gap: space.s }} testID="family-section">
        {!base ? (
          <Text style={styles.p}>{x('Sync between devices needs the LEON server address (set it in “Teacher engine”). It is not available in demo mode. Without it, everything stays on this device.')}</Text>
        ) : !fam ? (
          <>
            <Text style={styles.p}>{x('Create a family to use LEON on several devices. Progress is encrypted on this device with a family secret that the server never sees.')}</Text>
            {!allows('family-sync', household.entitlement, new Date()) ? <Button title={x('Part of LEON Plus — see what it includes')} kind="secondary" onPress={() => router.push({ pathname: '/plus', params: { from: 'family' } })} testID="family-plus" /> : <Button title={x('Create a family')} onPress={() => run(async () => { const f = await sync.createFamily(base); await saveHousehold({ ...household, family: f }); setMsg(x('Family created. Keep the family secret below somewhere safe.')); })} />}
            <Text style={styles.small}>{x('Or join one: enter the 6-digit code and the family secret shown on the other device.')}</Text>
            <TextInput value={code} onChangeText={setCode} placeholder={x('6-digit code')} keyboardType="number-pad" style={styles.input} />
            <TextInput value={secret} onChangeText={setSecret} placeholder={x('Family secret')} autoCapitalize="characters" style={styles.input} />
            <Button title={x('Join this family')} kind="secondary" onPress={() => run(async () => { const f = await sync.joinFamily(base, code.trim(), secret); await saveHousehold({ ...household, family: f }); setMsg(x('Joined. Tap “Get progress” to bring the children here.')); })} />
          </>
        ) : (
          <>
            <Text style={styles.small}>{x('Family secret (needed on each new device): {s}', { s: fam.secret })}</Text>
            <View style={styles.row}>
              <Button title={x('Add a device')} kind="secondary" onPress={() => run(async () => setMsg(x('On the new device, enter code {code} (valid 10 minutes) and the family secret.', { code: await sync.startPairing(base, fam) })))} />
              <Button title={x('Send progress')} kind="secondary" onPress={() => run(async () => { const v = await sync.pushLearners(base, fam, learners); await saveHousehold({ ...household, family: { ...fam, versions: { ...fam.versions, learners: v } } }); setMsg(x('Progress sent (encrypted).')); })} />
              <Button title={x('Get progress')} kind="secondary" onPress={() => run(async () => { const r = await sync.pullLearners(base, fam); if (!r) return setMsg(x('Nothing saved yet.')); for (const m of r.learners) { const here = learners.find((l) => l.profile.id === m.profile.id); await store.saveLearner(here?.recordings ? { ...m, recordings: here.recordings } : m); } await saveHousehold({ ...household, learnerIds: [...new Set([...household.learnerIds, ...r.learners.map((m) => m.profile.id)])], family: { ...fam, versions: { ...fam.versions, learners: r.version } } }); await reload(); setMsg(x('Received {n} child profile(s).', { n: r.learners.length })); })} />
            </View>
            <SchoolBlock base={base} fam={fam} setMsg={setMsg} run={run} />
            <Button title={x('Delete the family from the server')} kind="danger" onPress={() => run(async () => { await sync.deleteFamily(base, fam); const { family: _gone, ...rest } = household; await saveHousehold(rest); setMsg(x('Family deleted from the server. Progress stays on this device.')); })} />
          </>
        )}
        {msg && <Text style={styles.small} testID="family-msg">{msg}</Text>}
      </Card>
    </Section>
  );
}

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
