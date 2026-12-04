import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { getSkill, hasSkill } from '@/core/curriculum/skills';
import { store, useLeon } from '@/state/LeonContext';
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

  if (!open) {
    return (
      <Screen tint={colors.skyHigh}>
        <ParentGate onPass={() => setOpen(true)} onCancel={() => router.back()} locale={learner?.profile.locale} announce />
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
          <Text style={styles.h1}>Parents</Text>
          <Button title="Done" kind="secondary" onPress={goHome} testID="parent-done" />
        </View>

        <Section title="Children">
          <View style={styles.row}>
            {learners.map((m) => (
              <Squish key={m.profile.id} onPress={() => switchLearner(m.profile.id)} label={m.profile.displayName} style={[styles.pill, m.profile.id === learner?.profile.id && styles.pillOn]} testID={`profile-${m.profile.displayName}`}>
                <Text style={[styles.pillText, m.profile.id === learner?.profile.id && { color: '#FFFFFF' }]}>
                  {m.profile.displayName} · {m.profile.ageBand} · {m.profile.locale === 'fr-FR' ? 'FR' : 'EN'}
                </Text>
              </Squish>
            ))}
            <Button title="Add a child" kind="secondary" onPress={() => router.push('/setup')} testID="add-child" />
          </View>
          {learner && <Button title={`Change ${learner.identity.name}’s look & voice`} kind="secondary" onPress={() => router.push('/studio')} />}
        </Section>

        {learner && (
          <Section title={`What ${learner.profile.displayName} is learning`}>
            {skills.length === 0 && <Text style={styles.p}>Nothing recorded yet. Progress appears here after the first lesson — LEON does not show anything it has not observed.</Text>}
            {skills.map((st) => {
              const def = getSkill(st.skillId);
              return (
                <Card key={st.skillId} style={{ gap: 6 }}>
                  <View style={styles.cardHead}>
                    <Text style={styles.skill}>{def.title}</Text>
                    <Badge text={st.status} tone={st.status === 'mastered' ? 'ok' : st.status === 'review-due' ? 'warn' : 'info'} />
                  </View>
                  <Text style={styles.small}>{def.objective}</Text>
                  <Text style={styles.obs}>
                    Observed: {st.independentCorrect} correct on their own · {st.assistedCorrect} correct with help · {st.incorrect} not yet
                  </Text>
                  <Text style={styles.small}>Estimate (statistical, not a test score): {Math.round(st.pKnown * 100)}% likely known</Text>
                  <Meter value={st.pKnown} />
                  {Object.keys(st.errorPatterns).length > 0 && (
                    <Text style={styles.small}>Patterns seen: {Object.entries(st.errorPatterns).map(([k, v]) => `${k.replace(/-/g, ' ')} (${v}×)`).join(', ')}</Text>
                  )}
                  {st.explanationsThatWorked.length > 0 && <Text style={styles.small}>What helped: {st.explanationsThatWorked.join(', ').replace(/-/g, ' ')}</Text>}
                  {st.nextReviewAt && <Text style={styles.small}>Next review: {new Date(st.nextReviewAt).toLocaleDateString()}</Text>}
                </Card>
              );
            })}
          </Section>
        )}

        {learner && episodes.length > 0 && (
          <Section title="Recent sessions">
            {episodes.map((e) => (
              <Card key={e.id} style={{ gap: 4 }}>
                <Text style={styles.skill}>{new Date(e.startedAt).toLocaleString()} · {e.completed ? 'completed' : 'stopped early'}</Text>
                <Text style={styles.small}>
                  {e.summary.independentCorrect} on their own · {e.summary.assistedCorrect} with help · {e.summary.incorrect} not yet · {e.summary.uncertain} unclear audio (not counted)
                </Text>
                {e.summary.struggledWith.length > 0 && <Text style={styles.small}>Needed support with: {e.summary.struggledWith.map((x) => (hasSkill(x) ? getSkill(x).title : x)).join('; ')}</Text>}
                <Text style={styles.small}>Teaching engine: {e.provider}</Text>
              </Card>
            ))}
          </Section>
        )}

        {learner && (
          <Section title="Goal">
            <View style={styles.row}>
              {(['reading', 'math'] as const).map((g) => (
                <Squish key={g} onPress={() => saveLearner({ ...learner, goals: store.upsertFact(learner.goals, 'focus', g, 'parent', 1, 'parent set focus') })} label={g} style={[styles.pill, goal === g && styles.pillOn]}>
                  <Text style={[styles.pillText, goal === g && { color: '#FFFFFF' }]}>{g === 'reading' ? 'Focus on reading' : 'Focus on numbers'}</Text>
                </Squish>
              ))}
            </View>
          </Section>
        )}

        <Section title="Teacher engine">
          <Card style={{ gap: space.s }}>
            <Text style={styles.p}>
              {s.mode === 'demo'
                ? 'Demo mode: lessons, assessment and memory run fully on this device with a deterministic teaching engine. No AI model is called.'
                : 'Connected mode: when a child needs another explanation, LEON asks an AI model through the LEON gateway. Every proposal is checked before it reaches the screen; assessment and memory stay on the device.'}
            </Text>
            <View style={styles.row}>
              {(['demo', 'connected'] as const).map((m) => (
                <Squish key={m} onPress={() => setSettings({ mode: m })} label={m} style={[styles.pill, s.mode === m && styles.pillOn]} testID={`mode-${m}`}>
                  <Text style={[styles.pillText, s.mode === m && { color: '#FFFFFF' }]}>{m === 'demo' ? 'Demo (offline)' : 'Connected'}</Text>
                </Squish>
              ))}
            </View>
            {s.mode === 'connected' && (
              <>
                <Text style={styles.small}>Gateway URL (your LEON server; API keys live there, never in the app)</Text>
                <TextInput value={serverUrl} onChangeText={setServerUrl} onBlur={() => setSettings({ serverUrl: serverUrl.trim() || undefined })} style={styles.input} placeholder="https://your-gateway.example" autoCapitalize="none" />
                <View style={styles.row}>
                  {MODELS.map((m) => (
                    <Squish key={m} onPress={() => setSettings({ provider: m })} label={m} style={[styles.pill, s.provider === m && styles.pillOn]}>
                      <Text style={[styles.pillText, s.provider === m && { color: '#FFFFFF' }]}>{m}</Text>
                    </Squish>
                  ))}
                </View>
                {!household.consent?.cloudAI && <Badge text="Cloud AI is not allowed in your consent settings, so LEON stays on the demo engine." tone="warn" />}
                {household.consent && (
                  <View style={styles.toggle}>
                    <Text style={[styles.p, { flex: 1 }]}>Allow cloud AI explanations</Text>
                    <Switch value={!!household.consent.cloudAI} onValueChange={(v) => saveHousehold({ ...household, consent: { ...household.consent!, cloudAI: v } })} />
                  </View>
                )}
              </>
            )}
          </Card>
        </Section>

        <Section title="Comfort">
          <Card style={{ gap: space.s }}>
            <View style={styles.toggle}>
              <Text style={[styles.p, { flex: 1 }]}>Sound and voice</Text>
              <Switch value={s.soundOn} onValueChange={(v) => setSettings({ soundOn: v })} />
            </View>
            <View style={styles.toggle}>
              <Text style={[styles.p, { flex: 1 }]}>Reduce motion</Text>
              <Switch value={s.reduceMotion} onValueChange={(v) => setSettings({ reduceMotion: v })} />
            </View>
          </Card>
        </Section>

        <Section title="Subscription">
          <Card style={{ gap: space.s }}>
            <Text style={styles.p}>This is a private test build. No purchase can be made and nothing is charged. In-app subscriptions (via the App Store / Google Play) will appear here, with the price, renewal date and a cancel link, before any public release.</Text>
            <Button title="Restore purchases" kind="secondary" disabled onPress={() => {}} />
          </Card>
        </Section>

        <Section title="Privacy & data">
          <Card style={{ gap: space.s }}>
            <Text style={styles.p}>Everything LEON knows is stored on this device. No recordings and no raw conversations are kept.</Text>
            <Button title="Read the privacy policy" kind="secondary" onPress={() => router.push('/privacy')} testID="open-privacy" />
            {learner && <Button title="Export this child’s data" kind="secondary" onPress={async () => setExported(await store.exportLearner(learner.profile.id))} testID="export" />}
            {exported && (
              <ScrollView style={styles.exportBox} nestedScrollEnabled>
                <Text selectable style={styles.mono} testID="export-json">{exported}</Text>
              </ScrollView>
            )}
            {learner && (
              <Button
                title={confirm === 'child' ? `Tap again to delete ${learner.profile.displayName}’s data` : `Delete ${learner.profile.displayName}’s data`}
                kind="danger"
                testID="delete-child"
                onPress={async () => {
                  if (confirm !== 'child') return setConfirm('child');
                  await deleteLearner(learner.profile.id);
                  setConfirm(null);
                  setExported(null);
                }}
              />
            )}
            <Button
              title={confirm === 'all' ? 'Tap again to erase everything' : 'Erase all LEON data on this device'}
              kind="danger"
              testID="delete-all"
              onPress={async () => {
                if (confirm !== 'all') return setConfirm('all');
                await deleteEverything();
                router.replace('/welcome');
              }}
            />
          </Card>
        </Section>

        <Section title="Help">
          <Card>
            <Text style={styles.p}>Support is not yet staffed for this test build. Please send feedback to the person who shared it with you. In demo mode LEON is a scripted teacher, not AI. In connected mode an AI model picks among LEON’s explanations and can make mistakes. LEON supports parents and teachers; it does not replace them.</Text>
          </Card>
        </Section>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
