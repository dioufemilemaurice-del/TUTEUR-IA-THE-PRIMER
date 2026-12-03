# Agent architecture

```
          ┌───────────── app (src/core, deterministic, tested) ──────────────┐
 child ─▶ │ OBSERVE  ChoiceCard tap / drag / speech hypothesis + confidence    │
          │ UNDERSTAND assessChoice / assessSpokenWord → correct|incorrect|uncertain
          │ PLAN     chooseNextSkill (review-due → learning → next unlocked)   │
          │ TEACH    LessonPlan items → canvas actions → useLessonRunner       │
          │ EVALUATE per-item ladder (below)                                   │
          │ ADAPT    explain(): provider proposes ─▶ validate ─▶ render        │
          │ MEMORISE BKT update, episode log, plan item, explanation credit    │
          └───────────────────────────────┬──────────────────────────────────┘
                                          │ only in connected mode, with consent
                                          ▼
                          gateway (server/) ─▶ Claude (choose + phrase)
```

## Session (`src/core/agent/session.ts`)
`LessonSession` is a deterministic state machine. Its methods are `start → present → respond → (explain) → … → finish | abort`. It emits phase events that the UI renders, and it never needs a model.

### Per-item ladder
1. First miss → **alternative explanation** (a different representation) → retry.
2. Second miss → **worked example together** → the retry counts as *assisted*.
3. Third miss → move on and schedule remediation (`PlanItem reason: 'remediate'`).

The item's answer is never revealed before the second attempt.

An explanation gets credit only when the next *independent* success on that skill follows it (`pendingExplanation`). Credit feeds `worked` in later sessions.

## Providers (`src/core/agent/providers.ts`)
- `DeterministicProvider` (`demo-deterministic`, `isAI: false`): orders strategies as "worked before" first, then untried candidates.
- `RemoteProvider` (`remote:<model>`, `isAI: true`): `POST {gateway}/v1/explain`.
- Every proposal goes through `validateModelActions`. On a timeout (8 s), an error or an invalid envelope, the session falls back to the deterministic provider. The episode records which provider actually ran.

## What a model may and may not do
| May | May not |
|---|---|
| Choose one strategy among those offered | Invent a strategy or a screen |
| Write one intro line (≤ 160 chars, screened) | Assess answers or update mastery |
| | See the child's name, contact data or raw audio |
| | Execute code, open links, trigger purchases |

The gateway builds the actions with the same `buildExplanation` code the app uses. A model's choice therefore changes *which* tested explanation appears, never *what* an explanation can do.

## Switching models
Identity, skills, episodes and plan live in `LearnerMemory`, not in a model context. Switching Opus ↔ Sonnet ↔ demo changes only `household.settings.provider`. The continuity test (`tests/core/continuity.test.ts`) proves that recall and plan survive a switch, including a switch to a broken or malicious provider.
