import { describe, expect, it } from 'vitest';

import { AccountStore, routeAccounts } from './src/accounts';
import { checkDraft, handleStory, type StoryWriter } from './src/story';

describe('families, devices and encrypted sync', () => {
  it('pairs a second device with a one-time code that expires', async () => {
    let t = 0;
    const s = new AccountStore(() => t);
    const a = s.createFamily();
    const code = s.startPairing(a.deviceToken)!.code;
    const b = s.pair(code)!;
    expect(b.familyId).toBe(a.familyId);
    expect(s.pair(code)).toBeNull(); // one use
    const code2 = s.startPairing(b.deviceToken)!.code;
    t = 11 * 60_000;
    expect(s.pair(code2)).toBeNull(); // expired
    expect(s.startPairing('not-a-token')).toBeNull();
  });

  it('stores only opaque ciphertext, with optimistic versions, per family', () => {
    const s = new AccountStore();
    const a = s.createFamily();
    const other = s.createFamily();
    expect(s.putBlob(a.deviceToken, 'learners', 'Y2lwaGVydGV4dC0xMjM0NTY=', 0)).toEqual({ status: 200, version: 1 });
    expect(s.putBlob(a.deviceToken, 'learners', 'Y2lwaGVydGV4dC0xMjM0NTY=', 0)).toEqual({ status: 409, version: 1 });
    expect(s.getBlob(other.deviceToken, 'learners').status).toBe(404); // other family sees nothing
    expect(s.getBlob('wrong', 'learners').status).toBe(401);
    expect(s.deleteFamily(a.deviceToken)).toBe(true);
    expect(s.getBlob(a.deviceToken, 'learners').status).toBe(401);
  });

  it('schools see an alias and counts only, and only with the class teacher token', async () => {
    const s = new AccountStore();
    const fam = s.createFamily();
    const cls = s.createClass();
    const join = await routeAccounts(s, 'POST', '/v1/school/join', `Bearer ${fam.deviceToken}`, { classCode: cls.classCode, alias: 'Star 7' });
    expect(join?.status).toBe(200);
    const memberId = join!.body.memberId as string;
    const share = await routeAccounts(s, 'PUT', '/v1/school/summary', `Bearer ${fam.deviceToken}`, { classCode: cls.classCode, memberId, summary: { lessons: 4, mastered: 3, focus: 'reading', language: 'es-ES' } });
    expect(share?.status).toBe(200);
    // Extra fields (names, answers) are refused.
    const leak = await routeAccounts(s, 'PUT', '/v1/school/summary', `Bearer ${fam.deviceToken}`, { classCode: cls.classCode, memberId, summary: { lessons: 4, mastered: 3, focus: 'reading', language: 'es-ES', name: 'Ana' } });
    expect(leak?.status).toBe(400);
    expect((await routeAccounts(s, 'GET', `/v1/school/class/${cls.classId}`, 'Bearer nope', null))?.status).toBe(403);
    const view = await routeAccounts(s, 'GET', `/v1/school/class/${cls.classId}`, `Bearer ${cls.teacherToken}`, null);
    expect(view?.body).toEqual({ classCode: cls.classCode, members: [{ alias: 'Star 7', summary: { lessons: 4, mastered: 3, focus: 'reading', language: 'es-ES' } }] });
  });
});

describe('decodable story generator', () => {
  const writer = (drafts: { title: string; pages: string[] }[]): StoryWriter & { calls: number; lastFeedback?: string[] } => {
    const w = {
      provider: 'fake',
      calls: 0,
      lastFeedback: undefined as string[] | undefined,
      async write(input: { feedback?: string[] }) {
        w.lastFeedback = input.feedback;
        return drafts[Math.min(w.calls++, drafts.length - 1)]!;
      },
    };
    return w;
  };

  it('accepts only a draft whose every word is decodable at that point', () => {
    expect(checkDraft({ title: 'Sam', pages: ['Sam sat.', 'Sam is a cat.', 'Sam had a nap.'] }, 'en.dec.u3').ok).toBe(true);
    const bad = checkDraft({ title: 'Sam', pages: ['Sam sat.', 'Sam sees a shark.', 'The end.'] }, 'en.dec.u3');
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.problems.join(' ')).toMatch(/sees|shark/);
  });

  it('feeds back exactly what failed, and gives up honestly after three tries', async () => {
    const w = writer([
      { title: 'Lola', pages: ['Lola tiene un oso.', 'El oso come queso.', 'Fin.'] },
      { title: 'Lola', pages: ['Lola tiene un oso.', 'El oso es de Lola.', 'Lola mima al oso.'] },
    ]);
    const ok = await handleStory({ skillId: 'es.dec.u5', theme: 'animals' }, w);
    expect(ok.status).toBe(200);
    expect(w.calls).toBe(2);
    expect(w.lastFeedback?.join(' ')).toMatch(/queso|come/);

    const never = writer([{ title: 'X', pages: ['Zzz quiz jazz.', 'Quiz.', 'Jazz.'] }]);
    const no = await handleStory({ skillId: 'en.dec.u1', theme: 'sea' }, never);
    expect(no.status).toBe(422);
    expect(never.calls).toBe(3);
  });

  it('refuses free-form requests: only a known skill and a fixed theme list', async () => {
    const w = writer([{ title: 'a', pages: ['a', 'b', 'c'] }]);
    expect((await handleStory({ skillId: 'en.dec.u1', theme: 'write about the child' }, w)).status).toBe(400);
    expect((await handleStory({ skillId: 'en.dec.u1', theme: 'sea', childName: 'Ana' }, w)).status).toBe(400);
  });
});
