import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { privacyPolicy, privacyPolicyMarkdown } from '../../src/core/safety/privacy-policy';

/**
 * The store copies of the privacy policy are generated from the in-app source.
 * Regenerate with: UPDATE_POLICY=1 npx vitest run tests/core/privacy-policy.test.ts
 */
const FILES = { 'en-US': 'store/privacy-policy.en.md', 'fr-FR': 'store/privacy-policy.fr.md' } as const;

describe('privacy policy', () => {
  for (const [locale, file] of Object.entries(FILES) as [keyof typeof FILES, string][]) {
    it(`store copy ${file} matches the in-app text`, () => {
      const md = privacyPolicyMarkdown(locale);
      if (process.env.UPDATE_POLICY) writeFileSync(file, md);
      expect(existsSync(file)).toBe(true);
      expect(readFileSync(file, 'utf8')).toBe(md);
    });
  }

  it('states the commitments the store forms rely on', () => {
    const en = privacyPolicy('en-US').flatMap((s) => s.body).join(' ');
    expect(en).toMatch(/No advertising, no tracking, no analytics/);
    expect(en).toMatch(/audio is not recorded, stored or sent/);
    expect(en).toMatch(/name is never sent, and audio is sent only for cloud scoring/);
    expect(en).toMatch(/does not store or log the audio/);
    expect(privacyPolicy('fr-FR')).toHaveLength(privacyPolicy('en-US').length);
  });
});
