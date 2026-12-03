# LEON — instructions for coding agents

Read `AGENTS.md` first (Expo rules: SDK 58, Expo Router in `src/app/`, `npx expo install`, never edit `ios/`/`android/`).

## Map
- `src/core/` — pure TypeScript, no React. Curriculum, Bayesian knowledge tracing, canvas action contract, agent session, memory store + migrations, safety filters, personality lines. Everything here is unit-tested.
- `src/ui/` — Sunlit Storybook design system, SVG teacher (`avatar/`), canvas renderer (`canvas/`).
- `src/app/` — screens only.
- `src/services/voice.ts` — TTS (expo-speech) and STT (web Speech API only).
- `server/` — connected-mode gateway (own `package.json`). Holds API keys. The app never does.
- `e2e/` — Playwright reference scenario against the web export.
- `docs/` — product, design, architecture, safety, delivery. `docs/DECISIONS.md` records why.

## Non-negotiables
1. No provider API key in the app bundle, ever. The app calls the gateway; the gateway holds the key.
2. A model never writes canvas actions or assessment results. It chooses among implemented strategies and writes one screened line (`server/src/gateway.ts`). Assessment is deterministic (`src/core/agent/assessment.ts`).
3. Uncertain speech recognition never counts against the child (`outcome: 'uncertain'` → no BKT update).
4. Memory facts carry provenance; recall text is built only from recorded episodes (`buildRecall`). Never invent memories.
5. Demo mode must say it is demo mode. Never label the deterministic engine as AI.
6. Parental gate in front of settings, purchases, external links, data export/deletion.
7. No ads, no streak pressure, no guilt, no manipulative purchase flows.
8. Use only original assets. No copied curriculum materials (e.g. UFLI). Do not copy proprietary characters.

## Before saying "done"
```bash
npx tsc --noEmit
npx expo lint
npx vitest run
EXPO_OFFLINE=1 npx expo export --platform web && npx playwright test --trace off
```
Update `docs/PROGRESS.md` and, for any design choice, `docs/DECISIONS.md`.

## Project skills
`.claude/skills/leon-*` hold the house rules for design, pedagogy, canvas actions, memory and safety reviews. Load the relevant one before changing that area.
