import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { Lexend_400Regular, Lexend_500Medium, Lexend_600SemiBold } from '@expo-google-fonts/lexend';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { keepAppOffline } from '@/services/offlineWeb';
import { LeonProvider } from '@/state/LeonContext';
import { ErrorScreen } from '@/ui/ErrorScreen';
import { colors } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
keepAppOffline();

/** Any screen that fails shows a friendly page instead of a blank one (D-054). */
export const ErrorBoundary = ErrorScreen;

export default function RootLayout() {
  const [loaded, error] = useFonts({ Fredoka_600SemiBold, Fredoka_700Bold, Lexend_400Regular, Lexend_500Medium, Lexend_600SemiBold });
  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
      <LeonProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.sky }, animation: 'fade' }} />
      </LeonProvider>
    </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
