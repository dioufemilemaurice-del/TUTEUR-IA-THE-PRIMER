import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

import { catalogueHas, teacherCatalogue } from '../../src/core/school/catalogue';

/**
 * Families, devices and schools (bible §10), designed so the server never
 * holds readable child data:
 *
 * - A family is created by a parent's device, which receives a device token.
 *   Other devices join with a short pairing code that expires in 10 minutes.
 * - Sync is END-TO-END ENCRYPTED: devices upload ciphertext encrypted with a
 *   family key that never leaves the family's devices (src/services/sync.ts).
 *   The server stores opaque bytes and a version number, nothing else.
 * - Schools: a teacher creates a class and gets a class code. With a parent's
 *   consent, a child's device shares ONLY an alias chosen by the parent and a
 *   few counts (lessons, skills mastered, current focus) — no answers, no
 *   audio, no names.
 * - Tokens are random 256-bit values, stored hashed.
 *
 * STATUS: in memory, with optional persistence to a JSON file
 * (LEON_ACCOUNTS=file:/path, written atomically after each change; it holds
 * only hashes, ciphertext and the counts above). A multi-instance deployment
 * needs a database chosen by the publisher (docs/DELIVERY.md).
 */

const hash = (t: string) => createHash('sha256').update(t).digest('hex');
const token = () => randomBytes(32).toString('base64url');
const sameHash = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

interface Family {
  id: string;
  deviceHashes: string[];
  pairing?: { code: string; expires: number };
  blobs: Map<string, { version: number; ciphertext: string; updatedAt: string }>;
}

interface SchoolClass {
  id: string;
  code: string;
  teacherHash: string;
  members: Map<string, Member>;
  /** What the teacher suggests to the whole class: catalogue ids only, no free text (D-070). */
  assignments?: Assignment[];
}
export const AssignmentSchema = z.strictObject({
  kind: z.enum(['book', 'skill']),
  ref: z.string().regex(/^[a-z0-9][a-z0-9.#_-]{0,79}$/),
  locale: z.enum(['en-US', 'fr-FR', 'es-ES', 'pt-BR']),
});
export type Assignment = z.infer<typeof AssignmentSchema> & { at: string };
export const MAX_ASSIGNMENTS = 12;
interface Member {
  alias: string;
  summary: Summary | null;
  familyId: string;
  sharedAt?: string;
}

export const SummarySchema = z.strictObject({
  lessons: z.int().min(0).max(100_000),
  mastered: z.int().min(0).max(10_000),
  focus: z.enum(['reading', 'math']),
  language: z.enum(['en-US', 'fr-FR', 'es-ES', 'pt-BR']),
});
export type Summary = z.infer<typeof SummarySchema>;

export class AccountStore {
  private families = new Map<string, Family>();
  private classes = new Map<string, SchoolClass>();
  constructor(private readonly now: () => number = Date.now) {}

  /** Everything the store holds — already only hashes, ciphertext and counts. */
  snapshot(): string {
    return JSON.stringify({
      v: 1,
      families: [...this.families.values()].map((f) => ({ id: f.id, deviceHashes: f.deviceHashes, blobs: [...f.blobs.entries()] })),
      classes: [...this.classes.values()].map((c) => ({ id: c.id, code: c.code, teacherHash: c.teacherHash, members: [...c.members.entries()], assignments: c.assignments ?? [] })),
    });
  }

  static restore(json: string, now: () => number = Date.now): AccountStore {
    const s = new AccountStore(now);
    const d = JSON.parse(json) as {
      v: number;
      families: { id: string; deviceHashes: string[]; blobs: [string, { version: number; ciphertext: string; updatedAt: string }][] }[];
      classes: { id: string; code: string; teacherHash: string; members: [string, Member][]; assignments?: Assignment[] }[];
    };
    if (d.v !== 1) throw new Error('unknown accounts snapshot version');
    for (const f of d.families) s.families.set(f.id, { id: f.id, deviceHashes: f.deviceHashes, blobs: new Map(f.blobs) });
    for (const c of d.classes) s.classes.set(c.id, { id: c.id, code: c.code, teacherHash: c.teacherHash, members: new Map(c.members), assignments: c.assignments ?? [] });
    return s;
  }

  private familyByToken(t: string | undefined): Family | null {
    if (!t) return null;
    const h = hash(t);
    for (const f of this.families.values()) if (f.deviceHashes.some((d) => sameHash(d, h))) return f;
    return null;
  }

  /** The family a device token belongs to (used as the cost-control account), or null. */
  familyIdForToken(t: string | undefined): string | null {
    return this.familyByToken(t)?.id ?? null;
  }

  createFamily() {
    const id = randomBytes(9).toString('base64url');
    const device = token();
    this.families.set(id, { id, deviceHashes: [hash(device)], blobs: new Map() });
    return { familyId: id, deviceToken: device };
  }

  /** A new device token for an existing family (at most 8 devices), or null. */
  addDevice(familyId: string): string | null {
    const f = this.families.get(familyId);
    if (!f || f.deviceHashes.length >= 8) return null;
    const device = token();
    f.deviceHashes.push(hash(device));
    return device;
  }

  startPairing(deviceToken: string | undefined) {
    const f = this.familyByToken(deviceToken);
    if (!f) return null;
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    f.pairing = { code, expires: this.now() + 10 * 60_000 };
    return { code, expiresInSec: 600 };
  }

  pair(code: string) {
    for (const f of this.families.values()) {
      if (f.pairing && f.pairing.code === code && f.pairing.expires > this.now()) {
        f.pairing = undefined; // one use
        if (f.deviceHashes.length >= 8) return null;
        const device = token();
        f.deviceHashes.push(hash(device));
        return { familyId: f.id, deviceToken: device };
      }
    }
    return null;
  }

  putBlob(deviceToken: string | undefined, slot: string, ciphertext: string, baseVersion: number) {
    const f = this.familyByToken(deviceToken);
    if (!f) return { status: 401 as const };
    const cur = f.blobs.get(slot);
    if ((cur?.version ?? 0) !== baseVersion) return { status: 409 as const, version: cur?.version ?? 0 };
    const version = baseVersion + 1;
    f.blobs.set(slot, { version, ciphertext, updatedAt: new Date(this.now()).toISOString() });
    return { status: 200 as const, version };
  }

  getBlob(deviceToken: string | undefined, slot: string) {
    const f = this.familyByToken(deviceToken);
    if (!f) return { status: 401 as const };
    const b = f.blobs.get(slot);
    return b ? { status: 200 as const, ...b } : { status: 404 as const };
  }

  deleteFamily(deviceToken: string | undefined) {
    const f = this.familyByToken(deviceToken);
    if (!f) return false;
    this.families.delete(f.id);
    for (const c of this.classes.values()) for (const [k, m] of c.members) if (m.familyId === f.id) c.members.delete(k);
    return true;
  }

  createClass() {
    const id = randomBytes(9).toString('base64url');
    let code = '';
    do code = randomBytes(4).toString('hex').slice(0, 6).toUpperCase();
    while ([...this.classes.values()].some((c) => c.code === code));
    const teacher = token();
    this.classes.set(id, { id, code, teacherHash: hash(teacher), members: new Map() });
    return { classId: id, classCode: code, teacherToken: teacher };
  }

  joinClass(deviceToken: string | undefined, classCode: string, alias: string) {
    const f = this.familyByToken(deviceToken);
    if (!f) return { status: 401 as const };
    const c = [...this.classes.values()].find((x) => x.code === classCode);
    if (!c) return { status: 404 as const };
    const memberId = randomBytes(6).toString('base64url');
    c.members.set(memberId, { alias, summary: null, familyId: f.id });
    return { status: 200 as const, memberId };
  }

  shareSummary(deviceToken: string | undefined, classCode: string, memberId: string, summary: Summary) {
    const f = this.familyByToken(deviceToken);
    const c = [...this.classes.values()].find((x) => x.code === classCode);
    const m = c?.members.get(memberId);
    if (!f || !m || m.familyId !== f.id) return { status: 403 as const };
    m.summary = summary;
    m.sharedAt = new Date().toISOString();
    return { status: 200 as const };
  }

  private teacherClass(teacherToken: string | undefined, classId: string) {
    const c = this.classes.get(classId);
    return c && teacherToken && sameHash(c.teacherHash, hash(teacherToken)) ? c : null;
  }

  classView(teacherToken: string | undefined, classId: string) {
    const c = this.teacherClass(teacherToken, classId);
    if (!c) return null;
    return { classCode: c.code, assignments: c.assignments ?? [], members: [...c.members.entries()].map(([memberId, m]) => ({ memberId, alias: m.alias, summary: m.summary, sharedAt: m.sharedAt ?? null })) };
  }

  setAssignments(teacherToken: string | undefined, classId: string, list: z.infer<typeof AssignmentSchema>[]) {
    const c = this.teacherClass(teacherToken, classId);
    if (!c) return { status: 403 as const };
    const at = new Date(this.now()).toISOString();
    const old = new Map((c.assignments ?? []).map((a) => [`${a.kind}:${a.ref}`, a.at]));
    c.assignments = list.slice(0, MAX_ASSIGNMENTS).map((a) => ({ ...a, at: old.get(`${a.kind}:${a.ref}`) ?? at }));
    return { status: 200 as const };
  }

  /** A family in the class reads the class's assignments (no member data in it). */
  assignmentsFor(deviceToken: string | undefined, classCode: string, memberId: string) {
    const f = this.familyByToken(deviceToken);
    const c = [...this.classes.values()].find((x) => x.code === classCode);
    const m = c?.members.get(memberId);
    if (!f || !c || !m || m.familyId !== f.id) return null;
    return c.assignments ?? [];
  }

  /** The teacher removes a child from the class (their counts are deleted with them). */
  removeMember(teacherToken: string | undefined, classId: string, memberId: string) {
    const c = this.teacherClass(teacherToken, classId);
    if (!c) return { status: 403 as const };
    return c.members.delete(memberId) ? { status: 200 as const } : { status: 404 as const };
  }
}

const Alias = z.string().regex(/^[\p{L}\p{N} ]{1,16}$/u);

/** HTTP routes for accounts; returns null when the path is not an account route. */
export async function routeAccounts(store: AccountStore, method: string, path: string, auth: string | undefined, body: unknown): Promise<{ status: number; body: Record<string, unknown> } | null> {
  const bearer = auth?.startsWith('Bearer ') ? auth.slice(7) : undefined;
  if (method === 'POST' && path === '/v1/family') return { status: 200, body: store.createFamily() };
  if (method === 'POST' && path === '/v1/family/pairing') {
    const r = store.startPairing(bearer);
    return r ? { status: 200, body: r } : { status: 401, body: { error: 'unauthorized' } };
  }
  if (method === 'POST' && path === '/v1/family/pair') {
    const p = z.strictObject({ code: z.string().regex(/^\d{6}$/) }).safeParse(body);
    if (!p.success) return { status: 400, body: { error: 'bad_request' } };
    const r = store.pair(p.data.code);
    return r ? { status: 200, body: r } : { status: 404, body: { error: 'invalid_code' } };
  }
  if (method === 'DELETE' && path === '/v1/family') return store.deleteFamily(bearer) ? { status: 200, body: { deleted: true } } : { status: 401, body: { error: 'unauthorized' } };
  const slot = /^\/v1\/sync\/([a-z0-9-]{1,40})$/.exec(path)?.[1];
  if (slot && method === 'PUT') {
    const p = z.strictObject({ ciphertext: z.string().regex(/^[A-Za-z0-9+/=_-]{16,350000}$/), baseVersion: z.int().min(0) }).safeParse(body);
    if (!p.success) return { status: 400, body: { error: 'bad_request' } };
    const r = store.putBlob(bearer, slot, p.data.ciphertext, p.data.baseVersion);
    return { status: r.status, body: r.status === 200 ? { version: r.version } : r.status === 409 ? { error: 'conflict', version: r.version } : { error: 'unauthorized' } };
  }
  if (slot && method === 'GET') {
    const r = store.getBlob(bearer, slot);
    return { status: r.status, body: r.status === 200 ? { version: r.version, ciphertext: r.ciphertext, updatedAt: r.updatedAt } : { error: r.status === 404 ? 'not_found' : 'unauthorized' } };
  }
  if (method === 'POST' && path === '/v1/school/class') return { status: 200, body: store.createClass() };
  if (method === 'POST' && path === '/v1/school/join') {
    const p = z.strictObject({ classCode: z.string().regex(/^[A-F0-9]{6}$/), alias: Alias }).safeParse(body);
    if (!p.success) return { status: 400, body: { error: 'bad_request' } };
    const r = store.joinClass(bearer, p.data.classCode, p.data.alias);
    return { status: r.status, body: r.status === 200 ? { memberId: r.memberId } : { error: r.status === 404 ? 'no_class' : 'unauthorized' } };
  }
  if (method === 'PUT' && path === '/v1/school/summary') {
    const p = z.strictObject({ classCode: z.string().regex(/^[A-F0-9]{6}$/), memberId: z.string().max(16), summary: SummarySchema }).safeParse(body);
    if (!p.success) return { status: 400, body: { error: 'bad_request' } };
    const r = store.shareSummary(bearer, p.data.classCode, p.data.memberId, p.data.summary);
    return { status: r.status, body: r.status === 200 ? { shared: true } : { error: 'forbidden' } };
  }
  const cat = /^\/v1\/school\/catalogue\/(en-US|fr-FR|es-ES|pt-BR)$/.exec(path)?.[1];
  if (cat && method === 'GET') return { status: 200, body: { entries: teacherCatalogue(cat as 'en-US') } };
  const asg = /^\/v1\/school\/class\/([A-Za-z0-9_-]{6,20})\/assignments$/.exec(path)?.[1];
  if (asg && method === 'PUT') {
    const p = z.strictObject({ assignments: z.array(AssignmentSchema).max(MAX_ASSIGNMENTS) }).safeParse(body);
    if (!p.success || !p.data.assignments.every((a) => catalogueHas(a.locale, a.kind, a.ref))) return { status: 400, body: { error: 'bad_request' } };
    const r = store.setAssignments(bearer, asg, p.data.assignments);
    return { status: r.status, body: r.status === 200 ? { saved: true } : { error: 'forbidden' } };
  }
  if (method === 'POST' && path === '/v1/school/assignments') {
    const p = z.strictObject({ classCode: z.string().regex(/^[A-F0-9]{6}$/), memberId: z.string().max(16) }).safeParse(body);
    if (!p.success) return { status: 400, body: { error: 'bad_request' } };
    const list = store.assignmentsFor(bearer, p.data.classCode, p.data.memberId);
    return list ? { status: 200, body: { assignments: list } } : { status: 403, body: { error: 'forbidden' } };
  }
  const rm = /^\/v1\/school\/class\/([A-Za-z0-9_-]{6,20})\/member\/([A-Za-z0-9_-]{1,16})$/.exec(path);
  if (rm && method === 'DELETE') {
    const r = store.removeMember(bearer, rm[1]!, rm[2]!);
    return { status: r.status, body: r.status === 200 ? { removed: true } : { error: r.status === 404 ? 'not_found' : 'forbidden' } };
  }
  const classId = /^\/v1\/school\/class\/([A-Za-z0-9_-]{6,20})$/.exec(path)?.[1];
  if (classId && method === 'GET') {
    const v = store.classView(bearer, classId);
    return v ? { status: 200, body: v } : { status: 403, body: { error: 'forbidden' } };
  }
  return null;
}
