import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { getSkill, hasSkill } from '@/core/curriculum/skills';
import type { Household, LearnerMemory } from '@/core/memory/schema';
import { classSummary, isValidAlias, type ClassSummary } from '@/core/parent/school';
import { weeklyReport } from '@/core/parent/weekly';
import { PLANS } from '@/core/plans';
import { tr } from '@/core/types';
import * as sync from '@/services/sync';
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

        {learner && <WeeklyCard learner={learner} />}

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

        <FamilySection />
          <TeacherSection />

        <Section title="Plans">
          <Card style={{ gap: space.s }}>
            <Text style={styles.p}>This is a private test build. Nothing can be bought and nothing is locked. When the stores are connected, purchases will only happen here, behind the grown-up check, with the price, renewal date and how to cancel shown first.</Text>
            {PLANS.map((p) => (
              <View key={p.id} style={{ gap: 2 }} testID={`plan-${p.id}`}>
                <Text style={styles.skill}>{p.name} · {p.price}</Text>
                {p.includes.map((x) => (
                  <Text key={x} style={styles.small}>• {x}</Text>
                ))}
              </View>
            ))}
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

function WeeklyCard({ learner }: { learner: LearnerMemory }) {
  const r = weeklyReport(learner, new Date());
  const L = learner.profile.locale;
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(L, l);
  const list = (xs: string[]) => (xs.length ? xs.join(' · ') : '—');
  return (
    <Section title={T({ en: 'This week', fr: 'Cette semaine', es: 'Esta semana', pt: 'Esta semana' })}>
      <Card style={{ gap: 8 }} testID="weekly-report">
        {r.empty ? (
          <Text style={styles.p}>{T({ en: 'No lessons in the last 7 days. Nothing to report — LEON only reports what it observed.', fr: 'Aucune leçon ces 7 derniers jours. Rien à signaler : LEON ne rapporte que ce qu’il a observé.', es: 'Ninguna lección en los últimos 7 días. Nada que contar: LEON solo informa de lo que observó.', pt: 'Nenhuma lição nos últimos 7 dias. Nada a relatar: o LEON só relata o que observou.' })}</Text>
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
  const { household, saveHousehold, learners } = useLeon();
  const [classCode, setClassCode] = useState('');
  const [alias, setAlias] = useState('');
  const [child, setChild] = useState(learners[0]?.profile.id ?? '');
  const joined = fam.classes ?? [];
  const join = () =>
    run(async () => {
      const code = classCode.trim().toUpperCase();
      if (!/^[A-F0-9]{6}$/.test(code)) return setMsg('A class code has 6 letters or digits (A–F, 0–9).');
      if (!isValidAlias(alias.trim())) return setMsg('Choose an alias of 1–16 letters or digits — not the child’s real name.');
      const memberId = await sync.joinClass(base, fam, code, alias.trim());
      await saveHousehold({ ...household, family: { ...fam, classes: [...joined, { classCode: code, memberId, learnerId: child, alias: alias.trim() }] } });
      setMsg(`Joined class ${code} as “${alias.trim()}”. Nothing is shared until you tap “Share counts”.`);
    });
  const share = () =>
    run(async () => {
      for (const c of joined) {
        const m = learners.find((l) => l.profile.id === c.learnerId);
        if (m) await sync.shareSummary(base, fam, c.classCode, c.memberId, classSummary(m));
      }
      setMsg('Shared: lessons finished, skills mastered, current focus and language. Nothing else.');
    });
  return (
    <View style={{ gap: space.s }} testID="school-block">
      <Text style={styles.small}>Schools: a teacher gives you a class code. Only an alias you choose and four counts are shared — never names, answers or audio. You decide when to share.</Text>
      {joined.map((c) => (
        <Text key={c.memberId} style={styles.small}>• Class {c.classCode}: “{c.alias}” ({learners.find((l) => l.profile.id === c.learnerId)?.profile.displayName ?? '—'})</Text>
      ))}
      {learners.length > 1 && (
        <View style={styles.row}>
          {learners.map((l) => (
            <Button key={l.profile.id} title={l.profile.displayName} kind={child === l.profile.id ? 'primary' : 'secondary'} onPress={() => setChild(l.profile.id)} />
          ))}
        </View>
      )}
      <TextInput value={classCode} onChangeText={setClassCode} placeholder="Class code (e.g. 3FA9C1)" autoCapitalize="characters" style={styles.input} />
      <TextInput value={alias} onChangeText={setAlias} placeholder="Alias shown to the teacher (not the real name)" style={styles.input} />
      <View style={styles.row}>
        <Button title="Join class" kind="secondary" onPress={join} testID="join-class" />
        {joined.length > 0 && <Button title="Share counts" kind="secondary" onPress={share} />}
      </View>
    </View>
  );
}

/** Teacher space: create a class and see aliases + counts. No child data is readable here. */
function TeacherSection() {
  const { household, saveHousehold } = useLeon();
  const base = household.settings.serverUrl;
  const [msg, setMsg] = useState<string | null>(null);
  const [views, setViews] = useState<Record<string, { alias: string; summary: ClassSummary | null }[]>>({});
  const classes = household.teaching ?? [];
  const run = async (f: () => Promise<void>) => {
    try {
      await f();
    } catch (e) {
      setMsg(`Not done: ${(e as Error).message}`);
    }
  };
  if (!base) return null;
  return (
    <Section title="Teacher space">
      <Card style={{ gap: space.s }} testID="teacher-section">
        <Text style={styles.p}>For teachers: create a class and give the code to families. You will see only the alias each family chose and four counts. Families decide when to share.</Text>
        <Button title="Create a class" kind="secondary" onPress={() => run(async () => { const c = await sync.createClass(base); await saveHousehold({ ...household, teaching: [...classes, c] }); setMsg(`Class created. Give families the code ${c.classCode}.`); })} />
        {classes.map((c) => (
          <View key={c.classId} style={{ gap: 4 }}>
            <View style={styles.row}>
              <Text style={styles.p}>Class {c.classCode}</Text>
              <Button title="Refresh" kind="secondary" onPress={() => run(async () => { const v = await sync.classView(base, c.classId, c.teacherToken); setViews({ ...views, [c.classId]: v.members }); })} />
            </View>
            {(views[c.classId] ?? []).map((m, i) => (
              <Text key={i} style={styles.small}>
                {m.alias}: {m.summary ? `${m.summary.lessons} lessons · ${m.summary.mastered} skills mastered · ${m.summary.focus} · ${m.summary.language}` : 'not shared yet'}
              </Text>
            ))}
          </View>
        ))}
        {msg && <Text style={styles.small}>{msg}</Text>}
      </Card>
    </Section>
  );
}

function FamilySection() {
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
      setMsg(`Not done: ${(e as Error).message}`);
    }
  };
  return (
    <Section title="Family, devices & school">
      <Card style={{ gap: space.s }} testID="family-section">
        {!base ? (
          <Text style={styles.p}>Sync between devices needs the LEON server address (set it in “Teacher engine”). It is not available in demo mode. Without it, everything stays on this device.</Text>
        ) : !fam ? (
          <>
            <Text style={styles.p}>Create a family to use LEON on several devices. Progress is encrypted on this device with a family secret that the server never sees.</Text>
            <Button title="Create a family" onPress={() => run(async () => { const f = await sync.createFamily(base); await saveHousehold({ ...household, family: f }); setMsg('Family created. Keep the family secret below somewhere safe.'); })} />
            <Text style={styles.small}>Or join one: enter the 6-digit code and the family secret shown on the other device.</Text>
            <TextInput value={code} onChangeText={setCode} placeholder="6-digit code" keyboardType="number-pad" style={styles.input} />
            <TextInput value={secret} onChangeText={setSecret} placeholder="Family secret" autoCapitalize="characters" style={styles.input} />
            <Button title="Join this family" kind="secondary" onPress={() => run(async () => { const f = await sync.joinFamily(base, code.trim(), secret); await saveHousehold({ ...household, family: f }); setMsg('Joined. Tap “Get progress” to bring the children here.'); })} />
          </>
        ) : (
          <>
            <Text style={styles.small}>Family secret (needed on each new device): {fam.secret}</Text>
            <View style={styles.row}>
              <Button title="Add a device" kind="secondary" onPress={() => run(async () => setMsg(`On the new device, enter code ${await sync.startPairing(base, fam)} (valid 10 minutes) and the family secret.`))} />
              <Button title="Send progress" kind="secondary" onPress={() => run(async () => { const v = await sync.pushLearners(base, fam, learners); await saveHousehold({ ...household, family: { ...fam, versions: { ...fam.versions, learners: v } } }); setMsg('Progress sent (encrypted).'); })} />
              <Button title="Get progress" kind="secondary" onPress={() => run(async () => { const r = await sync.pullLearners(base, fam); if (!r) return setMsg('Nothing saved yet.'); for (const m of r.learners) await store.saveLearner(m); await saveHousehold({ ...household, learnerIds: [...new Set([...household.learnerIds, ...r.learners.map((m) => m.profile.id)])], family: { ...fam, versions: { ...fam.versions, learners: r.version } } }); await reload(); setMsg(`Received ${r.learners.length} child profile(s).`); })} />
            </View>
            <SchoolBlock base={base} fam={fam} setMsg={setMsg} run={run} />
            <Button title="Delete the family from the server" kind="danger" onPress={() => run(async () => { await sync.deleteFamily(base, fam); const { family: _gone, ...rest } = household; await saveHousehold(rest); setMsg('Family deleted from the server. Progress stays on this device.'); })} />
          </>
        )}
        {msg && <Text style={styles.small} testID="family-msg">{msg}</Text>}
      </Card>
    </Section>
  );
}
