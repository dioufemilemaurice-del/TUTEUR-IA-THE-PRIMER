# Wolof in LEON — plan (not taught yet)

Status: **announced in setup, not taught** (D-021). A Wolof programme must not be invented by software: it needs people who teach children to read in Wolof.

## What exists
- `src/core/curriculum/wolof-draft.ts`: a draft letter inventory (official Latin orthography, to be checked) and the questions to ask the expert. It is not used by any lesson.
- The programme engine (`programme.ts`) already takes any language as data: units of graphemes, word lists, heart words. Once the expert's data exists, adding Wolof is mostly data entry plus tests (the decodability test applies automatically).

## What is needed (👤 publisher)
1. **A Wolof early-reading expert** (paid): sequence of letters, ~300 decodable words, heart words, 10+ short stories, checking of the Island story and songs.
2. **Recorded voices** (paid): there is no reliable Wolof text-to-speech on phones. Leon's lines, letter sounds and the stories need to be recorded by a native speaker (about 600 short clips).
3. **Speech recognition**: no on-device Wolof recognition exists today. Wolof lessons will use touch answers only (allowed by D-006: no microphone, no penalty).
4. **Review with families** in Senegal and the Gambia before release.

## How it plugs in
- Add `'wo-SN'` to `Locale` and `LOCALES`, a `WO` programme in `programme.ts`, translations in `tr()` (it falls back to French until filled), and a recorded-audio voice provider in `src/services/voice.ts` (play files instead of text-to-speech).
