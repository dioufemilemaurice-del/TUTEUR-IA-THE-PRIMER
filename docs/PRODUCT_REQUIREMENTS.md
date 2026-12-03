# Product requirements (v0.1)

Status column: **Done** = implemented and covered by an automated test; **Partial** = implemented, with limits listed; **Not started**.

| # | Requirement | Status | Where / limits |
|---|---|---|---|
| 1 | Animated welcome: LEON introduces itself as an AI teacher | Done | `src/app/welcome.tsx`, E2E step 1–2 |
| 2 | Parent gate before setup/settings/data | Done | `src/ui/ParentGate.tsx` (multiplication question in words) |
| 3 | Consent: voice processing and cloud AI separate, cloud AI off by default | Done | `setup.tsx`. Privacy notice is a **draft** and needs legal review. |
| 4 | Child profile: name, age band, language (EN/FR) | Done | `setup.tsx` |
| 5 | Teacher customisation, chosen by the child: skin, hair style and colour, eyes, hat, clothes and colour, extras, voice | Done | `src/app/studio.tsx` |
| 6 | Goal choice and placement assessment | Done | `PLACEMENT`, `PLACEMENT_FR` |
| 7 | First real lesson after setup | Done | Golden reading / golden math |
| 8 | Teacher states: breathe, blink, listen, talk, think, point, encourage, celebrate, oops | Done | `avatar/Teacher.tsx` |
| 9 | Home with teacher at centre and data-based recall | Done | `home.tsx`, `buildRecall` |
| 10 | Navigation: Teacher / Journey / Library, separate Parents space | Done | `NavBar.tsx`, `parent.tsx` |
| 11 | Agent loop Observe→…→Memorise, provider-agnostic | Done | `LessonSession`, providers |
| 12 | Five memory types, provenance, export, delete, isolation, migration | Done | `src/core/memory` + continuity tests |
| 13 | Generative canvas from validated, versioned actions | Done | `canvas/actions.ts` v1.0.0 |
| 14 | TTS | Partial | expo-speech; synthetic voices approximate isolated phonemes (see VOICE_PERSONALITY) |
| 15 | STT never penalises uncertainty | Partial | Rule implemented and tested; STT itself only on web (Web Speech API). Native STT needs a dev build + a speech module. |
| 16 | Golden lessons reading + math, initial curriculum | Done | 24 skills EN/FR/math |
| 17 | Parent space: progress observed vs estimated, settings, subscription, export, deletion, help | Done | Subscription is an honest placeholder: nothing is sold. |
| 18 | Demo mode without keys, clearly labelled | Done | Badge on every screen |
| 19 | Connected mode via gateway | Partial | Gateway built and tested with fake models; real Claude call reached the API and failed auth with a dummy key — not run with a real key yet. |
| 20 | Library with decodable stories | Done | 3 stories, unlocked by mastered skills |
| 21 | Accessibility: large targets, reduced motion, labels | Partial | 56 pt targets, reduce-motion setting, labels. No screen-reader audit yet. |
| 22 | Native builds (APK, TestFlight) | Not started | Blocked: no Expo account token / Apple account in this environment. Config ready (`eas.json`). |
