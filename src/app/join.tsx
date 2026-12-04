import { router } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { PRIVACY_POLICY_VERSION } from '@/core/safety/privacy-policy';
import { tr, type Locale } from '@/core/types';
import { markGrownUp } from '@/services/grownUp';
import * as sync from '@/services/sync';
import { store, useLeon } from '@/state/LeonContext';
import { Button, Card, Screen, Squish } from '@/ui/components';
import { goHome } from '@/ui/navigation';
import { ParentGate } from '@/ui/ParentGate';
import { colors, fonts, radius, space } from '@/ui/theme';

/**
 * "I already have an account" (D-050). LEON has no accounts: a family is a
 * code made on another phone (parent space → family sync). This screen joins
 * it and brings the children's progress here — end-to-end encrypted with the
 * family secret, which never leaves the phones.
 */
function deviceLocale(): Locale {
  const l = (Intl.DateTimeFormat().resolvedOptions().locale || 'en').slice(0, 2);
  return l === 'fr' ? 'fr-FR' : l === 'es' ? 'es-ES' : l === 'pt' ? 'pt-BR' : 'en-US';
}

export default function Join() {
  const { household, reload } = useLeon();
  const [locale] = useState(deviceLocale);
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const [passed, setPassed] = useState(false);
  const [server, setServer] = useState(household.settings.serverUrl ?? '');
  const [code, setCode] = useState('');
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (!passed) {
    return (
      <Screen>
        <ParentGate
          locale={locale}
          onPass={() => {
            markGrownUp();
            setPassed(true);
          }}
          onCancel={() => router.back()}
        />
      </Screen>
    );
  }

  const ready = /^https?:\/\/\S+$/.test(server.trim()) && /^\d{6}$/.test(code.trim()) && secret.trim().length >= 8;

  const join = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const base = server.trim().replace(/\/$/, '');
      const fam = await sync.joinFamily(base, code.trim(), secret.trim());
      const r = await sync.pullLearners(base, fam);
      for (const m of r?.learners ?? []) await store.saveLearner(m);
      const h = await store.loadHousehold();
      const ids = [...new Set([...h.learnerIds, ...(r?.learners ?? []).map((m) => m.profile.id)])];
      await store.saveHousehold({
        ...h,
        learnerIds: ids,
        activeLearnerId: h.activeLearnerId ?? ids[0],
        consent: h.consent ?? { parentVerifiedAt: new Date().toISOString(), noticeVersion: PRIVACY_POLICY_VERSION, voiceProcessing: false, cloudAI: false },
        settings: { ...h.settings, serverUrl: base, parentLocale: h.settings.parentLocale ?? locale },
        family: { ...fam, versions: { ...fam.versions, learners: r?.version ?? 0 } },
        onboarding: { ...h.onboarding, completedAt: new Date().toISOString() },
      });
      await reload();
      if (!ids.length) {
        setMsg(T({ en: 'Joined, but this family has no saved children yet. Set one up now.', fr: 'Famille rejointe, mais aucun enfant n’y est encore enregistré. Créez-en un maintenant.', es: 'Te uniste, pero esta familia aún no tiene niños guardados. Crea uno ahora.', pt: 'Entrou, mas esta família ainda não tem crianças salvas. Crie uma agora.' }));
        router.replace('/setup');
        return;
      }
      goHome();
    } catch (e) {
      setMsg(T({ en: `Could not join: ${(e as Error).message}. Check the address, the code (it expires after a few minutes) and the secret.`, fr: `Impossible de rejoindre : ${(e as Error).message}. Vérifiez l’adresse, le code (il expire après quelques minutes) et le secret.`, es: `No se pudo unir: ${(e as Error).message}. Revisa la dirección, el código (caduca en unos minutos) y el secreto.`, pt: `Não foi possível entrar: ${(e as Error).message}. Confira o endereço, o código (expira em poucos minutos) e o segredo.` }));
    } finally {
      setBusy(false);
    }
  };

  const field = (label: string, value: string, set: (v: string) => void, testID: string, extra?: object) => (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput value={value} onChangeText={set} style={styles.input} accessibilityLabel={label} testID={testID} autoCapitalize="none" autoCorrect={false} placeholderTextColor="#9AA3C4" {...extra} />
    </>
  );

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.h1} accessibilityRole="header">{T({ en: 'Join your family', fr: 'Rejoindre votre famille', es: 'Unirse a tu familia', pt: 'Entrar na sua família' })}</Text>
          <Text style={styles.p}>
            {T({ en: 'On the phone that already has LEON: Parent space → Family sync → “Add a phone”. It shows a 6-digit code and the family secret.', fr: 'Sur le téléphone qui a déjà LEON : Espace parent → Synchronisation familiale → « Ajouter un téléphone ». Il affiche un code à 6 chiffres et le secret de la famille.', es: 'En el teléfono que ya tiene LEON: Espacio para padres → Sincronizar familia → «Añadir un teléfono». Muestra un código de 6 cifras y el secreto familiar.', pt: 'No celular que já tem o LEON: Espaço dos pais → Sincronizar família → “Adicionar um celular”. Ele mostra um código de 6 dígitos e o segredo da família.' })}
          </Text>
          <Card>
            {field(T({ en: 'Family server address', fr: 'Adresse du serveur familial', es: 'Dirección del servidor familiar', pt: 'Endereço do servidor da família' }), server, setServer, 'join-server', { placeholder: 'https://…', keyboardType: 'url' })}
            {field(T({ en: '6-digit code', fr: 'Code à 6 chiffres', es: 'Código de 6 cifras', pt: 'Código de 6 dígitos' }), code, (v) => setCode(v.replace(/\D/g, '').slice(0, 6)), 'join-code', { keyboardType: 'number-pad', placeholder: '123456' })}
            {field(T({ en: 'Family secret', fr: 'Secret de la famille', es: 'Secreto familiar', pt: 'Segredo da família' }), secret, setSecret, 'join-secret', { secureTextEntry: true })}
          </Card>
          <Text style={styles.small}>
            {T({ en: `By joining you accept the same privacy notice (${PRIVACY_POLICY_VERSION}) as on the first phone. Progress is encrypted with the family secret; the server cannot read it.`, fr: `En rejoignant, vous acceptez la même notice de confidentialité (${PRIVACY_POLICY_VERSION}) que sur le premier téléphone. Les progrès sont chiffrés avec le secret de la famille ; le serveur ne peut pas les lire.`, es: `Al unirte aceptas el mismo aviso de privacidad (${PRIVACY_POLICY_VERSION}) que en el primer teléfono. El progreso se cifra con el secreto familiar; el servidor no puede leerlo.`, pt: `Ao entrar, você aceita o mesmo aviso de privacidade (${PRIVACY_POLICY_VERSION}) do primeiro celular. O progresso é criptografado com o segredo da família; o servidor não consegue lê-lo.` })}
          </Text>
          <Squish onPress={() => router.push({ pathname: '/privacy', params: { lang: locale.slice(0, 2) } })} haptic="select" label={T({ en: 'Read the privacy policy', fr: 'Lire la politique de confidentialité', es: 'Leer la política de privacidad', pt: 'Ler a política de privacidade' })} testID="join-privacy">
            <Text style={styles.link}>{T({ en: 'Read the privacy policy', fr: 'Lire la politique de confidentialité', es: 'Leer la política de privacidad', pt: 'Ler a política de privacidade' })}</Text>
          </Squish>
          {msg ? <Text style={styles.msg} accessibilityLiveRegion="polite" testID="join-msg">{msg}</Text> : null}
          <Button title={busy ? T({ en: 'Joining…', fr: 'Connexion…', es: 'Uniendo…', pt: 'Entrando…' }) : T({ en: 'Join and bring the progress here', fr: 'Rejoindre et récupérer les progrès', es: 'Unirse y traer el progreso', pt: 'Entrar e trazer o progresso' })} onPress={join} disabled={!ready || busy} testID="join-go" />
          <Button title={T({ en: 'Start fresh instead', fr: 'Plutôt commencer à zéro', es: 'Mejor empezar de cero', pt: 'Começar do zero' })} kind="secondary" onPress={() => router.replace('/setup')} testID="join-start-fresh" />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.xl, gap: space.l, maxWidth: 560, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: fonts.display, fontSize: 28, color: colors.ink },
  p: { fontFamily: fonts.body, fontSize: 17, lineHeight: 25, color: colors.ink },
  label: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink, marginTop: space.s, marginBottom: space.xs },
  input: { fontFamily: fonts.body, fontSize: 18, color: colors.ink, borderWidth: 2, borderColor: '#D6E6F5', borderRadius: radius.m, paddingHorizontal: space.m, minHeight: 52, backgroundColor: colors.paper },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  link: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.ink, textDecorationLine: 'underline' },
  msg: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.ink },
});

/** A failure on this screen shows the friendly error page in its place (D-054). */
export { ErrorScreen as ErrorBoundary } from '@/ui/ErrorScreen';
