# Decisions

| Id | Decision | Why | Revisit when |
|---|---|---|---|
| D-001 | Expo SDK 58 + Expo Router, TypeScript strict | One codebase for iOS, Android and web; EAS for builds; the web build lets the app be tested without a store | — |
| D-002 | Pure-TS core (`src/core`), no React inside | Testable in Node; the gateway reuses the same code | — |
| D-003 | The model chooses and phrases; the app renders, assesses and remembers | Safety (no arbitrary UI or code from a model), honesty (assessment is reproducible), continuity across model switches | When evals show a model can safely compose new strategies; that would need contract v2 |
| D-004 | SVG + Reanimated teacher instead of Rive or Skia | Works in Expo Go and on the web with no native module; parts compose in code; easy to keep original | When the design needs skeletal animation or lip sync beyond 7 mouth shapes |
| D-005 | Bayesian Knowledge Tracing with three LEON rules | Well understood, explainable to parents, cheap on device | When there is enough data to fit per-skill parameters |
| D-006 | Uncertain speech → no evidence; after 2 uncertain → touch alternative | Children's speech recognition is unreliable; a recogniser error must never become the child's failure | — |
| D-007 | Gateway uses the official Anthropic SDK with structured output, effort `low`, 6.5 s timeout, 1 retry | A short constrained choice; the app's 8 s budget includes network time | After the latency eval |
| D-008 | Server-side model fallbacks not enabled | Any refusal or error already falls back to the deterministic engine in the app, which is labelled as non-AI; a silent model swap would blur which model ran | If evals show refusals are frequent |
| D-009 | Only Claude models (`claude-opus-5-5`, `claude-sonnet-5-5`) in the gateway | Only what is implemented is offered; the earlier "gpt-realtime" option was removed from the parent UI | When another provider adapter is built and evaluated |
| D-010 | Web demo delivered as a private artifact, not a public site | The request forbids public release without validation; a private link can be shared deliberately by the owner | After the release checklist |
| D-011 | On-device storage only; no accounts | Data minimisation for children; no server to breach | When cross-device sync is required |
| D-012 | All illustrations drawn in code; Fredoka/Lexend under the OFL | Originality and licences | — |
| D-013 | The child, not the parent, chooses Leon's look, in a picture-only studio after the hand-off | Ownership and delight for the child; picture-only choices work for non-readers; the parent stays in control of data and settings | If testing shows children get stuck or take too long |
| D-014 | Motion follows Emil Kowalski's Expo rules (`animate-expo`); craft follows the Impeccable checklist | The v0.1 interface felt shaky. One set of tokens (easing, durations, press 0.97, transform/opacity only, `Gesture.Pan`) gives consistent, calm motion. Only the public skill text was read; their install scripts were not run | — |
| D-015 | Grown-up onboarding = 3 skippable intro slides → gate → icon privacy summary (details expandable) → child → goal → hand-off | Like familiar consumer apps: show, don't tell; progress always visible; the legal text stays complete one tap away | After the legal review of the notice |
