import { getRandomBytes } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { b64, unb64 } from '@/core/sync/crypto';

/**
 * The device key that seals LEON's records at rest (D-052). Made once on the
 * device from the system's secure random source and kept in the OS secure
 * store (Android Keystore / iOS Keychain): readable only by this app, after
 * the first unlock, and never part of a backup or a transfer to a new phone.
 */
const NAME = 'leon.storage.key.v1';
let pending: Promise<Uint8Array> | null = null;

export function deviceKey(): Promise<Uint8Array> {
  pending ??= (async () => {
    const saved = await SecureStore.getItemAsync(NAME);
    if (saved) return unb64(saved);
    const key = getRandomBytes(32);
    await SecureStore.setItemAsync(NAME, b64(key), { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY });
    return key;
  })().catch((e) => {
    pending = null;
    throw e;
  });
  return pending;
}

export const deviceRandom = (n: number) => getRandomBytes(n);
