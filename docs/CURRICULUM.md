# Curriculum v1.0.0

Code: `src/core/curriculum/skills.ts` (graph, validated by `validateSkillGraph` in tests), `content.ts` (graphemes, words, stories), `engine.ts` (planning and generators).

All content is original. The scope and sequence follows the common, public order of early phonics (continuous sounds first; a short vowel early so words can be built). No materials from UFLI or any other programme were copied.

## English reading (15 skills)
| Stage | Skill id | Notes |
|---|---|---|
| Phonemic awareness | `en.pa.initial-sound` | Which picture starts with /s/? |
| | `en.pa.blend-oral` | "m–a–t" spoken → picture |
| Letter sounds 1 | `en.ls.m`, `en.ls.a`, `en.ls.s`, `en.ls.t` | m, s continuous; a first vowel |
| Decoding 1 | `en.dec.blend-mast` | Words from m, a, s, t (mat, sat, am) |
| Letter sounds 2 | `en.ls.p`, `en.ls.i`, `en.ls.n` | |
| Decoding 2 | `en.dec.cvc-short-a`, `en.dec.cvc-short-i` | |
| Heart words | `en.hf.the-is` | Taught explicitly, not guessed |
| Fluency | `en.flu.decodable-sentence` | Only taught patterns plus heart words |
| Comprehension | `en.comp.literal` | Answer from the story |

## French reading (6 skills)
`fr.ls.a` (ananas), `fr.ls.i` (île), `fr.ls.l` (lune), `fr.ls.m` (melon), `fr.syl.cv` (syllables such as ma, li), `fr.dec.mots`.

## Math (3 skills)
`math.count.to5` → `math.add.within5` → `math.add.within10`.

## Maths to grade 5 / CM2 (v0.10, D-063)
Stages 31–44 after the grade-2 sequence: hundreds to 1000, 3-digit addition and subtraction, times tables (2-5-10, 3-4, 6-9), sharing, unit fractions, comparing unit fractions, a fraction of a number, 2-digit × 1-digit, division with remainder, numbers to a million, tenths.

## Spelling (v0.10, D-062)
One spelling level per phonics unit (grapheme tiles), a frequent-words level every three units: Dolch lists in English (public domain), LEON’s own function-word lists in French, Spanish and Portuguese. Sentence building uses LEON’s decodable books. Practice only.

## Golden lessons
- **Golden Reading** (`golden-reading-mat`): initial sound → letter m → letter a → oral blend → decode "mat" → read "sat" aloud (with a touch fallback).
- **Golden Math** (`golden-math-join`): count 4 stars → drag 3 + 2 together → 2 + 2 → 1 + 3 → 4 + 1.
- **Placement**: 3 items in English (moon / s / 4) and 2 in French.

## Library
Three decodable stories: *Sam the Ant*, *A Map for Sam*, *Le lama ami*. A story unlocks when its required skill has at least one independent correct answer. `undecodableWords()` (tested) proves every word is decodable with taught letters or is a listed heart word.

## Adding a subject
Add skills (with prerequisites, BKT parameters and mastery rule), a generator in `engine.ts`, and any new explanation strategy in `explanations.ts` together with its canvas actions. The agent, memory and UI need no change.
