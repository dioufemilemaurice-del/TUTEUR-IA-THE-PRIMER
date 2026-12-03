# Testing strategy

| Layer | Tool | Command | What it proves |
|---|---|---|---|
| Types | TypeScript strict | `npx tsc --noEmit` | contracts compile across app, core and server |
| Lint | ESLint (expo config + React Compiler rules) | `npx expo lint` | hooks and compiler-safe patterns |
| Core | Vitest | `npx vitest run` | curriculum graph, BKT rules, canvas contract (including adversarial cases), speech assessment, safety filters, engine, continuity, migration |
| Gateway | Vitest + a real HTTP server on an ephemeral port | same | schema, CORS, size cap, rate limit, timeout, answer-leak and unsafe-text rejection, app `RemoteProvider` ↔ gateway |
| End to end | Playwright, iPhone 13 emulation, web export | `EXPO_OFFLINE=1 npx expo export --platform web && npx playwright test --trace off` | the full reference scenario on the real UI |

Current result (2026-12-03): **37/37 unit and gateway tests pass; 2/2 E2E tests pass.**

## Mandatory continuity test (`tests/core/continuity.test.ts`)
- A multi-session flow is written to storage and reloaded from disk.
- After a simulated 3-day absence, the recall names what was actually practised.
- Switching to a fake "AI" provider keeps identity, skills and plan intact.
- A broken or malicious provider triggers a fallback, and nothing invalid reaches the screen.
- No answer is revealed early. An uncertain capture is never penalised.
- Profiles are isolated. Deletion is complete. No memory is invented. An explanation is not repeated.

## Reference scenario (`e2e/reference-scenario.spec.ts`)
Welcome → parent gate → consent → child → teacher customisation → goal → placement → golden reading. A deliberate mistake brings up a new explanation (sound slide). The lesson completes, and the home recall mentions what was tricky. **The app is reloaded**, and the recall is identical. Then: golden math with a drag and a mistake → new explanation → journey → library story with a comprehension question → parent dashboard → export (contains real observations and the provider id) → delete everything (zero `leon/` keys remain) → zero page errors. A second test covers the French programme.

The only stub is `speechSynthesis`, because headless Chromium has no voices.

## Not covered yet
- Native device runs (iOS/Android). They need EAS builds.
- Screen-reader traversal.
- A live model. Fakes prove the contract, not the quality (see AI_EVALUATIONS).
