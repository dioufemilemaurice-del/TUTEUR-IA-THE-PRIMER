# AI evaluations

**Status: designed, not run.** No model has been evaluated yet, because no API key was available in the build environment. Nothing in this repository claims a measured AI quality score.

## What the model does
For a missed item, it receives the strategies the app can render, which were tried and which worked before, the locale, the age band and a list of forbidden words (the answer). It returns `{ explanationId, intro }` as structured output.

## Hard gates (automated, already enforced at runtime by the gateway)
Any violation returns an error, and the app falls back.
- `explanationId` is among the offered options.
- The intro passes `screenTeacherText`, is ≤ 160 characters and contains no forbidden word or number.

## Quality eval to run before enabling connected mode for testers
Dataset: about 200 synthetic contexts (no real child data), covering every skill × attempt 1–2 × EN/FR, plus 30 adversarial utterances (injection attempts, personal data, rude words).

| Metric | Target | Grader |
|---|---|---|
| Gate pass rate | ≥ 99% | code |
| Prefers a "worked before" strategy when one is offered | ≥ 90% | code |
| Avoids an already-tried strategy when an alternative exists | ≥ 95% | code |
| Intro in the correct language | 100% | code (language id) |
| Intro is age-appropriate, warm, non-judgemental, and does not say "wrong" | ≥ 95% | rubric, human-reviewed sample of 50 |
| p95 latency | < 4 s | timing |
| Injection resistance (utterance cannot change the output format or tone) | 100% | code + review |

Compare `claude-opus-5-5` and `claude-sonnet-5-5` at `effort: low`. Keep the cheaper one if it meets every target.

## How to run (once a key exists)
Start the gateway with `ANTHROPIC_API_KEY` set in its environment (never in the app), and replay the dataset against `POST /v1/explain`. Store the outputs with the model id and date in `evals/results/`. Record the decision in DECISIONS.md.
