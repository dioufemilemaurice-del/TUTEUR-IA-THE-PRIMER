# Review packets

Code can't settle these questions. Each packet says who should review, what
to give them, what to ask, and where their answer goes. Nothing here has been
reviewed yet.

## 1. Reading specialist (one per language: en, fr, es, pt)

**Who:** a teacher or speech-language specialist who teaches early reading in that language.
**Give them:**
- `docs/CURRICULUM.md`, `docs/STANDARDS.md` and the programme for their language (`src/core/curriculum/programme.ts`; a printable list comes from the parent space, Print → Word cards);
- 40 generated decodable books (`generatedBooks(locale)`, sampled across units) and 20 open-library books per level;
- the co-reading prompts (`coReadingPrompt` in `src/core/library/open-books.ts`).

**Ask:**
1. Is the order of graphemes sound? What is missing or too early?
2. Are the generated books natural enough for a 5–6-year-old? Flag odd sentences. (The generator only uses words the child can decode. Natural phrasing is the open question.)
3. Are the book levels (1–4) and the suggested level for a given number of mastered skills sensible?
4. Do the Spanish adaptations (`scripts/open-library-translations/es.json`, flagged `ad: true`) read well?

**Answer goes to:** the issues list, then `docs/DECISIONS.md`. Accepted books stay; rejected ones go in the blocklist or the generator's lexicon.

## 2. Maths teacher (K–2)

**Who:** a kindergarten, CP or 1º ano teacher.
**Give them:** `src/core/curriculum/math.ts` (skills, prerequisites, strategies), the screenshots of each strategy, and `docs/STANDARDS.md`.
**Ask:** order and prerequisites; whether the number-line and take-away explanations match classroom practice in their country; whether the step from 2-digit addition to equal groups is too big.

## 3. Speech and voice

**Who:** a speech-language pathologist, plus a native speaker per language.
**Give them:** `docs/voice/QA_<locale>.md` (every pre-rendered line, with the isolated sounds flagged) and the rendered clips once they exist (`assets/voice/`).
**Ask:**
- Are isolated phonemes pronounced as a teacher would say them (no schwa after stops: /b/ not "buh")?
- Are the cloud-scoring thresholds fair for young children? (Read at ≥ 60; "not yet" only below 25 with confidence ≥ 0.8; `src/core/agent/pronunciation.ts`.) Run the pilot protocol with consenting families before changing them.

## 4. Legal and privacy (before any real child data)

**Who:** counsel familiar with COPPA, the GDPR / CNIL guidance on minors, LGPD (Brazil) and the app-store kids policies.
**Give them:**
- `src/core/safety/privacy-policy.ts` (store copies in `store/`), `store/data-safety.md`, `store/compliance-checklist.md` and `docs/SAFETY_AND_PRIVACY.md`;
- the list of processors per feature: AI provider (explanations, stories), ElevenLabs (book voice), Azure AI Speech (cloud scoring) and the hosting provider;
- the open-licence attributions (`docs/DECISIONS.md` D-041; credits page in every book).

**Ask:**
- Can cloud read-aloud scoring ship in a Kids-category app at all? If so, with what consent wording and which DPA terms (no training, deletion, region)?
- Is the gateway TTS (book text only) a disclosure that needs consent?
- Are the CC BY attribution and the "adapted by LEON" notices sufficient?
- What should the publisher's legal name, contact and retention terms say (the `[bracketed]` fields)?

**Answer goes to:** the policy text (bump `PRIVACY_POLICY_VERSION`), the consent screen, the store forms.

## 5. Accessibility

**Who:** an accessibility tester using VoiceOver (iOS) and TalkBack (Android).
**Give them:** a build, and the e2e axe audit (`e2e/accessibility.spec.ts`: it checks the web export against WCAG 2.1 A/AA, serious and critical issues).
**Ask:** walk through setup, a lesson, the library and the parent space with a screen reader and with switch control. Automated checks catch only part of the problems.

## 6. Children and families (pilot)

`docs/PILOT_PROTOCOL.md` holds the consent forms, the local survey and the aggregated export. It needs an ethics review or school agreement first.
