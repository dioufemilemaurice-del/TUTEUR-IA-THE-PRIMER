import { Platform } from 'react-native';

/**
 * Web only: ask the browser to keep LEON's own code and sounds (public/sw.js),
 * so every screen opens without a network after the first visit. Phones carry
 * all code inside the app and skip this. Silently does nothing where service
 * workers are unavailable (sandboxed frames, the single-file demo, file://).
 */
export function keepAppOffline(): void {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return;
  navigator.serviceWorker.register('/sw.js').catch(() => undefined);
}
