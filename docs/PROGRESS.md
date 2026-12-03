# Progress

## 2026-12-03 — v0.1.0
**Done**
- Pure-TS core: curriculum (24 skills EN/FR/math), BKT with the three LEON rules, canvas action contract v1.0.0, agent session with the per-item ladder, providers with validation and fallback, memory schema v2 with provenance, migration (refuses newer versions), export and delete.
- App: welcome, parent gate, consent, child profile, teacher customiser, goal, placement, golden reading and golden math, home with data-based recall, journey, library (3 decodable stories), parent space, customise.
- Original SVG teacher with eight poses, breathing, blinking and lip-flap. 18 original illustrations.
- Gateway (`server/`): the official Anthropic SDK, structured output, strict validation, safety screening, answer-leak guard, rate limit, CORS, body cap. Tested with fakes.
- Tests: 37 unit/gateway, 2 E2E (reference scenario + French). Lint clean.
- `eas.json` (development/preview/production), CI workflow, manual EAS workflow.
- Private web demo published as a claude.ai artifact.
- Full docs set and `.claude/skills/leon-*`.

**Next**
1. First EAS Android build (needs `EXPO_TOKEN`).
2. Deploy the gateway with a real key; run the AI evaluations.
3. Native speech recognition in a dev build.
4. Recorded phoneme audio.
5. Encrypted on-device storage; accessibility audit.
6. Legal review → verifiable parental consent → then, and only then, tests with real families.
