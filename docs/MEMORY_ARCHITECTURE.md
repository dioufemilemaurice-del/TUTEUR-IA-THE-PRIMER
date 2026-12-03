# Memory architecture

Code: `src/core/memory/schema.ts` (schema v2), `src/core/memory/store.ts`.

## Five memories
| # | Memory | Field | Written by |
|---|---|---|---|
| 1 | Identity (the teacher this child chose) | `identity` | parent/child via the customiser |
| 2 | Skills (knowledge estimate + evidence counts) | `skills` | BKT from observations only |
| 3 | Pedagogical experience (what happened, what helped) | `episodes` | the session, with a deterministic summary |
| 4 | Personal (interests relevant to learning) | `interests` (`MemoryFact`) | parent, or observed |
| 5 | Prospective (goals, plan) | `goals`, `plan` | parent goal, engine plan |

Plus an `audit` log (action, detail, time). It contains no raw audio and no transcripts.

## Facts
`MemoryFact` = value + `provenance` + `confidence` + `history[]` + optional `retractedAt`.

Provenance ranking: **parent > observed > learner = system > model**. A lower-ranked source cannot overwrite a higher-ranked fact. A correction pushes the old value into `history` with a reason, so nothing is silently erased.

## Knowledge tracing (`src/core/knowledge/bkt.ts`)
Bayesian Knowledge Tracing with per-family parameters (letters, decoding, phonemic awareness, math). Three LEON rules:
1. `uncertain` observations do not change the estimate.
2. An assisted success is weak evidence: pGuess is raised by 0.3, capped at 0.6.
3. Mastery needs pKnown ≥ 0.9 **and** at least 3–4 independent correct answers.

Mastered skills are scheduled for review at `reviewIntervalDays × 2^streak`. A miss during review is treated as forgetting and puts the skill back into `learning`.

## Storage
- Key-value interface (`KeyValueStorage`), implemented with AsyncStorage on device and localStorage on web.
- Keys are prefixed with `leon/`: one household record, plus one record per learner.
- Isolation: `loadLearner` checks that the id belongs to the household. It is tested.
- Migrations: `migrateLearner` upgrades v1 → v2. Unknown future versions are refused rather than corrupted.
- Export: `exportLearner` returns readable JSON, shown in the parent space.
- Delete: `deleteLearner` deletes one child; `deleteEverything` deletes all `leon/` keys (verified by E2E).

## Recall
`buildRecall` reads only the last episode that has observations. It names at most two skills and states one difficulty. A learner with no episodes gets a greeting with `basedOn: null`.
