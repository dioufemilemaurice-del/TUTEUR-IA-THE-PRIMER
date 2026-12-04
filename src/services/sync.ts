import { getRandomBytes } from 'expo-crypto';

import type { Household, LearnerMemory } from '@/core/memory/schema';
import { deriveFamilyKey, newFamilySecret, open, seal } from '@/core/sync/crypto';

/**
 * Family sync client (D-023). Talks to the LEON server's /v1/family and
 * /v1/sync routes; everything it uploads is sealed on this device first.
 */
const random = (n: number) => getRandomBytes(n);

async function call(base: string, method: string, path: string, token?: string, body?: unknown) {
  const res = await fetch(`${base.replace(/\/$/, '')}${path}`, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, json };
}

export async function createFamily(base: string): Promise<NonNullable<Household['family']>> {
  const r = await call(base, 'POST', '/v1/family');
  if (r.status !== 200) throw new Error(`server ${r.status}`);
  return { familyId: String(r.json.familyId), deviceToken: String(r.json.deviceToken), secret: newFamilySecret(random), versions: {} };
}

export async function startPairing(base: string, fam: NonNullable<Household['family']>): Promise<string> {
  const r = await call(base, 'POST', '/v1/family/pairing', fam.deviceToken);
  if (r.status !== 200) throw new Error(`server ${r.status}`);
  return String(r.json.code);
}

export async function joinFamily(base: string, code: string, secret: string): Promise<NonNullable<Household['family']>> {
  const r = await call(base, 'POST', '/v1/family/pair', undefined, { code });
  if (r.status !== 200) throw new Error(r.status === 404 ? 'invalid or expired code' : `server ${r.status}`);
  return { familyId: String(r.json.familyId), deviceToken: String(r.json.deviceToken), secret, versions: {} };
}

/** Upload all learners as one sealed blob. Returns the new version, or throws on conflict. */
export async function pushLearners(base: string, fam: NonNullable<Household['family']>, learners: LearnerMemory[]) {
  const key = deriveFamilyKey(fam.secret, fam.familyId);
  const ciphertext = seal({ learners, at: new Date().toISOString() }, key, 'learners', random);
  const r = await call(base, 'PUT', '/v1/sync/learners', fam.deviceToken, { ciphertext, baseVersion: fam.versions.learners ?? 0 });
  if (r.status === 409) throw new Error('conflict: pull first');
  if (r.status !== 200) throw new Error(`server ${r.status}`);
  return Number(r.json.version);
}

export async function pullLearners(base: string, fam: NonNullable<Household['family']>): Promise<{ version: number; learners: LearnerMemory[] } | null> {
  const r = await call(base, 'GET', '/v1/sync/learners', fam.deviceToken);
  if (r.status === 404) return null;
  if (r.status !== 200) throw new Error(`server ${r.status}`);
  const key = deriveFamilyKey(fam.secret, fam.familyId);
  const data = open<{ learners: LearnerMemory[] }>(String(r.json.ciphertext), key, 'learners');
  return { version: Number(r.json.version), learners: data.learners };
}
