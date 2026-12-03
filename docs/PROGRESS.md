# Progress

## 2026-12-03 — v0.2.0 (look and feel)
**Done**
- Leon redrawn with chibi proportions: big head, rounded body, hands, shoes, ground shadow. New wave pose. Options grew to 8 skins, 9 hair colours, 8 hair styles, 6 outfits × 8 colours, 8 extras, 8 hats and 4 eye styles.
- **The child builds their own Leon** in a picture-only studio (`/studio`). It has drawn category tabs, live mini-Leon thumbnails, a hop with a sparkle burst, a selection haptic, occasional spoken cheers, voice previews and a "Surprise me" die. Parents reopen it from the parent space.
- **New grown-up onboarding**:
  - 3 animated, skippable intro slides (Leon waving, letter tiles blending, safety shield) with an EN/FR toggle.
  - An animated progress bar and the parental gate in a card.
  - The privacy summary as icon rows, with two toggles and the full details one tap away. The draft-notice and real-child-data warning are kept.
  - Illustrated cards for age, language and goal.
  - A hand-off screen, then the studio, then the warm-up game.
- Motion pass after Emil Kowalski's Expo rules: one set of tokens (`src/ui/motion.tsx`), `Squish` at 0.97, `Gesture.Pan` instead of PanResponder, `.get()`/`.set()` everywhere, springs written as `{duration, dampingRatio}`, and reduced motion respected.
- Scenery: a cottage with door and chimney, trees and flowers. The welcome no longer calls the demo "an AI teacher".
- Android APK compiled locally (debug-signed, arm64), not yet tested on a device. Phone-frame video of a real run: `apercu/leon-sur-telephone.mp4`.
- E2E updated for the new flow; 2/2 pass. 37/37 unit tests pass; typecheck and lint are clean.

**Next** (unchanged from v0.1, below)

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
