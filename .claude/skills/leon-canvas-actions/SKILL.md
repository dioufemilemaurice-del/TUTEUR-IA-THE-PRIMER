---
name: leon-canvas-actions
description: Use when adding or changing a LEON canvas action, an explanation strategy, the renderer, or what the gateway lets a model influence.
---
# LEON canvas actions

1. Define the action as a `z.strictObject` in `ActionSchemas` (`src/core/canvas/actions.ts`). Add semantic checks in `semanticCheck` (ids exist, bounds, the answer is among the choices, text is screened).
2. Decide whether it belongs in `MODEL_CALLABLE`. Grading and mastery actions never do.
3. Bump `ACTION_CONTRACT_VERSION`: minor for an addition, major for a change of meaning. The gateway and the app must agree.
4. Render it in `src/ui/canvas/scene.ts` (reducer) and `Board.tsx`/`Primitives.tsx`. Execute it in `useLessonRunner` (wait for speech; honour the cancel token).
5. A new explanation strategy goes in `explanations.ts` (`IMPLEMENTED_EXPLANATIONS` + `buildExplanation`) and in `STRATEGY_DESCRIPTIONS` in `server/src/gateway.ts`.
6. Add adversarial tests: unknown fields, bad ids, out-of-range values, unsafe text.
