import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { deriveFamilyKey, newFamilySecret, open, seal } from '../../src/core/sync/crypto';

const random = (n: number) => new Uint8Array(randomBytes(n));

describe('family sync encryption', () => {
  it('round-trips with the right secret and fails with anything else', () => {
    const secret = newFamilySecret(random);
    expect(secret).toMatch(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){4}$/);
    const key = deriveFamilyKey(secret, 'fam1');
    const data = { learners: [{ name: 'Ana', skills: { a: 0.9 } }] };
    const sealed = seal(data, key, 'learners', random);
    expect(sealed).not.toContain('Ana');
    expect(open(sealed, deriveFamilyKey(secret.toLowerCase().replace(/-/g, ' '), 'fam1'), 'learners')).toEqual(data);
    expect(() => open(sealed, deriveFamilyKey(newFamilySecret(random), 'fam1'), 'learners')).toThrow();
    expect(() => open(sealed, key, 'other-slot')).toThrow();
    expect(() => open(sealed, deriveFamilyKey(secret, 'fam2'), 'learners')).toThrow();
    const tampered = sealed.slice(0, 20) + (sealed[20] === 'A' ? 'B' : 'A') + sealed.slice(21);
    expect(() => open(tampered, key, 'learners')).toThrow();
  });
});
