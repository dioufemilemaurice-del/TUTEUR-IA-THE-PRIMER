import { gcm } from '@noble/ciphers/aes.js';
import { scrypt } from '@noble/hashes/scrypt.js';

/**
 * End-to-end encryption for family sync (D-023). The family key is derived on
 * the device from a family secret that the parent sees once and types on a
 * new device; it never goes to the server. Data is sealed with AES-256-GCM
 * (audited @noble/ciphers). The server stores the resulting text only.
 *
 * Randomness is injected (expo-crypto on phones, WebCrypto on the web) so
 * this module stays pure and testable.
 */

export type Random = (n: number) => Uint8Array;

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L

/** A 20-character family secret, shown as 5 groups of 4 (about 99 bits). */
export function newFamilySecret(random: Random): string {
  const bytes = random(20);
  const chars = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
  return chars.match(/.{4}/g)!.join('-');
}

export const normalizeSecret = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function deriveFamilyKey(secret: string, familyId: string): Uint8Array {
  const pw = new TextEncoder().encode(normalizeSecret(secret));
  const salt = new TextEncoder().encode(`leon-family:${familyId}`);
  return scrypt(pw, salt, { N: 2 ** 14, r: 8, p: 1, dkLen: 32 });
}

export const b64 = (u: Uint8Array) => {
  let s = '';
  for (const b of u) s += String.fromCharCode(b);
  return btoa(s);
};
export const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Seal a JSON value. Output: base64(nonce || ciphertext+tag). The slot name is bound as associated data. */
export function seal(value: unknown, key: Uint8Array, slot: string, random: Random): string {
  const nonce = random(12);
  const data = new TextEncoder().encode(JSON.stringify(value));
  const ct = gcm(key, nonce, new TextEncoder().encode(slot)).encrypt(data);
  const out = new Uint8Array(nonce.length + ct.length);
  out.set(nonce);
  out.set(ct, nonce.length);
  return b64(out);
}

/** Open a sealed value; throws if the key, slot or data are wrong (tamper-evident). */
export function open<T = unknown>(sealed: string, key: Uint8Array, slot: string): T {
  const raw = unb64(sealed);
  const nonce = raw.slice(0, 12);
  const pt = gcm(key, nonce, new TextEncoder().encode(slot)).decrypt(raw.slice(12));
  return JSON.parse(new TextDecoder().decode(pt)) as T;
}
