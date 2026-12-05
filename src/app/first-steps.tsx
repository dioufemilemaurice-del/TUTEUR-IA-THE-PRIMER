import { Redirect, router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { shouldOfferAfterFirstLesson } from '@/core/commerce/plans';
import { chooseNextSkill } from '@/core/curriculum/engine';
import { skillTitle } from '@/core/curriculum/skills';
import { tr, type Locale } from '@/core/types';
import { worldFor } from '@/core/world';
import { plantFirstFlower } from '@/core/world/first';
import { SpriteIcon } from '@/ui/world/sprites';
import { markGrownUp } from '@/services/grownUp';
import { store, useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import { Bubble, Button, Card, Screen } from '@/ui/components';
import { goHome } from '@/ui/navigation';
import { ParentGate } from '@/ui/ParentGate';
import { Scenery } from '@/ui/Scenery';
import { colors, fonts, space } from '@/ui/theme';

/**
 * After the very first lesson (D-050), like Duolingo's "lesson complete →
 * create a profile → offer": the child hands the phone back, the grown-up
 * passes the gate, sees honest results (only what was recorded), learns where
 * progress is saved, and — once, never to the child — is shown LEON Plus.
 */
export default function FirstSteps() {
  const { household, learner, saveHousehold, saveLearner } = useLeon();
  const [planted, setPlanted] = useState(false);
  const [phase, setPhase] = useState<'handback' | 'gate' | 'results'>('handback');
  const facts = useMemo(() => {
    if (!learner) return null;
    const s = learner.episodes.reduce(
      (a, e) => ({ ok: a.ok + e.summary.independentCorrect + e.summary.assistedCorrect, tries: a.tries + e.summary.independentCorrect + e.summary.assistedCorrect + e.summary.incorrect }),
      { ok: 0, tries: 0 },
    );
    return { ...s, lessons: learner.episodes.filter((e) => e.completed).length, next: chooseNextSkill(learner, 'reading').skillId, nextMath: chooseNextSkill(learner, 'math').skillId };
  }, [learner]);

  if (!learner || !facts) return <Redirect href="/welcome" />;
  const child = learner.profile.locale;
  const locale: Locale = household.settings.parentLocale ?? child;
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const name = learner.profile.displayName || T({ en: 'your child', fr: 'votre enfant', es: 'tu hijo', pt: 'seu filho' });
  const goal = household.settings.dailyGoal;

  const plantFirst = async () => {
    const now = new Date();
    const r = plantFirstFlower(worldFor(learner, now).world, now);
    if (!r) return setPlanted(true);
    await saveLearner({ ...learner, world: r.world });
    setPlanted(true);
  };

  const finish = async () => {
    const h = await store.loadHousehold();
    const done = { ...h, onboarding: { ...h.onboarding, completedAt: new Date().toISOString() } };
    await saveHousehold(done);
    if (shouldOfferAfterFirstLesson(done, new Date())) router.replace({ pathname: '/plus', params: { from: 'onboarding' } });
    else goHome();
  };

  if (phase === 'handback') {
    return (
      <Screen tint={colors.skyHigh}>
        <Scenery />
        <View style={styles.center}>
          <Bubble
            testID="handback-bubble"
            text={!planted ? tr(child, { en: `Well done, ${learner.profile.displayName}! Leon has a seed for you. Plant your first flower!`, fr: `Bravo, ${learner.profile.displayName} ! Léon a une graine pour toi. Plante ta première fleur !`, es: `¡Muy bien, ${learner.profile.displayName}! Leon tiene una semilla para ti. ¡Planta tu primera flor!`, pt: `Muito bem, ${learner.profile.displayName}! O Leon tem uma semente para você. Plante sua primeira flor!` }) : tr(child, { en: `Well done, ${learner.profile.displayName}! Now give the phone back to your grown-up.`, fr: `Bravo, ${learner.profile.displayName} ! Maintenant, rends le téléphone à ton grand.`, es: `¡Muy bien, ${learner.profile.displayName}! Ahora devuelve el teléfono a tu adulto.`, pt: `Muito bem, ${learner.profile.displayName}! Agora devolva o celular para o seu adulto.` })}
          />
          <Teacher identity={learner.identity} pose="celebrate" size={planted ? 160 : 200} />
          {/* The first creation: it goes into the child's world and stays there. */}
          <View style={styles.first} testID="first-creation">
            <SpriteIcon sprite="flower-plant" stage={planted ? 1 : 0} size={88} />
            {planted ? (
              <Text style={styles.firstText} testID="first-creation-done">{tr(child, { en: 'Your flower is planted in your garden. It will grow, and it will wait for you!', fr: 'Ta fleur est plantée dans ton jardin. Elle va pousser, et elle t’attend !', es: 'Tu flor está plantada en tu jardín. ¡Crecerá y te esperará!', pt: 'Sua flor está plantada no seu jardim. Ela vai crescer e vai esperar por você!' })}</Text>
            ) : (
              <Button title={tr(child, { en: 'Plant my first flower', fr: 'Planter ma première fleur', es: 'Plantar mi primera flor', pt: 'Plantar minha primeira flor' })} kind="secondary" onPress={() => void plantFirst()} testID="first-creation-plant" />
            )}
          </View>
        </View>
        <View style={styles.actions}>
          <Button title={tr(child, { en: "I'm the grown-up", fr: 'Je suis l’adulte', es: 'Soy el adulto', pt: 'Sou o adulto' })} onPress={() => setPhase('gate')} testID="handback-grown-up" />
        </View>
      </Screen>
    );
  }

  if (phase === 'gate') {
    return (
      <Screen>
        <ParentGate
          locale={locale}
          onPass={() => {
            markGrownUp();
            setPhase('results');
          }}
          onCancel={() => setPhase('handback')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.h1} accessibilityRole="header" testID="first-steps-title">
          {facts.lessons
            ? T({ en: `${name}'s first lesson is done`, fr: `La première leçon de ${name} est terminée`, es: `La primera lección de ${name} está hecha`, pt: `A primeira lição de ${name} terminou` })
            : T({ en: `${name}'s first steps with Leon`, fr: `Les premiers pas de ${name} avec Léon`, es: `Los primeros pasos de ${name} con Leon`, pt: `Os primeiros passos de ${name} com o Leon` })}
        </Text>
        <Card testID="first-steps-facts">
          <Text style={styles.line}>
            {facts.tries
              ? T({ en: `${facts.ok} correct answers out of ${facts.tries} tries.`, fr: `${facts.ok} bonne${facts.ok > 1 ? 's' : ''} réponse${facts.ok > 1 ? 's' : ''} sur ${facts.tries} essai${facts.tries > 1 ? 's' : ''}.`, es: `${facts.ok} respuestas correctas de ${facts.tries} intentos.`, pt: `${facts.ok} respostas certas em ${facts.tries} tentativas.` })
              : T({ en: `${name} stopped before answering, and that is fine. Nothing was counted; Leon will start from the same place next time.`, fr: `La leçon s’est arrêtée avant la première réponse, et ce n’est pas grave. Rien n’a été compté ; Léon reprendra au même endroit la prochaine fois.`, es: `La lección terminó antes de la primera respuesta, y no pasa nada. No se contó nada; Leon empezará en el mismo punto la próxima vez.`, pt: `A lição parou antes da primeira resposta, e tudo bem. Nada foi contado; o Leon começa do mesmo ponto da próxima vez.` })}
          </Text>
          <Text style={styles.line}>
            {T({ en: 'Next in reading: ', fr: 'Prochaine étape en lecture : ', es: 'Siguiente en lectura: ', pt: 'Próximo em leitura: ' })}
            <Text style={styles.strong}>{skillTitle(facts.next, child)}</Text>
          </Text>
          <Text style={styles.line}>
            {T({ en: 'Next in numbers: ', fr: 'Prochaine étape en nombres : ', es: 'Siguiente en números: ', pt: 'Próximo em números: ' })}
            <Text style={styles.strong}>{skillTitle(facts.nextMath, child)}</Text>
          </Text>
          {goal ? (
            <Text style={styles.line}>
              {T({ en: `Daily goal: ${goal} minutes. Leon will suggest a short path each day; missing a day costs nothing.`, fr: `Objectif du jour : ${goal} minutes. Léon proposera un petit parcours chaque jour ; sauter un jour ne fait rien perdre.`, es: `Meta diaria: ${goal} minutos. Leon propondrá un camino corto cada día; saltarse un día no quita nada.`, pt: `Meta diária: ${goal} minutos. O Leon vai sugerir uma trilha curta por dia; pular um dia não tira nada.` })}
            </Text>
          ) : null}
          <Text style={styles.note}>
            {T({ en: 'Only what happened in the lesson is shown here. One lesson is a first look, not a test result.', fr: 'Seul ce qui s’est passé pendant la leçon est montré ici. Une leçon est un premier aperçu, pas un résultat de test.', es: 'Solo se muestra lo que pasó en la lección. Una lección es un primer vistazo, no un resultado de examen.', pt: 'Só aparece aqui o que aconteceu na lição. Uma lição é uma primeira impressão, não um resultado de prova.' })}
          </Text>
        </Card>
        <Card testID="first-steps-save">
          <Text style={styles.h2}>{T({ en: 'Where progress is kept', fr: 'Où les progrès sont gardés', es: 'Dónde se guarda el progreso', pt: 'Onde o progresso fica guardado' })}</Text>
          <Text style={styles.line}>
            {T({ en: 'On this device only. No account is needed and nothing is sent anywhere. To share progress with another phone, create a family in the parent space later.', fr: 'Uniquement sur cet appareil. Aucun compte n’est nécessaire et rien n’est envoyé. Pour partager les progrès avec un autre téléphone, créez une famille plus tard dans l’espace parent.', es: 'Solo en este dispositivo. No hace falta cuenta y no se envía nada. Para compartir el progreso con otro teléfono, crea una familia más tarde en el espacio para padres.', pt: 'Só neste aparelho. Não precisa de conta e nada é enviado. Para compartilhar com outro celular, crie uma família depois no espaço dos pais.' })}
          </Text>
        </Card>
        <Button title={T({ en: 'Continue', fr: 'Continuer', es: 'Continuar', pt: 'Continuar' })} onPress={finish} testID="first-steps-continue" />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.l, padding: space.xl },
  actions: { padding: space.xl },
  scroll: { padding: space.xl, gap: space.l, maxWidth: 640, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, color: colors.ink },
  h2: { fontFamily: fonts.display, fontSize: 20, color: colors.ink, marginBottom: space.s },
  line: { fontFamily: fonts.body, fontSize: 17, lineHeight: 25, color: colors.ink, marginBottom: space.s },
  strong: { fontFamily: fonts.reading },
  first: { alignItems: 'center', gap: space.s, backgroundColor: colors.paper, borderRadius: 24, padding: space.m, maxWidth: 360 },
  firstText: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: colors.ink, textAlign: 'center' },
  note: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.inkSoft },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
