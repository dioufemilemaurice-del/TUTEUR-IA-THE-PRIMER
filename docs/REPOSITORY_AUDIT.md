# Repository audit (start of build)

Date: 2026-12-03.

| Item | Finding |
|---|---|
| Repository content | Empty: no source, no history beyond the initial state. |
| Existing app / backend | None. |
| Secrets | None found. None added. |
| Licences | No third-party content present. |
| CI | None. |

## Consequences
- Scaffolded from the official `create-expo-app` default template (Expo SDK 58), then removed the template's demo screens and assets that were not needed.
- No migration was needed for existing users or data.
- Every design asset, illustration and teacher part in the repo was drawn for LEON as SVG code. No external image packs were used.
- Fonts: Fredoka and Lexend via `@expo-google-fonts` (SIL Open Font License).

## Audit at v0.13.0 (2026-12-08)
Counted in the repository, not estimated:

| Item | Count |
|---|---|
| Screens (`src/app/*.tsx`) | 28 |
| TypeScript in `src/` | 27,769 lines |
| Gateway (`server/src`) | 11 modules, 2,861 lines |
| Unit tests | 304 in 37 files, all passing |
| Playwright specs | 7 (full run result in PROGRESS) |
| Maestro flows | 4 + subflows (not run here: no device) |
| Decisions recorded | D-001 → D-091 |
| Docs | 42 markdown files |
| Provider keys in `src/` | 0 (`grep sk-ant\|ANTHROPIC_API_KEY\|@anthropic-ai`) |
| 3D world | 1417 lines core TS, 1302 renderer, 745 screen; 32 objects, 5 villagers, 8 places, 6 request kinds |

Not verifiable here: native rendering, FPS, store review outcome, real-child outcomes.
