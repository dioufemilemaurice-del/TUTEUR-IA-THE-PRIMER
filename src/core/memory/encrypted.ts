import { open, seal, type Random } from '../sync/crypto';
import type { KeyValueStorage } from './store';

/**
 * Encryption at rest for the child's records on phones (D-052). Every value
 * is sealed with AES-256-GCM under a random 256-bit device key that lives in
 * the operating system's secure store (Android Keystore / iOS Keychain), never
 * next to the data. The storage key name is bound as associated data, so a
 * record cannot be moved to another slot unnoticed.
 *
 * Records written by older versions in plain text are read once and rewritten
 * sealed (migration on first read). A record that cannot be opened (the device
 * key is gone, or the data was altered) is reported as an error, never guessed.
 */

export const SEALED_PREFIX = 'leon-enc:1:';

export class UnreadableRecordError extends Error {
  constructor(readonly key: string) {
    super(`A saved record (${key}) cannot be opened on this device. Its key may have been removed. The grown-up can delete the saved data in the parent space and start again.`);
  }
}

export class EncryptedStorage implements KeyValueStorage {
  constructor(
    private readonly inner: KeyValueStorage,
    private readonly key: () => Promise<Uint8Array>,
    private readonly random: Random,
  ) {}

  async getItem(name: string): Promise<string | null> {
    const raw = await this.inner.getItem(name);
    if (raw == null) return null;
    if (!raw.startsWith(SEALED_PREFIX)) {
      // Plain text from an older version: seal it now, keep serving it.
      await this.setItem(name, raw);
      return raw;
    }
    try {
      return open<string>(raw.slice(SEALED_PREFIX.length), await this.key(), name);
    } catch {
      throw new UnreadableRecordError(name);
    }
  }

  async setItem(name: string, value: string): Promise<void> {
    await this.inner.setItem(name, SEALED_PREFIX + seal(value, await this.key(), name, this.random));
  }

  removeItem(name: string): Promise<void> {
    return this.inner.removeItem(name);
  }
}
