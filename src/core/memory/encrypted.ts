import { b64, open, seal, unb64, type Random } from '../sync/crypto';
import type { KeyValueStorage } from './store';

/**
 * Encryption at rest for the child's records on phones (D-052). Every value
 * is sealed with AES-256-GCM under a random 256-bit device key that lives in
 * the operating system's secure store (Android Keystore / iOS Keychain), never
 * next to the data. The storage key name is bound as associated data, so a
 * record cannot be moved to another slot unnoticed.
 *
 * The web build (D-057) uses the same format with a WebCrypto AES-GCM key that
 * is generated non-extractable and kept in the browser's IndexedDB: page
 * scripts can use it but no script can read its bytes out. Where the browser
 * offers neither (an opaque sandboxed frame), records stay in plain text, and
 * the privacy notice says so.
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

/** Seals one value for one slot. Output: base64(nonce || ciphertext+tag) of the JSON-encoded value. */
export interface Sealer {
  seal(value: string, slot: string): Promise<string>;
  open(sealed: string, slot: string): Promise<string>;
}

/** Raw 256-bit key (phones: from the OS secure store). */
export function keySealer(key: () => Promise<Uint8Array>, random: Random): Sealer {
  return {
    seal: async (value, slot) => seal(value, await key(), slot, random),
    open: async (sealed, slot) => open<string>(sealed, await key(), slot),
  };
}

/** WebCrypto AES-GCM key (browsers); the key may be non-extractable. Same format as keySealer. */
export function webCryptoSealer(key: CryptoKey, subtle: SubtleCrypto, random: Random): Sealer {
  const enc = new TextEncoder();
  return {
    async seal(value, slot) {
      const nonce = random(12);
      const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv: nonce as BufferSource, additionalData: enc.encode(slot) }, key, enc.encode(JSON.stringify(value))));
      const out = new Uint8Array(12 + ct.length);
      out.set(nonce);
      out.set(ct, 12);
      return b64(out);
    },
    async open(sealed, slot) {
      const raw = unb64(sealed);
      const pt = await subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12), additionalData: enc.encode(slot) }, key, raw.slice(12));
      return JSON.parse(new TextDecoder().decode(pt)) as string;
    },
  };
}

export class EncryptedStorage implements KeyValueStorage {
  private readonly sealer: () => Promise<Sealer | null>;
  /**
   * Either a raw key getter plus a random source, or a getter for a sealer that
   * resolves null when this device offers no protected key store (then records
   * stay plain, and sealed ones are reported unreadable rather than guessed).
   */
  constructor(inner: KeyValueStorage, key: () => Promise<Uint8Array>, random: Random);
  constructor(inner: KeyValueStorage, sealer: () => Promise<Sealer | null>);
  constructor(
    private readonly inner: KeyValueStorage,
    source: (() => Promise<Uint8Array>) | (() => Promise<Sealer | null>),
    random?: Random,
  ) {
    if (random) {
      const s = keySealer(source as () => Promise<Uint8Array>, random);
      this.sealer = async () => s;
    } else this.sealer = source as () => Promise<Sealer | null>;
  }

  async getItem(name: string): Promise<string | null> {
    const raw = await this.inner.getItem(name);
    if (raw == null) return null;
    const sealer = await this.sealer();
    if (!raw.startsWith(SEALED_PREFIX)) {
      // Plain text from an older version: seal it now, keep serving it.
      if (sealer) await this.setItem(name, raw);
      return raw;
    }
    try {
      if (!sealer) throw new Error('no key store');
      return await sealer.open(raw.slice(SEALED_PREFIX.length), name);
    } catch {
      throw new UnreadableRecordError(name);
    }
  }

  async setItem(name: string, value: string): Promise<void> {
    const sealer = await this.sealer();
    await this.inner.setItem(name, sealer ? SEALED_PREFIX + (await sealer.seal(value, name)) : value);
  }

  removeItem(name: string): Promise<void> {
    return this.inner.removeItem(name);
  }
}
