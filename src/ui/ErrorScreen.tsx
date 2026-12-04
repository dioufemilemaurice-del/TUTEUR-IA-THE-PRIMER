import { router, usePathname } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tr, type Locale } from '@/core/types';
import { store } from '@/state/LeonContext';
import { colors, fonts, radius, space } from '@/ui/theme';

/**
 * Shown instead of a blank or technical page when a screen fails (D-054).
 * Deliberately plain (no animation, no avatar, no gesture library) so that it
 * still renders when one of those is what failed. The problem is written to
 * the local error log (screen + first line of the message) for the parent
 * space; nothing is sent anywhere.
 */
function deviceLocale(): Locale {
  const l = (Intl.DateTimeFormat().resolvedOptions().locale || 'en').slice(0, 2);
  return l === 'fr' ? 'fr-FR' : l === 'es' ? 'es-ES' : l === 'pt' ? 'pt-BR' : 'en-US';
}

export function ErrorScreen({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  // Each screen exports this boundary, so the path is the failed screen's; the
  // root boundary only sees "/", and on the web the address bar knows better.
  const pathname = usePathname();
  const where = pathname && pathname !== '/' ? pathname : (typeof window !== 'undefined' && window.location?.pathname) || '/';
  const locale = deviceLocale();
  useEffect(() => {
    void store.logError(where || '/', `${error?.name ?? 'Error'}: ${error?.message ?? ''}`).catch(() => {});
  }, [error, where]);
  const home = () => {
    try {
      router.replace('/');
    } catch {
      void retry();
    }
  };
  return (
    <View style={styles.wrap} testID="error-screen">
      <Text style={styles.big} accessibilityRole="header">
        {tr(locale, { en: 'Oops! Leon tripped over a book.', fr: 'Oups ! Léon a trébuché sur un livre.', es: '¡Uy! Leon tropezó con un libro.', pt: 'Ops! O Leon tropeçou num livro.' })}
      </Text>
      <Text style={styles.small}>
        {tr(locale, { en: 'It is not your fault. Your progress is safe.', fr: 'Ce n’est pas de ta faute. Tes progrès sont bien gardés.', es: 'No es culpa tuya. Tu progreso está a salvo.', pt: 'Não é culpa sua. Seu progresso está guardado.' })}
      </Text>
      <Pressable onPress={() => void retry()} style={[styles.btn, styles.primary]} accessibilityRole="button" testID="error-retry">
        <Text style={styles.btnText}>{tr(locale, { en: 'Try again', fr: 'Réessayer', es: 'Intentar de nuevo', pt: 'Tentar de novo' })}</Text>
      </Pressable>
      <Pressable onPress={home} style={styles.btn} accessibilityRole="button" testID="error-home">
        <Text style={styles.btnText}>{tr(locale, { en: 'Back to the start', fr: 'Retour au début', es: 'Volver al inicio', pt: 'Voltar ao início' })}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.m },
  big: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, color: colors.ink, textAlign: 'center' },
  small: { fontFamily: fonts.body, fontSize: 18, lineHeight: 25, color: colors.inkSoft, textAlign: 'center', maxWidth: 420 },
  btn: { minHeight: 60, minWidth: 260, borderRadius: radius.l, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, backgroundColor: colors.paper },
  primary: { backgroundColor: colors.marigold },
  btnText: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
});
