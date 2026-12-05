import { getRandomBytes } from 'expo-crypto';

import type { Household, LearnerMemory } from '@/core/memory/schema';
import type { ClassSummary } from '@/core/parent/school';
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
  // Recordings stay on the device that made them (D-067): their index is not synced.
  const ciphertext = seal({ learners: learners.map(({ recordings: _r, ...l }) => l), at: new Date().toISOString() }, key, 'learners', random);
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

/* ---------- Schools (D-025) ---------- */

export async function joinClass(base: string, fam: NonNullable<Household['family']>, classCode: string, alias: string) {
  const r = await call(base, 'POST', '/v1/school/join', fam.deviceToken, { classCode, alias });
  if (r.status === 404) throw new Error('no class with this code');
  if (r.status !== 200) throw new Error(`server ${r.status}`);
  return String(r.json.memberId);
}

export async function shareSummary(base: string, fam: NonNullable<Household['family']>, classCode: string, memberId: string, summary: ClassSummary) {
  const r = await call(base, 'PUT', '/v1/school/summary', fam.deviceToken, { classCode, memberId, summary });
  if (r.status !== 200) throw new Error(`server ${r.status}`);
}

/** The class's suggestions (catalogue ids only; D-070). Empty on any error: it is optional. */
export async function classAssignments(base: string, fam: NonNullable<Household['family']>, classCode: string, memberId: string): Promise<{ kind: 'book' | 'skill'; ref: string; locale: string; at: string }[]> {
  try {
    const r = await call(base, 'POST', '/v1/school/assignments', fam.deviceToken, { classCode, memberId });
    return r.status === 200 && Array.isArray(r.json.assignments) ? (r.json.assignments as never) : [];
  } catch {
    return [];
  }
}

export async function createClass(base: string) {
  const r = await call(base, 'POST', '/v1/school/class');
  if (r.status !== 200) throw new Error(`server ${r.status}`);
  return { classId: String(r.json.classId), classCode: String(r.json.classCode), teacherToken: String(r.json.teacherToken) };
}

export async function classView(base: string, classId: string, teacherToken: string) {
  const r = await call(base, 'GET', `/v1/school/class/${classId}`, teacherToken);
  if (r.status !== 200) throw new Error(`server ${r.status}`);
  return r.json as { classCode: string; members: { alias: string; summary: ClassSummary | null }[] };
}

/** Deletes the family on the server (all sealed data, devices and class memberships). */
export async function deleteFamily(base: string, fam: NonNullable<Household['family']>) {
  const r = await call(base, 'DELETE', '/v1/family', fam.deviceToken);
  if (r.status !== 200 && r.status !== 401) throw new Error(`server ${r.status}`);
}
