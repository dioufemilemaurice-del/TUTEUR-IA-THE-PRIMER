import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { EncryptedStorage, keySealer, SEALED_PREFIX, UnreadableRecordError, webCryptoSealer } from '../../src/core/memory/encrypted';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';

const random = (n: number) => new Uint8Array(randomBytes(n));
const keyOf = (k: Uint8Array) => async () => k;

describe('encrypted on-device storage', () => {
  it('stores nothing readable: the child name never appears at rest', async () => {
    const disk = new MemoryMap();
    const store = new MemoryStore(new EncryptedStorage(disk, keyOf(random(32)), random));
    const m = await store.createLearner({ displayName: 'Awa', ageBand: '4-5', locale: 'fr-FR' });
    expect(disk.data.size).toBe(2);
    for (const v of disk.data.values()) {
      expect(v.startsWith(SEALED_PREFIX)).toBe(true);
      expect(v).not.toContain('Awa');
      expect(v).not.toContain('learner');
    }
    expect((await store.loadLearner(m.profile.id))?.profile.displayName).toBe('Awa');
  });

  it('migrates plain records written by older versions on first read', async () => {
    const disk = new MemoryMap();
    const plain = new MemoryStore(disk);
    const m = await plain.createLearner({ displayName: 'Lina', ageBand: '6-7', locale: 'en-US' });
    expect(disk.data.get('leon/household')).toContain('learnerIds');
    const store = new MemoryStore(new EncryptedStorage(disk, keyOf(random(32)), random));
    const h = await store.loadHousehold();
    expect(h.learnerIds).toEqual([m.profile.id]);
    expect((await store.loadLearner(m.profile.id))?.profile.displayName).toBe('Lina');
    for (const v of disk.data.values()) expect(v.startsWith(SEALED_PREFIX)).toBe(true);
  });

  it('refuses a wrong key, a moved record and tampered data instead of guessing', async () => {
    const disk = new MemoryMap();
    const enc = new EncryptedStorage(disk, keyOf(random(32)), random);
    await enc.setItem('leon/a', 'hello');
    await expect(new EncryptedStorage(disk, keyOf(random(32)), random).getItem('leon/a')).rejects.toBeInstanceOf(UnreadableRecordError);
    disk.data.set('leon/b', disk.data.get('leon/a')!);
    await expect(enc.getItem('leon/b')).rejects.toBeInstanceOf(UnreadableRecordError);
    const v = disk.data.get('leon/a')!;
    disk.data.set('leon/a', v.slice(0, -4) + (v.endsWith('AAA=') ? 'BBB=' : 'AAA='));
    await expect(enc.getItem('leon/a')).rejects.toBeInstanceOf(UnreadableRecordError);
  });

  it('deleting everything removes every record', async () => {
    const disk = new MemoryMap();
    const store = new MemoryStore(new EncryptedStorage(disk, keyOf(random(32)), random));
    await store.createLearner({ displayName: 'A', ageBand: '4-5', locale: 'en-US' });
    await store.createLearner({ displayName: 'B', ageBand: '4-5', locale: 'en-US' });
    await store.deleteEverything();
    expect(disk.data.size).toBe(0);
  });
});

describe('web build: WebCrypto key (D-057)', () => {
  const subtle = globalThis.crypto.subtle;

  it('seals with a non-extractable key, in the same format as the phone build', async () => {
    const raw = random(32);
    const key = await subtle.importKey('raw', raw as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt']);
    await expect(subtle.exportKey('raw', key)).rejects.toThrow();
    const web = webCryptoSealer(key, subtle, random);
    const phone = keySealer(async () => raw, random);
    expect(await phone.open(await web.seal('bonjour Awa', 'leon/x'), 'leon/x')).toBe('bonjour Awa');
    expect(await web.open(await phone.seal('hola', 'leon/y'), 'leon/y')).toBe('hola');
    await expect(web.open(await web.seal('a', 'leon/x'), 'leon/z')).rejects.toThrow();

    const disk = new MemoryMap();
    const store = new MemoryStore(new EncryptedStorage(disk, async () => web));
    await store.createLearner({ displayName: 'Awa', ageBand: '4-5', locale: 'fr-FR' });
    for (const v of disk.data.values()) {
      expect(v.startsWith(SEALED_PREFIX)).toBe(true);
      expect(v).not.toContain('Awa');
    }
  });

  it('without a key store, keeps plain text and never guesses a sealed record', async () => {
    const disk = new MemoryMap();
    const none = new EncryptedStorage(disk, async () => null);
    await none.setItem('leon/a', 'plain');
    expect(disk.data.get('leon/a')).toBe('plain');
    expect(await none.getItem('leon/a')).toBe('plain');
    await new EncryptedStorage(disk, keyOf(random(32)), random).setItem('leon/b', 'sealed');
    await expect(none.getItem('leon/b')).rejects.toBeInstanceOf(UnreadableRecordError);
  });
});

describe('local error log (D-054)', () => {
  it('keeps the last 20 problems, first line only, and is erased with everything else', async () => {
    const disk = new MemoryMap();
    const store = new MemoryStore(new EncryptedStorage(disk, keyOf(random(32)), random));
    await store.createLearner({ displayName: 'Awa', ageBand: '4-5', locale: 'fr-FR' });
    for (let i = 0; i < 25; i++) await store.logError('/lesson', `boom ${i}\n    at secret stack line`);
    const list = await store.loadErrors();
    expect(list).toHaveLength(20);
    expect(list[0]!.message).toBe('boom 5');
    expect(list.every((e) => !e.message.includes('stack'))).toBe(true);
    await store.deleteEverything();
    expect(disk.data.size).toBe(0);
  });
});
