import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { annualSaving, FEATURE_ROWS, featureText, hasPlus, perMonth, planName, PLANS, renewalText, trialTimeline, type PlanDef, type PlanId } from '@/core/commerce/plans';
import { DEFAULT_IDENTITY } from '@/core/memory/schema';
import { tr, type Locale } from '@/core/types';
import { markGrownUp, grownUpRecently } from '@/services/grownUp';
import { buy, loadStore, restore, type StoreProduct, type StoreState } from '@/services/purchases';
import { scheduleTrialReminder } from '@/services/reminder';
import { useLeon } from '@/state/LeonContext';
import { Teacher } from '@/ui/avatar/Teacher';
import { Badge, Button, Screen, Squish } from '@/ui/components';
import { goHome } from '@/ui/navigation';
import { ParentGate } from '@/ui/ParentGate';
import { colors, fonts, radius, shadow, space } from '@/ui/theme';

/**
 * LEON Plus paywall (D-049), for grown-ups only, behind the parental gate.
 * Laid out like the best-known subscription screens (a free-trial headline,
 * what you get, a trial timeline with a reminder before the first charge, plan
 * cards with the yearly plan pre-selected), without their pressure tricks: no
 * countdown, no fake discount, no guilt; "Not now" is as easy to find as
 * "Start"; prices and trial length come only from the store; and lessons stay
 * free whatever the grown-up decides.
 */
export default function Plus() {
  const { household, learner, saveHousehold, track } = useLeon();
  const params = useLocalSearchParams<{ from?: string }>();
  const locale: Locale = household.settings.parentLocale ?? learner?.profile.locale ?? 'en-US';
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const [gate, setGate] = useState(!grownUpRecently());
  const [store, setStore] = useState<StoreState | null>(null);
  const [pick, setPick] = useState<PlanId>('plus-annual');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const now = new Date();
  const subscribed = hasPlus(household.entitlement, now);

  useEffect(() => {
    if (gate) return;
    let live = true;
    void loadStore().then((s) => live && setStore(s));
    if (params.from === 'onboarding' && !household.paywallSeenAt) void saveHousehold({ ...household, paywallSeenAt: new Date().toISOString() });
    track({ e: 'paywall_view', k: params.from ?? 'parent' });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate]);

  const close = () => {
    if (params.from === 'onboarding' || !router.canGoBack()) goHome();
    else router.back();
  };

  if (gate) {
    return (
      <Screen tint={colors.skyHigh}>
        <ParentGate
          onPass={() => {
            markGrownUp();
            setGate(false);
          }}
          onCancel={close}
          locale={locale}
          announce
        />
      </Screen>
    );
  }

  const products: StoreProduct[] = store?.available ? store.products : [];
  const productFor = (p: PlanDef) => products.find((x) => x.productId === p.productId);
  const plan = PLANS.find((p) => p.id === pick)!;
  const chosen = productFor(plan);
  const trialDays = chosen?.trialDays;
  const monthly = productFor(PLANS.find((p) => p.id === 'plus-monthly')!);
  const saving = annualSaving(monthly?.price, productFor(PLANS.find((p) => p.id === 'plus-annual')!)?.price);
  const timeline = trialDays ? trialTimeline(now, trialDays) : null;
  const day = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'long' });
  const period = (p: PlanDef) => (p.period === 'year' ? T({ en: 'per year', fr: 'par an', es: 'al año', pt: 'por ano' }) : T({ en: 'per month', fr: 'par mois', es: 'al mes', pt: 'por mês' }));

  const unavailable =
    !store
      ? null
      : !store.available
        ? store.reason === 'web'
          ? T({ en: 'Subscriptions are bought in the iPhone, iPad or Android app. This web preview sells nothing.', fr: 'L’abonnement s’achète dans l’application iPhone, iPad ou Android. Cet aperçu web ne vend rien.', es: 'La suscripción se compra en la app de iPhone, iPad o Android. Esta vista previa web no vende nada.', pt: 'A assinatura é comprada no app de iPhone, iPad ou Android. Esta prévia web não vende nada.' })
          : store.reason === 'not-set-up'
            ? T({ en: 'LEON Plus is not on sale in this build yet: the store products are not set up.', fr: 'LEON Plus n’est pas encore en vente dans cette version : les produits ne sont pas configurés dans le store.', es: 'LEON Plus aún no está a la venta en esta versión: los productos no están configurados en la tienda.', pt: 'O LEON Plus ainda não está à venda nesta versão: os produtos não estão configurados na loja.' })
            : T({ en: 'The store could not be reached. Check the connection and try again.', fr: 'Le store est injoignable. Vérifiez la connexion et réessayez.', es: 'No se pudo conectar con la tienda. Revise la conexión e inténtelo de nuevo.', pt: 'Não foi possível acessar a loja. Verifique a conexão e tente de novo.' })
        : null;

  const start = async () => {
    if (!chosen || busy) return;
    setBusy(true);
    setNote(null);
    const r = await buy(plan, chosen, household.settings.mode === 'connected' ? household.settings.serverUrl : null);
    setBusy(false);
    if (r.ok) {
      await saveHousehold({ ...household, entitlement: r.entitlement });
      if (timeline) void scheduleTrialReminder(timeline.reminder, locale);
      track({ e: 'plus_started', k: plan.id });
      setNote(T({ en: 'Thank you! LEON Plus is on.', fr: 'Merci ! LEON Plus est activé.', es: '¡Gracias! LEON Plus está activado.', pt: 'Obrigado! O LEON Plus está ativado.' }));
    } else if (r.reason === 'pending') setNote(T({ en: 'The store is still confirming the payment. Plus turns on when it is done.', fr: 'Le store confirme encore le paiement. Plus s’activera ensuite.', es: 'La tienda aún confirma el pago. Plus se activará después.', pt: 'A loja ainda está confirmando o pagamento. O Plus será ativado depois.' }));
    else if (r.reason !== 'cancelled') setNote(T({ en: 'The purchase did not go through. Nothing was charged.', fr: 'L’achat n’a pas abouti. Rien n’a été prélevé.', es: 'La compra no se completó. No se cobró nada.', pt: 'A compra não foi concluída. Nada foi cobrado.' }));
  };

  const doRestore = async () => {
    const r = await restore(household.settings.mode === 'connected' ? household.settings.serverUrl : null);
    if (r === 'unavailable') return setNote(unavailable ?? T({ en: 'The store could not be reached.', fr: 'Le store est injoignable.', es: 'No se pudo conectar con la tienda.', pt: 'Não foi possível acessar a loja.' }));
    if (!r) return setNote(T({ en: 'No LEON Plus subscription was found for this store account.', fr: 'Aucun abonnement LEON Plus trouvé pour ce compte.', es: 'No se encontró ninguna suscripción LEON Plus para esta cuenta.', pt: 'Nenhuma assinatura LEON Plus encontrada para esta conta.' }));
    await saveHousehold({ ...household, entitlement: r });
    setNote(T({ en: 'LEON Plus restored.', fr: 'LEON Plus restauré.', es: 'LEON Plus restaurado.', pt: 'LEON Plus restaurado.' }));
  };

  // Demo builds only, and labelled: lets a tester see the Plus features without paying.
  const demoUnlock = async () => {
    await saveHousehold({ ...household, entitlement: { plan: 'plus-family', source: 'demo', startedAt: now.toISOString(), expiresAt: new Date(now.getTime() + 7 * 86_400_000).toISOString() } });
    setNote(T({ en: 'Demo: Plus features are unlocked for 7 days on this device. No payment, nothing sent.', fr: 'Démo : les fonctions Plus sont débloquées 7 jours sur cet appareil. Aucun paiement, rien n’est envoyé.', es: 'Demo: las funciones Plus están desbloqueadas 7 días en este dispositivo. Sin pago, nada se envía.', pt: 'Demo: os recursos Plus estão liberados por 7 dias neste aparelho. Sem pagamento, nada é enviado.' }));
  };

  const openLegal = () => {
    const url = Platform.OS === 'ios' ? 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/' : 'https://play.google.com/about/play-terms/';
    void Linking.openURL(url);
  };

  const headline = subscribed
    ? T({ en: 'LEON Plus is on', fr: 'LEON Plus est activé', es: 'LEON Plus está activado', pt: 'O LEON Plus está ativado' })
    : trialDays
      ? T({ en: `Try LEON Plus free for ${trialDays} days`, fr: `Essayez LEON Plus gratuitement pendant ${trialDays} jours`, es: `Prueba LEON Plus gratis durante ${trialDays} días`, pt: `Experimente o LEON Plus grátis por ${trialDays} dias` })
      : T({ en: 'More books and extras with LEON Plus', fr: 'Plus de livres et de bonus avec LEON Plus', es: 'Más libros y extras con LEON Plus', pt: 'Mais livros e extras com o LEON Plus' });

  return (
    <Screen tint="#FFF7E6">
      <ScrollView contentContainerStyle={styles.scroll} testID="paywall">
        <View style={styles.top}>
          <Squish onPress={close} label={T({ en: 'Close', fr: 'Fermer', es: 'Cerrar', pt: 'Fechar' })} style={styles.close} testID="paywall-close">
            <Svg width={18} height={18} viewBox="0 0 18 18">
              <Path d="M3 3l12 12M15 3L3 15" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" />
            </Svg>
          </Squish>
          <Badge text="LEON Plus" tone="ok" />
        </View>
        <View style={styles.hero}>
          <Teacher identity={learner?.identity ?? DEFAULT_IDENTITY} pose="celebrate" size={130} />
          <Text style={styles.h1} accessibilityRole="header" testID="paywall-title">{headline}</Text>
          <Text style={styles.lead}>
            {T({ en: 'Every lesson stays free, always. Plus adds the extras around them.', fr: 'Toutes les leçons restent gratuites, pour toujours. Plus ajoute les bonus autour.', es: 'Todas las lecciones siguen gratis, siempre. Plus añade los extras.', pt: 'Todas as lições continuam grátis, sempre. O Plus acrescenta os extras.' })}
          </Text>
        </View>

        <View style={[styles.card, shadow.card]} testID="paywall-features">
          <View style={styles.tableHead}>
            <Text style={[styles.th, { flex: 1 }]} />
            <Text style={styles.th}>{T({ en: 'Free', fr: 'Gratuit', es: 'Gratis', pt: 'Grátis' })}</Text>
            <Text style={[styles.th, { color: '#2E6E40' }]}>Plus</Text>
          </View>
          {FEATURE_ROWS.map((r, i) => (
            <View key={i} style={styles.tr}>
              <Text style={styles.td}>{featureText(r, locale)}</Text>
              <View style={styles.mark}>{r.free ? <Tick /> : <Dash />}</View>
              <View style={styles.mark}>
                <Tick />
              </View>
            </View>
          ))}
        </View>

        {!subscribed && timeline && (
          <View style={[styles.card, shadow.card, { gap: space.m }]} testID="paywall-timeline">
            <Text style={styles.h2}>{T({ en: 'How the free trial works', fr: 'Comment marche l’essai gratuit', es: 'Cómo funciona la prueba gratuita', pt: 'Como funciona o teste grátis' })}</Text>
            <Step n={0} title={T({ en: 'Today', fr: 'Aujourd’hui', es: 'Hoy', pt: 'Hoje' })} body={T({ en: 'Every Plus extra opens.', fr: 'Tous les bonus Plus s’ouvrent.', es: 'Se abren todos los extras Plus.', pt: 'Todos os extras Plus são liberados.' })} />
            <Step n={1} title={day(timeline.reminder)} body={T({ en: 'We remind you on this device that the trial is ending.', fr: 'Un rappel sur cet appareil vous prévient de la fin de l’essai.', es: 'Un aviso en este dispositivo le recuerda que la prueba termina.', pt: 'Um lembrete neste aparelho avisa que o teste está acabando.' })} />
            <Step n={2} last title={day(timeline.charge)} body={T({ en: 'The subscription starts, unless you cancelled before.', fr: 'L’abonnement commence, sauf si vous avez résilié avant.', es: 'Empieza la suscripción, salvo que la haya cancelado antes.', pt: 'A assinatura começa, a menos que você tenha cancelado antes.' })} />
          </View>
        )}

        {!subscribed && (
          <View style={{ gap: space.s }} accessibilityRole="radiogroup">
            {PLANS.map((p) => {
              const pr = productFor(p);
              const on = p.id === pick;
              const pm = p.period === 'year' ? perMonth(pr?.price, pr?.currency, locale) : undefined;
              return (
                <Squish key={p.id} role="radio" selected={on} onPress={() => setPick(p.id)} haptic="select" testID={`plan-${p.id}`} style={[styles.plan, on && styles.planOn]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planName}>{planName(p.id, locale)}</Text>
                    <Text style={styles.planSub}>
                      {pr ? `${pr.displayPrice} ${period(p)}` : T({ en: 'Price shown by the store', fr: 'Prix affiché par le store', es: 'Precio indicado por la tienda', pt: 'Preço mostrado pela loja' })}
                      {pm ? ` · ${pm} ${T({ en: 'a month', fr: 'par mois', es: 'al mes', pt: 'por mês' })}` : ''}
                    </Text>
                    {p.family && <Text style={styles.planSub}>{T({ en: 'Up to 4 children, family sync', fr: 'Jusqu’à 4 enfants, synchronisation familiale', es: 'Hasta 4 niños, sincronización familiar', pt: 'Até 4 crianças, sincronização familiar' })}</Text>}
                  </View>
                  {p.id === 'plus-annual' && saving ? <Badge text={T({ en: `Save ${saving}%`, fr: `−${saving} %`, es: `Ahorra ${saving} %`, pt: `Economize ${saving}%` })} tone="ok" /> : null}
                </Squish>
              );
            })}
          </View>
        )}

        {unavailable && <Badge text={unavailable} tone="warn" />}
        {note && <Text style={styles.note} testID="paywall-note" accessibilityLiveRegion="polite">{note}</Text>}

        {!subscribed && (
          <>
            <Button
              title={trialDays ? T({ en: 'Start my free trial', fr: 'Commencer l’essai gratuit', es: 'Empezar la prueba gratis', pt: 'Começar o teste grátis' }) : T({ en: 'Subscribe', fr: 'S’abonner', es: 'Suscribirse', pt: 'Assinar' })}
              onPress={start}
              disabled={!chosen || busy}
              testID="paywall-start"
            />
            {chosen && <Text style={styles.fine}>{renewalText(locale, trialDays ?? 0, `${chosen.displayPrice} ${period(plan)}`)}</Text>}
            <Text style={styles.fine} testID="paywall-keeps">{T({ en: 'If Plus ends, your child keeps their world, creations and progress. Only the Plus extras pause.', fr: 'Si Plus s’arrête, votre enfant garde son monde, ses créations et ses progrès. Seuls les extras Plus sont mis en pause.', es: 'Si Plus termina, su hijo conserva su mundo, sus creaciones y su progreso. Solo se pausan los extras de Plus.', pt: 'Se o Plus terminar, a criança mantém o mundo, as criações e o progresso. Só os extras do Plus ficam pausados.' })}</Text>
          </>
        )}
        <Button title={subscribed ? T({ en: 'Done', fr: 'Terminé', es: 'Listo', pt: 'Pronto' }) : T({ en: 'Not now, continue for free', fr: 'Pas maintenant, continuer gratuitement', es: 'Ahora no, seguir gratis', pt: 'Agora não, continuar grátis' })} kind="secondary" onPress={close} testID="paywall-not-now" />

        <View style={styles.links}>
          <Squish onPress={doRestore} label={T({ en: 'Restore purchases', fr: 'Restaurer les achats', es: 'Restaurar compras', pt: 'Restaurar compras' })} testID="paywall-restore" style={styles.linkBtn}>
            <Text style={styles.link}>{T({ en: 'Restore purchases', fr: 'Restaurer les achats', es: 'Restaurar compras', pt: 'Restaurar compras' })}</Text>
          </Squish>
          <Squish onPress={() => router.push({ pathname: '/privacy' })} label={T({ en: 'Privacy', fr: 'Confidentialité', es: 'Privacidad', pt: 'Privacidade' })} style={styles.linkBtn}>
            <Text style={styles.link}>{T({ en: 'Privacy', fr: 'Confidentialité', es: 'Privacidad', pt: 'Privacidade' })}</Text>
          </Squish>
          {Platform.OS !== 'web' && (
            <Squish onPress={openLegal} label={T({ en: 'Terms of use', fr: 'Conditions d’utilisation', es: 'Condiciones de uso', pt: 'Termos de uso' })} style={styles.linkBtn}>
              <Text style={styles.link}>{T({ en: 'Terms of use', fr: 'Conditions d’utilisation', es: 'Condiciones de uso', pt: 'Termos de uso' })}</Text>
            </Squish>
          )}
        </View>
        {household.settings.mode === 'demo' && store && !store.available && !subscribed && (
          <Button title={T({ en: 'Demo: try Plus without paying (7 days)', fr: 'Démo : essayer Plus sans payer (7 jours)', es: 'Demo: probar Plus sin pagar (7 días)', pt: 'Demo: testar o Plus sem pagar (7 dias)' })} kind="quiet" onPress={demoUnlock} testID="paywall-demo-unlock" />
        )}
      </ScrollView>
    </Screen>
  );
}

function Step({ n, title, body, last }: { n: number; title: string; body: string; last?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.m }}>
      <View style={{ alignItems: 'center' }}>
        <View style={[styles.dot, n === 0 && { backgroundColor: colors.marigoldDeep }]}>
          <Text style={styles.dotText}>{n + 1}</Text>
        </View>
        {!last && <View style={styles.line} />}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : space.s }}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepBody}>{body}</Text>
      </View>
    </View>
  );
}

const Tick = () => (
  <Svg width={22} height={22} viewBox="0 0 22 22" accessibilityLabel="yes">
    <Circle cx={11} cy={11} r={10} fill={colors.meadowDeep} />
    <Path d="M6 11.5l3.2 3L16 8" stroke="#fff" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const Dash = () => (
  <Svg width={22} height={22} viewBox="0 0 22 22" accessibilityLabel="no">
    <Path d="M7 11h8" stroke="#B9C6DD" strokeWidth={2.6} strokeLinecap="round" />
  </Svg>
);

const styles = StyleSheet.create({
  scroll: { padding: space.l, gap: space.l, paddingBottom: space.xl * 2 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  hero: { alignItems: 'center', gap: space.s },
  h1: { fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 34, color: colors.ink, textAlign: 'center' },
  h2: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
  lead: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.inkSoft, textAlign: 'center', maxWidth: 460 },
  card: { backgroundColor: colors.paper, borderRadius: radius.l, padding: space.l },
  tableHead: { flexDirection: 'row', alignItems: 'center', paddingBottom: space.s },
  th: { width: 56, textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.inkSoft },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#EEF2F8' },
  td: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.ink, paddingRight: space.s },
  mark: { width: 56, alignItems: 'center' },
  dot: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.meadowDeep, alignItems: 'center', justifyContent: 'center' },
  dotText: { color: '#fff', fontFamily: fonts.display, fontSize: 15 },
  line: { width: 3, flex: 1, minHeight: 18, backgroundColor: '#D7E3F0', marginVertical: 2 },
  stepTitle: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  stepBody: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.inkSoft },
  plan: { flexDirection: 'row', alignItems: 'center', gap: space.m, backgroundColor: colors.paper, borderRadius: radius.l, padding: space.l, borderWidth: 3, borderColor: 'transparent', minHeight: 64 },
  planOn: { borderColor: colors.marigold, backgroundColor: '#FFFBEF' },
  planName: { fontFamily: fonts.display, fontSize: 19, color: colors.ink },
  planSub: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft, marginTop: 2 },
  fine: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.inkSoft, textAlign: 'center' },
  note: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink, textAlign: 'center' },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.m },
  linkBtn: { minHeight: 44, justifyContent: 'center' },
  link: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.consonant, textDecorationLine: 'underline' },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
