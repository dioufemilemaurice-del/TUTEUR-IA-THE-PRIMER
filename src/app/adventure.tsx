import { Redirect, router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { tr } from '@/core/types';
import { worldFor } from '@/core/world';
import { activeAdventure, ADVENTURES, adventure, beginAdventure, buildTemplate, chapterStepText, chapterView, finishedAdventures, nextAdventure, settleAdventure, type Adventure, type ChapterStep } from '@/core/world/adventures';
import { template } from '@/core/world/build';
import { kind, say } from '@/core/world/catalog';
import type { WorldState } from '@/core/world/engine';
import { nextMission } from '@/core/world/missions';
import { playSfx } from '@/services/sound';
import { speak, stopSpeaking } from '@/services/voice';
import { t } from '@/state/i18n';
import { useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import { Badge, Bubble, Button, Screen, Squish } from '@/ui/components';
import { SparkleBurst } from '@/ui/motion';
import { SpriteIcon } from '@/ui/world/sprites';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * Mon aventure (D-080): one chapter at a time, chosen by the device. Each
 * step is a real thing the child does (a lesson, a friend helped, a project
 * built, a show, a book); the chapter ends with a conclusion and a keepsake
 * for the house. Finished chapters can be read again; the world stays open.
 */

const clock = () => new Date();

export default function AdventureScreen() {
  const { learner, household, saveLearner } = useLeon();
  const canHear = household.settings.soundOn;
  // Open the world, end a chapter whose steps all happened, begin the next one if none is open.
  const [boot] = useState(() => {
    if (!learner) return null;
    const now = clock();
    const o = worldFor(learner, now);
    const settled = settleAdventure(learner, o.world, now);
    const begun = settled.finished ? { world: settled.world, state: null } : beginAdventure(settled.world, now);
    return { world: begun.world, finished: settled.finished, changed: o.isNew || o.events.length > 0 || begun.world !== o.world };
  });
  const [world, setWorld] = useState<WorldState | null>(boot?.world ?? null);
  const [ending, setEnding] = useState<Adventure | null>(boot?.finished ?? null);
  const [reread, setReread] = useState<Adventure | null>(null);

  useEffect(() => {
    if (boot?.changed && learner && boot.world) void saveLearner({ ...learner, world: boot.world });
    if (boot?.finished) playSfx('fanfare');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!learner || !world) return <Redirect href="/home" />;
  const locale = learner.profile.locale;
  const L = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const hear = (text: string) => {
    if (!canHear) return;
    stopSpeaking();
    void speak(text, { locale, voice: learner.identity.voice });
  };
  const projectName = (raw: string) => { const id = buildTemplate(learner, raw); const n = template(id) ? say(template(id)!.name, locale) : id; return n.charAt(0).toLowerCase() + n.slice(1); };
  const kindName = (id: string, n: number) => say(n === 1 ? kind(id).name : kind(id).plural, locale);
  const stepText = (s: ChapterStep) => chapterStepText(s, locale, projectName, kindName);

  const active = activeAdventure(world);
  const view = active ? chapterView(learner, world, active) : null;
  const finished = finishedAdventures(world);
  const upNext = nextAdventure(world);

  const go = (s: ChapterStep) => {
    playSfx('whoosh');
    switch (s.t) {
      case 'learn':
        return router.push({ pathname: '/lesson', params: { plan: s.area } });
      case 'help': {
        const only = (s.templates ?? []).find((tp) => nextMission(learner, world, clock(), { canHear, only: tp }));
        return router.push({ pathname: '/world', params: only ? { adventure: '1', only } : { adventure: '1' } });
      }
      case 'build':
        return router.push({ pathname: '/world', params: { project: buildTemplate(learner, s.template) } });
      case 'make':
        return router.push({ pathname: '/world', params: { zone: s.zone } });
      case 'show':
        return router.push({ pathname: '/world', params: { zone: 'stage' } });
      case 'book':
        return router.push({ pathname: '/world', params: { zone: 'library' } });
    }
  };

  const beginNext = async () => {
    const r = beginAdventure(world, clock());
    setWorld(r.world);
    setEnding(null);
    const a = r.state && adventure(r.state.id);
    if (a) hear(say(a.intro, locale));
    await saveLearner({ ...learner, world: r.world });
  };

  const shown = reread ?? ending;
  return (
    <Screen tint={colors.skyHigh}>
      <ScrollView contentContainerStyle={styles.wrap} testID="adventure">
        <View style={styles.top}>
          <Squish onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} label={t(locale, 'back')} style={styles.round} testID="adventure-home">
            <Text style={styles.roundText}>←</Text>
          </Squish>
          <Text style={styles.h1}>{L({ en: 'My adventure', fr: 'Mon aventure', es: 'Mi aventura', pt: 'Minha aventura' })}</Text>
        </View>
        {household.settings.mode === 'demo' && <Badge text={t(locale, 'demoBadge')} />}

        {shown ? (
          // The conclusion: a real end, and a keepsake that stays.
          <View style={[styles.card, styles.center, shadow.card]} testID="adventure-ending">
            {!household.settings.reduceMotion && !reread && <SparkleBurst trigger={1} radius={140} />}
            <Teacher identity={learner.identity} pose="celebrate" size={110} reduceMotion={household.settings.reduceMotion} />
            <Text style={styles.h2}>{say(shown.title, locale)}</Text>
            <Text style={styles.done}>{L({ en: 'Chapter finished!', fr: 'Chapitre terminé !', es: '¡Capítulo terminado!', pt: 'Capítulo terminado!' })}</Text>
            <Bubble text={say(shown.ending, locale)} testID="adventure-ending-text" />
            <SpriteIcon sprite="trophy" size={96} />
            <View style={styles.actions}>
              <Button title="🔊" kind="secondary" onPress={() => hear(say(shown.ending, locale))} />
              {reread ? (
                <Button title={t(locale, 'continue')} onPress={() => setReread(null)} testID="adventure-reread-close" />
              ) : upNext ? (
                <Button title={L({ en: 'Next chapter', fr: 'Chapitre suivant', es: 'Siguiente capítulo', pt: 'Próximo capítulo' })} onPress={() => void beginNext()} testID="adventure-next" />
              ) : (
                <Button title={L({ en: 'Back to my world', fr: 'Retour à mon monde', es: 'Volver a mi mundo', pt: 'Voltar ao meu mundo' })} onPress={() => router.replace('/world')} testID="adventure-world" />
              )}
            </View>
          </View>
        ) : view ? (
          <View style={[styles.card, shadow.card]} testID="adventure-chapter">
            <View style={styles.row}>
              <SpriteIcon sprite={view.adventure.sprite} size={72} />
              <View style={{ flex: 1 }}>
                <Text style={styles.kicker}>{L({ en: `Chapter ${ADVENTURES.indexOf(view.adventure) + 1}`, fr: `Chapitre ${ADVENTURES.indexOf(view.adventure) + 1}`, es: `Capítulo ${ADVENTURES.indexOf(view.adventure) + 1}`, pt: `Capítulo ${ADVENTURES.indexOf(view.adventure) + 1}` })}</Text>
                <Text style={[styles.h2, { textAlign: 'left' }]} testID="adventure-title">{say(view.adventure.title, locale)}</Text>
              </View>
            </View>
            <View style={styles.leonRow}>
              <Teacher identity={learner.identity} pose="idle" size={64} reduceMotion={household.settings.reduceMotion} />
              <View style={{ flex: 1 }}><Bubble text={say(view.adventure.intro, locale)} compact testID="adventure-intro" /></View>
            </View>
            {view.adventure.steps.map((s, i) => {
              const now = i === view.current;
              return (
                <Squish key={i} onPress={() => hear(stepText(s))} label={stepText(s)} style={[styles.step, now && styles.stepNow]} testID={`adventure-step-${i}`}>
                  <Text style={[styles.check, view.done[i] && { color: colors.success }]}>{view.done[i] ? '✓' : `${i + 1}`}</Text>
                  <Text style={styles.stepText}>{stepText(s)}</Text>
                </Squish>
              );
            })}
            {view.current >= 0 && (
              <Button title={L({ en: 'Let’s go!', fr: 'On y va !', es: '¡Vamos!', pt: 'Vamos lá!' })} onPress={() => go(view.adventure.steps[view.current]!)} testID="adventure-go" />
            )}
            <Text style={styles.small}>{L({ en: 'Each step ticks itself when you really do it. Your world stays open for free play.', fr: 'Chaque étape se coche toute seule quand tu la fais vraiment. Ton monde reste ouvert pour jouer librement.', es: 'Cada paso se marca solo cuando lo haces de verdad. Tu mundo sigue abierto para jugar libremente.', pt: 'Cada etapa se marca sozinha quando você a faz de verdade. Seu mundo continua aberto para brincar livremente.' })}</Text>
          </View>
        ) : (
          <View style={[styles.card, styles.center, shadow.card]} testID="adventure-all-done">
            <SpriteIcon sprite="trophy" size={96} />
            <Text style={styles.h2}>{L({ en: 'You finished every adventure!', fr: 'Tu as terminé toutes les aventures !', es: '¡Terminaste todas las aventuras!', pt: 'Você terminou todas as aventuras!' })}</Text>
            <Text style={styles.small}>{L({ en: 'Your world stays yours: keep playing, building and reading.', fr: 'Ton monde reste à toi : continue de jouer, construire et lire.', es: 'Tu mundo sigue siendo tuyo: sigue jugando, construyendo y leyendo.', pt: 'Seu mundo continua seu: continue brincando, construindo e lendo.' })}</Text>
            <Button title={L({ en: 'My world', fr: 'Mon monde', es: 'Mi mundo', pt: 'Meu mundo' })} onPress={() => router.replace('/world')} />
          </View>
        )}

        {finished.length > 0 && (
          <View style={[styles.card, shadow.card]} testID="adventure-finished">
            <Text style={styles.h3}>{L({ en: 'Finished chapters', fr: 'Chapitres terminés', es: 'Capítulos terminados', pt: 'Capítulos terminados' })}</Text>
            {finished.map((f) => {
              const a = adventure(f.id)!;
              return (
                <Squish key={f.id + f.startedAt} onPress={() => setReread(a)} label={say(a.title, locale)} style={styles.step} testID={`adventure-done-${a.id}`}>
                  <SpriteIcon sprite={a.sprite} size={36} />
                  <Text style={styles.stepText}>{say(a.title, locale)} ✓</Text>
                </Squish>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space.l, gap: space.m, paddingBottom: space.xxxl, alignSelf: 'center', width: '100%', maxWidth: 560 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  round: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  roundText: { fontSize: 22, fontFamily: fonts.displayBold, color: colors.ink },
  h1: { fontFamily: fonts.displayBold, fontSize: 26, color: colors.ink },
  h2: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink, textAlign: 'center' },
  h3: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.ink },
  kicker: { fontFamily: fonts.display, fontSize: 14, color: colors.inkSoft },
  done: { fontFamily: fonts.display, fontSize: 18, color: colors.success },
  card: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.m, gap: space.s },
  center: { alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  leonRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  step: { flexDirection: 'row', gap: space.s, alignItems: 'center', minHeight: 56, paddingHorizontal: space.s, borderRadius: radius.m },
  stepNow: { backgroundColor: colors.skyHigh },
  check: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.inkSoft, width: 24, textAlign: 'center' },
  stepText: { flex: 1, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, justifyContent: 'center' },
});

export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
